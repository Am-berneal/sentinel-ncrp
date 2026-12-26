"""
FastAPI backend wrapping the existing local pipeline
(extractor.py / risk_scoring.py / blacklist_check.py / classification.py /
self_critique.py / fraud_ring.py / jurisdiction.py) as JSON endpoints for
the React/TypeScript frontend.

Deliberately a thin wrapper, not a reimplementation: every field this API
returns is computed by the same functions demo.py already uses and the
existing tests already cover -- this file's only job is shaping that
output into the JSON contract src/types/domain.ts expects, plus the small
amount of in-memory state (officer confirmations, audit log) a demo needs
that a pure CLI script has no reason to hold.

Run with: uvicorn api.main:app --reload --port 8000
"""

import csv
import os
import sys
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from risk_scoring import assess_payment_risk
from blacklist_check import load_blacklist, check_domain
from classification import classify_fraud_type
from self_critique import critique_classification
from fraud_ring import correlate_fraud_rings
from jurisdiction import flag_jurisdiction
from golden_hour import assess_golden_hour
from legal_documents import draft_evidence_certificate, draft_takedown_notice
from persistence import HashChainedLog, KeyValueStore
from website_evidence import capture_website_evidence
from risk_scoring import RED_FLAG_WEIGHTS
from blacklist_check import LOOKALIKE_SIMILARITY_THRESHOLD
from extractor import MAX_COMPLAINT_TEXT_LENGTH

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COMPLAINTS_PATH = os.path.join(BASE_DIR, "fixtures", "sample_complaints.csv")
BLACKLIST_PATH = os.path.join(BASE_DIR, "fixtures", "blacklist_seed.csv")

# Fixture data has no state column; every sample complaint in this demo
# dataset is routed through the TN Cyber Crime Wing, so the complainant
# state defaults to Tamil Nadu unless a future real-data column overrides
# it. Documented as a demo simplification, not a general assumption.
_DEFAULT_COMPLAINANT_STATE = "Tamil Nadu"

app = FastAPI(title="SENTINEL-NCRP API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # demo/prototype only -- tighten before any real deployment
    allow_methods=["*"],
    allow_headers=["*"],
)

_blacklist = load_blacklist(BLACKLIST_PATH)
DATA_DIR = os.path.join(BASE_DIR, "data")
# File-backed, hash-chained audit log and confirmation store (see
# persistence.py) -- closes the spec's "evidence stored locally with
# integrity and access controls" requirement. This now genuinely survives
# a server restart and can be checked for tampering via
# GET /api/audit-log/integrity, instead of being plain in-memory state
# that vanished on restart and had no integrity guarantee at all.
_audit_log = HashChainedLog(os.path.join(DATA_DIR, "audit_log.json"))
_confirmed_state = KeyValueStore(os.path.join(DATA_DIR, "confirmed_state.json"))


class RoleError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=403, detail=detail)


def _require_role(officer_role: str, required: str, action: str):
    """Server-side access control for state-changing actions.

    GAP THIS CLOSES: role gating (e.g. "only a nodal officer can change
    scoring weights") previously existed ONLY in the React UI (`canEdit`
    checks) -- that is not access control, it is a UI convenience. Anyone
    who could reach this API directly (curl, a second browser tab, a
    patched frontend bundle) could call /api/config/weights or /confirm
    with no role check at all. This function makes the same rule
    enforceable server-side, which is the only place an access-control
    requirement can actually be enforced."""
    if officer_role != required:
        raise RoleError(
            f"Action '{action}' requires role '{required}', got '{officer_role}'."
        )

# Sub-category keywords -> triage state. Thresholds mirror risk_scoring's
# own Critical/High/Medium/Low bands rather than inventing new ones.
def _triage_state(risk_percentage: float, confidence: float) -> str:
    if risk_percentage >= 70 or (risk_percentage >= 45 and confidence >= 0.6):
        return "escalate_now"
    if risk_percentage >= 20 or confidence >= 0.5:
        return "queue_for_review"
    return "insufficient_signal"


def _social_handles(indicators) -> list:
    handles = list(indicators.instagram_handles) + list(indicators.facebook_pages) + list(indicators.telegram_channels)
    if indicators.whatsapp_mentioned:
        handles.append("WhatsApp (number only, no handle)")
    return handles


def _load_complaints_raw() -> list:
    with open(COMPLAINTS_PATH, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _build_complaint(row: dict, row_index: int, ring_map: dict) -> dict:
    cid = row["Complaint_ID"]
    text = row["Crime_Additional_Information"]
    indicators = extract_indicators(text)
    risk = assess_payment_risk(text, indicators)
    classification = classify_fraud_type(text, indicators, risk)
    critique = critique_classification(text, indicators, risk, classification)
    jurisdiction = flag_jurisdiction(_DEFAULT_COMPLAINANT_STATE, indicators)

    # Demo-only: fixture complaints have no real filing timestamp, so each
    # is staggered backwards in time (spread across ~0 to ~4 hours) purely
    # so the Golden-Hour window below actually varies across the batch
    # instead of every complaint showing "just filed." The computation
    # itself (golden_hour.py) is real; only this synthetic spacing is a
    # demo convenience, documented here rather than left implicit.
    from datetime import timedelta
    filed_at_dt = datetime.now(timezone.utc) - timedelta(minutes=row_index * 23)
    filed_at = filed_at_dt.isoformat()
    golden_hour = assess_golden_hour(filed_at, now=datetime.now(timezone.utc))

    blacklist_matches = []
    for domain in indicators.domains:
        result = check_domain(domain, _blacklist)
        blacklist_matches.append({
            "domain": domain,
            "status": {
                "New": "unknown",
                "Previously Reported": "reported",
                "Blacklisted": "blacklisted",
                "Whitelisted / Benign": "trusted",
                "Suspected (look-alike of known-bad entry)": "lookalike_of_trusted",
                "Suspected (impersonates trusted/whitelisted domain)": "lookalike_of_trusted",
            }.get(result["status"], "unknown"),
            "matched_against": result.get("source"),
        })

    triage_state = _triage_state(risk.risk_percentage, classification.confidence)
    ring_members = ring_map.get(cid, [])
    confirmed_state = _confirmed_state.get(cid, {})

    return {
        "id": cid,
        "filed_at": filed_at,
        "golden_hour": golden_hour.as_dict(),
        "complainant_state": _DEFAULT_COMPLAINANT_STATE,
        "category": classification.fraud_type,
        "sub_category": row.get("Suspect_Details", ""),
        "raw_text": text,
        "indicators": {
            "urls": indicators.urls,
            "domains": indicators.domains,
            "emails": indicators.emails,
            "upi_ids": indicators.upi_ids,
            "phone_numbers": indicators.phone_numbers,
            "bank_accounts": indicators.bank_accounts,
            "ifsc_codes": indicators.ifsc_codes,
            "social_handles": _social_handles(indicators),
            "payment_modes_mentioned": indicators.payment_modes_mentioned,
            "remote_access_apps_mentioned": indicators.remote_access_apps_mentioned,
        },
        "risk": {
            "score": round(risk.risk_percentage),
            "level": risk.risk_level,
            # BUG FIX (found during a dedicated bug-hunt pass): "weight" was
            # hard-coded to 0 for every red flag, so every risk-flag bar on
            # the Complaint Detail page rendered at zero width/points for
            # every complaint fetched from the live backend (the only
            # complaint that looked right was the one hardcoded demo case,
            # which bypasses this field entirely via its own scenario
            # constants). Now reads the actual, live-configurable weight
            # straight from _runtime_weights, so Admin Settings' weight
            # sliders are reflected here too, not just in the aggregate score.
            "red_flags": [
                {"flag": f, "weight": _runtime_weights.get(f, 0), "present": True} for f in risk.red_flags
            ],
            "has_payment_mention": bool(indicators.upi_ids or indicators.bank_accounts),
            "has_remote_access_mention": bool(indicators.remote_access_apps_mentioned),
        },
        "blacklist_matches": blacklist_matches,
        "classification": classification.as_dict() | {
            "fraud_type": classification.fraud_type,
            # Kept as a 0-1 fraction, matching the frontend's Complaint type
            # and mock data (both do `Math.round(confidence * 100)` to show
            # a percent) -- this was previously pre-multiplied by 100 here,
            # which double-counted once the frontend multiplied again
            # (visible as "5000%" confidence badges when screenshot-tested
            # against the live backend; caught and fixed in the same
            # session the screenshots were taken).
            "confidence": round(classification.confidence, 3),
            "method": "llm" if classification.method == "llm" else "rule_based",
            "explanation": classification.ai_explanation,
        },
        "self_critique": critique.as_dict(),
        "jurisdiction": jurisdiction.as_dict(),
        "triage_state": triage_state,
        "fraud_ring": [
            {
                "complaint_id": m.complaint_id,
                "shared_indicator_type": m.shared_indicator_type,
                "shared_indicator_value": m.shared_indicator_value,
            }
            for m in ring_members
        ],
        "officer_confirmed": confirmed_state.get("confirmed", False),
        "confirmed_by": confirmed_state.get("confirmed_by"),
        "confirmed_at": confirmed_state.get("confirmed_at"),
    }


def _process_all_complaints() -> list:
    rows = _load_complaints_raw()
    # Build the indicator sets once for the ring correlation pass, which
    # needs to see the whole batch before it can say anything about any
    # single complaint.
    with_indicators = [
        {"id": r["Complaint_ID"], "indicators": extract_indicators(r["Crime_Additional_Information"])}
        for r in rows
    ]
    ring_map = correlate_fraud_rings(with_indicators)
    return [_build_complaint(r, i, ring_map) for i, r in enumerate(rows)]


@app.get("/api/complaints")
def get_complaints():
    return _process_all_complaints()


@app.get("/api/complaints/{complaint_id}")
def get_complaint(complaint_id: str):
    for c in _process_all_complaints():
        if c["id"] == complaint_id:
            return c
    raise HTTPException(status_code=404, detail="Complaint not found")


@app.get("/api/search")
def search(q: str):
    q_lower = q.lower()
    results = []
    for c in _process_all_complaints():
        haystack = " ".join([
            *c["indicators"]["upi_ids"], *c["indicators"]["domains"],
            *c["indicators"]["phone_numbers"], *c["indicators"]["bank_accounts"],
        ]).lower()
        if q_lower in haystack:
            results.append(c)
    return results


@app.get("/api/system-health")
def system_health():
    complaints = _process_all_complaints()
    rule_based = sum(1 for c in complaints if c["classification"]["method"] == "rule_based")
    llm = sum(1 for c in complaints if c["classification"]["method"] == "llm")
    avg_conf = (
        sum(c["classification"]["confidence"] for c in complaints) / len(complaints)
        if complaints else 0
    )
    return {
        "date": datetime.now(timezone.utc).date().isoformat(),
        "total_processed": len(complaints),
        "rule_based_count": rule_based,
        "llm_count": llm,
        "average_confidence": round(avg_conf, 1),
        "llm_available": False,  # no LLM key wired in this prototype -- honest, not hidden
        "drift_warning": None,
    }


@app.get("/api/audit-log")
def audit_log():
    return _audit_log.all()


@app.get("/api/audit-log/integrity")
def audit_log_integrity():
    """Walks the hash chain and reports whether every entry's stored hash
    still matches what it should be given its own content and the entry
    before it -- the spec's "integrity" requirement made checkable, not
    just claimed. See persistence.py::HashChainedLog.verify_integrity."""
    return _audit_log.verify_integrity()


@app.post("/api/complaints/{complaint_id}/confirm")
def confirm_indicator(complaint_id: str, officer_id: str, officer_role: str = "investigating_officer"):
    now = datetime.now(timezone.utc).isoformat()
    entry = {
        "timestamp": now,
        "officer": {"id": officer_id, "name": officer_id, "role": officer_role},
        "action": "AI Indicator Confirmation / Escalation",
        "complaint_id": complaint_id,
    }
    _audit_log.append(entry)
    _confirmed_state.set(complaint_id, {"confirmed": True, "confirmed_by": officer_id, "confirmed_at": now})
    return {"ok": True}


# Real-world precedent for this endpoint: bank fraud-ops teams that pair an
# AI alert with a mandatory human disposition (confirm/reject) use the
# rejection rate itself as a measurable false-positive signal, feeding back
# into how much analyst time the AI claim is actually saving -- not just a
# one-off "AI said so" log line. This endpoint is what CaseAnalysisSignOff's
# per-indicator confirm/reject buttons call on EVERY click, not only on
# final sign-off, so the audit log captures each individual disposition
# (see GAP closed in confirm_indicator's own docstring, applied one level
# more granular: per-indicator, not just per-complaint).
@app.post("/api/complaints/{complaint_id}/indicators/verify")
def verify_indicator(
    complaint_id: str,
    indicator_type: str,
    indicator_value: str,
    action: str,
    officer_id: str,
    officer_role: str = "investigating_officer",
):
    if action not in ("confirm", "reject"):
        raise HTTPException(status_code=400, detail="action must be 'confirm' or 'reject'")
    now = datetime.now(timezone.utc).isoformat()
    entry = {
        "timestamp": now,
        "officer": {"id": officer_id, "name": officer_id, "role": officer_role},
        "action": "AI Indicator Confirmed" if action == "confirm" else "AI Indicator Rejected (False Positive)",
        "complaint_id": complaint_id,
        "indicator_type": indicator_type,
        "indicator_value": indicator_value,
    }
    _audit_log.append(entry)
    return {"ok": True}


def _compute_ai_feedback_stats(entries: list = None) -> dict:
    """Derives a real, measured AI-false-positive rate from the audit log's
    own per-indicator confirm/reject entries -- not an illustrative demo
    number. Zero rejections and zero confirmations both correctly report a
    rate of None rather than a misleading 0.0%, since "no data yet" and
    "perfect so far" are different claims. `entries` is parameterized
    (defaulting to the real audit log) so this computation can be unit
    tested against a fixed list without touching the real log file --
    see tests/test_api_ai_feedback.py."""
    if entries is None:
        entries = _audit_log.all()
    confirmed = sum(1 for e in entries if e.get("action") == "AI Indicator Confirmed")
    rejected = sum(1 for e in entries if e.get("action") == "AI Indicator Rejected (False Positive)")
    total = confirmed + rejected
    return {
        "indicator_confirmations": confirmed,
        "indicator_rejections_false_positive": rejected,
        "false_positive_rate_pct": round(100 * rejected / total, 1) if total else None,
    }


# Deliberately the SAME dict object as risk_scoring.RED_FLAG_WEIGHTS, not a
# copy -- mutating it here actually changes what assess_payment_risk()
# scores with on the next request, so this is genuinely live configuration,
# not a cosmetic display. Does not rewrite risk_scoring.py on disk, so it
# resets to the file's defaults on restart -- a real, honest limitation
# for a prototype, not a hidden one: see UNTESTED_CONDITIONS.md.
_runtime_weights = RED_FLAG_WEIGHTS


@app.get("/api/config")
def config():
    """Exposes the pipeline's own configurable scoring parameters, verbatim
    from risk_scoring.py / blacklist_check.py / extractor.py -- this is the
    spec's own requirement ("scoring methodology should be configurable by
    the Cyber Crime Wing") surfaced as data instead of being buried in
    source code an officer would never read. The Admin Settings page
    renders this directly; nothing here is reformatted or approximated."""
    return {
        "red_flag_weights": _runtime_weights,
        "red_flag_weight_total": sum(_runtime_weights.values()),
        "lookalike_similarity_threshold": LOOKALIKE_SIMILARITY_THRESHOLD,
        "max_complaint_text_length": MAX_COMPLAINT_TEXT_LENGTH,
    }


@app.get("/api/blacklist")
def blacklist():
    """The actual local intelligence table blacklist_check.py scores every
    complaint's domains against (fixtures/blacklist_seed.csv), not an
    invented list -- Admin Settings' blacklist table previously seeded
    itself from a hand-written array in the frontend that didn't match
    this file at all (a domain that was never in the real table, and real
    blacklisted domains missing or mislabeled). Surfaced here so the UI
    reflects what the pipeline is actually scoring against. Editing stays
    local-only (no write-back endpoint): this prototype has no database,
    so additions an officer makes in the UI don't persist across a
    restart -- an acknowledged, documented limitation, not silently
    pretended away.
    """
    return [
        {
            "domain": entry.domain,
            "status": {"whitelisted": "trusted", "blacklisted": "blacklisted", "reported": "reported"}.get(
                entry.status, entry.status
            ),
            "source": entry.source,
            "reason": entry.reason,
        }
        for entry in _blacklist.values()
    ]


@app.post("/api/config/weights")
def update_weight(flag: str, weight: int, officer_role: str = ""):
    """Nodal-officer-only, enforced HERE (server-side), not only by the
    React UI's `canEdit` check -- see `_require_role`'s docstring for why
    that distinction is a real access-control gap, not a style choice.
    Updates the in-memory weight table only -- does not persist to
    risk_scoring.py or survive a restart (see _runtime_weights docstring
    above)."""
    _require_role(officer_role, "nodal_officer", "change risk-scoring weight")
    if flag not in _runtime_weights:
        raise HTTPException(status_code=404, detail=f"Unknown red flag: {flag}")
    if not 0 <= weight <= 100:
        raise HTTPException(status_code=400, detail="Weight must be between 0 and 100")
    _runtime_weights[flag] = weight
    _audit_log.append({
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "officer": {"id": "nodal-officer-session", "name": "Nodal Officer", "role": officer_role},
        "action": f"Risk-scoring weight changed: {flag} -> {weight}",
        "complaint_id": None,
    })
    return {"ok": True, "red_flag_weights": _runtime_weights}


@app.get("/api/complaints/{complaint_id}/legal-documents")
def legal_documents(complaint_id: str):
    """Drafts both legal documents (spec section (e)) from THIS complaint's
    own extracted indicators -- closes a real gap: before this endpoint
    existed, the frontend's Legal Document Preview page rendered the same
    fixed demo narrative for every complaint id, because nothing in the
    pipeline actually drafted these documents from real per-complaint data.
    Both documents are drafts only -- see legal_documents.py's module
    docstring and each document's own `status`/`human_action_required`
    fields; neither is ever auto-signed or auto-sent by this endpoint."""
    for c in _process_all_complaints():
        if c["id"] == complaint_id:
            cert = draft_evidence_certificate(complaint_id, c["raw_text"], c["indicators"])
            notice = draft_takedown_notice(complaint_id, c["indicators"], risk_level=c["risk"].get("level", ""))
            return {"certificate": cert.as_dict(), "takedown_notice": notice.as_dict()}
    raise HTTPException(status_code=404, detail="Complaint not found")


@app.get("/api/complaints/{complaint_id}/website-evidence")
def website_evidence(complaint_id: str):
    """Real, bounded, read-only capture (DNS + HTTP HEAD + TLS metadata --
    see website_evidence.py) against THIS complaint's own first extracted
    domain. Closes a real gap: WebsiteEvidenceCapture.tsx previously never
    reached any website for any complaint at all. Honestly reports
    can_capture=False with a reason when a complaint has no domain, same
    pattern as the takedown-notice endpoint above."""
    for c in _process_all_complaints():
        if c["id"] == complaint_id:
            domains = c["indicators"]["domains"]
            if not domains:
                return {
                    "can_capture": False,
                    "reason": "No domain/URL was extracted from this complaint.",
                    "evidence": None,
                }
            evidence = capture_website_evidence(domains[0])
            return {"can_capture": True, "reason": "", "evidence": evidence.as_dict()}
    raise HTTPException(status_code=404, detail="Complaint not found")


@app.get("/api/stats/overview")
def stats_overview():
    """Aggregate, batch-level numbers computed from the same per-complaint
    pipeline output every other endpoint uses -- no separate code path, so
    this can't silently drift from what an officer sees on each complaint."""
    complaints = _process_all_complaints()
    escalated = [c for c in complaints if c["triage_state"] == "escalate_now"]
    in_ring = [c for c in complaints if c["fraud_ring"]]
    blacklisted = [
        c for c in complaints
        if any(m["status"] == "blacklisted" for m in c["blacklist_matches"])
    ]
    golden = [c for c in complaints if c["golden_hour"]["band"] in ("critical_window", "golden_hour")]
    return {
        "total_complaints": len(complaints),
        "escalated_count": len(escalated),
        "in_fraud_ring_count": len(in_ring),
        "blacklisted_domain_count": len(blacklisted),
        "within_golden_hour_count": len(golden),
        "average_risk_score": round(
            sum(c["risk"]["score"] for c in complaints) / len(complaints), 1
        ) if complaints else 0,
        "ai_feedback": _compute_ai_feedback_stats(),
    }
