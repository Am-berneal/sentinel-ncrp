<p align="center">
  <img src="assets/hero_banner.png" alt="SENTINEL-NCRP — Agentic AI for Cyber Patrolling, TN Police Hackathon 2026" width="100%">
</p>

<h1 align="center">SENTINEL-NCRP</h1>
<p align="center"><b>Agentic AI for Cyber Patrolling &amp; Digital Intelligence</b> — built for the TN Police Hackathon 2026, Tamil Nadu Police Cyber Crime Wing</p>

<p align="center">
  <a href="https://huggingface.co/datasets/Dev523/Crime-Reports-Dataset"><img src="https://img.shields.io/badge/Dataset-Dev523%2FCrime--Reports--Dataset-FFBF00" alt="Real dataset used for validation"></a>
  <a href="#results-on-real-complaint-data"><img src="https://img.shields.io/badge/Validated%20on-Real%20NCRP--style%20Data-FFBF00" alt="Validated on real data"></a>
  <a href="#testing"><img src="https://img.shields.io/badge/Tests-89%20passing-2EA44F" alt="89 tests passing"></a>
  <a href="#prerequisites"><img src="https://img.shields.io/badge/Backend-Python%203.10%2B-3776AB" alt="Python 3.10+"></a>
  <a href="#prerequisites"><img src="https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-61DAFB" alt="React + TypeScript"></a>
  <a href="#license"><img src="https://img.shields.io/badge/License-Apache--2.0-2EA44F" alt="Apache-2.0 license"></a>
  <a href="#problem-statement"><img src="https://img.shields.io/badge/Built%20for-TN%20Police%20Hackathon%202026-122B52" alt="TN Police Hackathon 2026"></a>
</p>

<p align="center">
  <a href="#problem-statement">🧩 Problem</a> ·
  <a href="#our-solution">💡 Solution</a> ·
  <a href="#key-differentiators">⭐ Differentiators</a> ·
  <a href="#technical-architecture">🏗️ Architecture</a> ·
  <a href="#legal-grounding">⚖️ Legal Grounding</a> ·
  <a href="#human-in-the-loop-and-audit-trail">🧑‍⚖️ Human-in-the-Loop</a> ·
  <a href="#offline-first-and-degraded-mode">📴 Offline-First</a> ·
  <a href="#how-it-works-key-code">⚙️ How It Works</a> ·
  <a href="#results-on-real-complaint-data">📊 Results</a>
  <br><br>
  <a href="#working-demo">🖥️ Demo</a> ·
  <a href="#prerequisites">✅ Prerequisites</a> ·
  <a href="#getting-started">🚀 Getting Started</a> ·
  <a href="#api-reference">🔌 API Reference</a> ·
  <a href="#design">🎨 Design</a> ·
  <a href="#project-structure">🗂️ Structure</a> ·
  <a href="#testing">🧪 Testing</a> ·
  <a href="#documentation">📚 Docs</a> ·
  <a href="#known-limitations">⚠️ Limitations</a> ·
  <a href="#license">📄 License</a>
</p>

---

## Problem Statement

Tamil Nadu's Cyber Crime Wing receives a high daily volume of [National Cybercrime Reporting Portal (NCRP)](https://cybercrime.gov.in/) complaints. Per the hackathon's own requirement document, officers need a **locally-deployable agentic AI system** that, for every complaint:

1. Extracts cyber indicators (UPI IDs, phone numbers, bank accounts, IFSC codes, domains, social handles) from free-text complaints.
2. Correlates suspect domains/accounts against blacklists, including fuzzy look-alike detection (typosquats of trusted brands).
3. Scores payment/website risk using a **configurable**, explainable rules engine — not an opaque ML score.
4. Classifies fraud type with an AI suggestion that is always labeled as such, never presented as fact.
5. Drafts [Section 79(3)(b)](https://www.meity.gov.in/) IT Act takedown notices and [Section 63](https://www.indiacode.nic.in/) Bharatiya Sakshya Adhiniyam evidence certificates — as drafts, never auto-filed.

The one requirement that overrides all of the above: **mandatory human-in-the-loop verification.** No AI output in this system is ever presented as a finished fact — every indicator, score, and classification is explicitly marked AI-suggested until an officer confirms it.

## Our Solution

SENTINEL-NCRP is a **local-first** officer workbench: a React/TypeScript frontend backed by a Python pipeline that runs entirely offline by default, with an optional LLM layer as *additive* confidence — never a hard dependency. A complaint comes in, the pipeline extracts and scores it in milliseconds with zero network calls, and an officer reviews, confirms, or overrides every AI suggestion before anything becomes a record.

<p align="center">
  <img src="assets/screenshot_dashboard.png" alt="Triage Dashboard — real screenshot of the running app" width="100%">
  <br><sub>Real screenshot — Triage Dashboard, showing live backend data: batch stats, Rule/LLM method badges, and per-complaint Golden-Hour countdown badges.</sub>
</p>

## Key Differentiators

Detailed reasoning for each of these lives in [`PROTOTYPE_UNIQUES.md`](PROTOTYPE_UNIQUES.md). In short:

| # | Differentiator | Why it matters |
|---|---|---|
| 1 | ⚖️ **Section 63 BSA certificates, not Section 65B** | Most teams will cite the repealed Evidence Act section. This project cites current law. |
| 2 | 🧠 **Adversarial self-critique pass** ([`self_critique.py`](self_critique.py)) | A second, independent rule-based pass argues *against* the primary classification before a human ever sees it — "what would make this wrong?" |
| 3 | 🕸️ **Cross-batch fraud-ring correlation** ([`fraud_ring.py`](fraud_ring.py)) | Correlates shared indicators across the *entire day's batch*, not just within one complaint — union-find over UPI/phone/bank/domain edges. |
| 4 | 🗺️ **Jurisdiction & Multi-State Fund-Trail Flagging** ([`jurisdiction.py`](jurisdiction.py)) | NCRP already auto-assigns jurisdiction by address — this instead flags the real, documented gap: inter-state coordination once a mule-account trail crosses a state line ([Rajya Sabha reply](https://www.mha.gov.in/MHA1/Par2017/pdfs/par2022-pdfs/RS06042022/3908.pdf)). |
| 5 | ⏱️ **1930 Golden-Hour fund-freeze countdown** ([`golden_hour.py`](golden_hour.py)) | Turns the publicized ~70–80%-within-the-first-hour fund-freeze success rate into a live per-complaint countdown, not a buried timestamp. |
| 6 | 🎚️ **Live, officer-configurable risk weights** ([`/api/config`](api/main.py)) | The spec explicitly requires scoring to be "configurable by the Cyber Crime Wing." [Admin Settings](frontend/src/pages/AdminSettings.tsx) exposes real sliders wired to the real [`RED_FLAG_WEIGHTS`](risk_scoring.py) dict — moving one measurably changes the next complaint's score. |
| 7 | 📤 **Sahyog-compatible export, scoped honestly** | Exports match the field format MHA/I4C's Sahyog portal nodal officers already submit — but given the portal's [ongoing legal scrutiny](https://thewire.in/), this *never* claims submission automation. |
| 8 | 🌐 **Bilingual UI (EN / தமிழ்), not bilingual extraction** | UI chrome is translated; raw complaint text and officer notes are never machine-translated, preserving evidentiary fidelity. |
| 9 | 📏 **Measured AI false-positive rate, not a claimed one** ([`/api/stats/overview`](api/main.py)) | Every individual officer confirm/reject click is logged to the audit trail, and the rejection rate is surfaced on [System Health](frontend/src/pages/SystemHealth.tsx) as a real number — the same confirm/reject-and-measure discipline bank fraud-operations teams use, applied here to a police workbench instead of a bank's alert queue. |
| 10 | 🎯 **Built as a triage copilot, not a decision-maker** ([Triage Dashboard](frontend/src/pages/TriageDashboard.tsx)) | Case-management copilots elsewhere measurably give caseworkers hours back per week by pre-sorting and pre-drafting, while leaving every judgment call to the human. This project is built the same way: the dashboard buckets complaints (Escalate Now / Queue for Review / Insufficient Signal) and pre-fills indicators and draft documents, but an officer still confirms every indicator and signs every document — the time saved is in triage and drafting, never in the decision itself. |

## Technical Architecture

<p align="center">
  <img src="assets/architecture_diagram.png" alt="SENTINEL-NCRP technical architecture diagram" width="100%">
</p>

**Three layers, one honesty principle carried through all of them:** an AI/automation failure degrades visibly, it never fails silently.

- **Python pipeline** ([`extractor.py`](extractor.py) → [`risk_scoring.py`](risk_scoring.py) → [`blacklist_check.py`](blacklist_check.py) → [`classification.py`](classification.py) → [`self_critique.py`](self_critique.py) → [`fraud_ring.py`](fraud_ring.py) → [`jurisdiction.py`](jurisdiction.py) → [`golden_hour.py`](golden_hour.py)) — pure standard library except the two new modules' math; zero third-party runtime dependencies in the detection logic itself. Every module has its own test file under [`tests/`](tests/).
- **[`api/main.py`](api/main.py)** — a thin [FastAPI](https://fastapi.tiangolo.com/) wrapper. It imports the pipeline modules directly and reshapes their output into JSON; it does not reimplement any detection or scoring logic. Full endpoint list in [API Reference](#api-reference) below; interactive Swagger docs are auto-generated at `/docs` once the backend is running.
- **React + TypeScript frontend** ([`frontend/`](frontend/)) — Vite, Tailwind v4 (CSS-first `@theme` tokens matching the TN Police navy/gold/crimson palette), Framer Motion (animation on every page), React Router, Recharts. [`frontend/src/lib/api.ts`](frontend/src/lib/api.ts)'s `safeFetch` degrades to local mock data with a visible "degraded" banner if the backend is unreachable — the same fallback-and-say-so principle [`classification.py`](classification.py) already uses for LLM failures, applied one layer up.
- **Trust & compliance layer** ([`legal_documents.py`](legal_documents.py), [`website_evidence.py`](website_evidence.py), [`persistence.py`](persistence.py)) — sits beside the detection pipeline, not inside it: drafts the two legal documents the spec requires, performs a bounded, read-only metadata check on a reported website (DNS/HTTP-HEAD/TLS only — never renders or downloads the page), and persists every human sign-off to a tamper-evident, hash-chained log on disk.

## Legal Grounding

The spec's legal-drafting requirement (section (e)) is treated as a legal-accuracy problem, not a templating problem — [`legal_documents.py`](legal_documents.py) drafts both documents from each complaint's own extracted data, verified against the current statute text rather than assumed:

- **Section 63 Bharatiya Sakshya Adhiniyam (BSA) evidence certificate** — cites the *current* electronic-evidence provision, not the repealed Evidence Act §65B that most reference implementations still reach for. Modeled as the actual prescribed **two-part Schedule form** under Section 63(4)(c): **Part A**, filled and signed by "the party" in lawful control of the source device, attesting it was working properly and fed data in the ordinary course of business; and **Part B**, filled and signed *separately* by a cyber-forensics expert, re-confirming device identity and the hash value(s) — two different people, two different signature blocks, not one "Certifying Officer" line.
- **Who may sign Part B** was re-checked against a 2026 Supreme Court judgment, *Pune Bar Association v. Union of India*, which upheld Section 63(4)'s constitutionality and **rejected** a narrower Madras High Court reading that only a Section 79A-notified "Examiner of Electronic Evidence" could sign — any qualified cyber-forensics expert may. The certificate's declarant placeholder cites this directly rather than silently assuming the narrower reading.
- **Section 79(3)(b) IT Act takedown item** — drafted as a "**reasoned intimation**", per the 2025 amendment to IT Rule 3(1)(d), not as a Section 69A-style blocking *order* (MeitY's own guidance explicitly warns against that framing). It states the issuing officer's rank/designation, records a reason rather than only citing the section, and states the intermediary's compliance window.
- **Every document generated is a draft, pending an officer/nodal signature — never auto-filed.** See [Legal Document Preview](frontend/src/pages/LegalDocumentPreview.tsx) and the full reasoning trail in [`DECISIONS.md`](DECISIONS.md).

## Human-in-the-Loop and Audit Trail

The spec's single overriding requirement — *mandatory human verification of every AI output* — is backed by a real, durable record, not just a UI convention:

- **Case Analysis & Sign-Off** ([`CaseAnalysisSignOff.tsx`](frontend/src/pages/CaseAnalysisSignOff.tsx)) is where an officer confirms or rejects each AI-extracted indicator individually; signing off calls the real `/api/complaints/{id}/confirm` endpoint — it does not just flip local React state.
- That confirmation, and every other write-worthy officer action, is appended to a **hash-chained audit log** ([`persistence.py`](persistence.py)): each entry's hash incorporates the previous entry's hash, so any tampering or reordering breaks the chain and is detectable, not just logged-and-trusted.
- The chain is protected by **real cross-process file locking** (POSIX `fcntl.flock`, with a documented fallback warning on platforms without it) around every read-modify-write — verified by a test that spawns five genuine OS subprocesses appending concurrently and asserts all entries land with an intact chain ([`tests/test_persistence.py`](tests/test_persistence.py)).
- `/api/audit-log/integrity` and the [Audit Log](frontend/src/pages/AuditLog.tsx) page's integrity badge actually **re-walk the chain** and report the first broken link, if any — not a decorative "verified" icon.
- Until that human step happens, every AI-derived value in the UI renders with the dashed-border **"AI-Suggested · Unverified"** treatment described in [Design](#design) — the visual rule and the backend audit trail enforce the same requirement from two directions.

## Offline-First and Degraded Mode

Deployability inside a Cyber Crime Wing office with no guaranteed internet access, and no dependence on a paid LLM API, is treated as a first-class requirement rather than a fallback feature:

- The entire detection pipeline ([`extractor.py`](extractor.py) → [`golden_hour.py`](golden_hour.py)) runs on the Python standard library with **zero network calls and zero third-party runtime dependencies** in the detection logic itself; an optional LLM layer is wired to be *additive* confidence only, never a hard dependency — [`classification.py`](classification.py) always has a rule-based path to fall back to.
- The frontend mirrors the same principle one layer up: `frontend/src/lib/api.ts`'s `safeFetch` degrades to local fixture-shaped mock data with a visible **"degraded"** banner ([`OfflineBanner.tsx`](frontend/src/components/OfflineBanner.tsx)) the moment the backend is unreachable, rather than silently showing stale data as if it were live.
- [System Health](frontend/src/pages/SystemHealth.tsx) lets an officer toggle a simulated-offline view on demand, so the degraded state can be demonstrated without actually having to kill the backend.
- [`website_evidence.py`](website_evidence.py)'s automated check is itself bounded and safe-by-default: DNS lookup, an HTTP `HEAD` request, and a TLS certificate read only — it never renders, screenshots, or downloads the reported page's content.

## How It Works: Key Code

<p align="center">
  <img src="assets/how_it_works_diagram.png" alt="Diagram: how a complaint moves through SENTINEL-NCRP, from extraction to officer sign-off to the audit log" width="100%">
</p>

The snippets below are copied verbatim from the running code, not illustrative pseudocode — each maps directly to a numbered requirement in [Problem Statement](#problem-statement).

**1 — Indicator extraction** ([`extractor.py`](extractor.py)): bounded, DoS-safe regexes for every indicator type the spec lists (UPI, phone, bank account, IFSC, domain, social handle):

```python
_PHONE_RE = re.compile(r"(?<!\d)(?:\+?91[-\s]?)?([6-9]\d{9})(?!\d)")
_BANK_ACCOUNT_RE = re.compile(r"\b\d{9,18}\b")
_IFSC_RE = re.compile(r"\b[A-Z]{4}0[A-Z0-9]{6}\b")
_INSTAGRAM_RE = re.compile(r"(?<![\w.])@([a-zA-Z0-9._]{2,30})\b")
```

**3 — Configurable, explainable risk scoring** ([`risk_scoring.py`](risk_scoring.py)): a plain, officer-editable weight table — not an opaque ML score — the same dict object [Admin Settings](frontend/src/pages/AdminSettings.tsx)'s sliders write to live via [`/api/config/weights`](api/main.py):

```python
RED_FLAG_WEIGHTS = {
    "crypto_only_payment": 18,
    "gift_card_request": 18,
    "personal_account_for_business_claim": 13,
    "anonymous_fund_transfer": 13,
    "multiple_unrelated_payment_ids": 9,
    "payment_domain_mismatch": 9,
    "urgent_payment_demand": 9,
    "remote_access_app_requested": 11,
}
```

**Mandatory human-in-the-loop, enforced in storage, not just in the UI** ([`persistence.py`](persistence.py)): every officer sign-off is chained to the previous entry's hash, under a real cross-process lock, so the audit trail behind [Case Analysis & Sign-Off](frontend/src/pages/CaseAnalysisSignOff.tsx) and the [Audit Log](frontend/src/pages/AuditLog.tsx) is tamper-evident, not just tamper-logged:

```python
def append(self, entry: dict) -> dict:
    with _LOCK, _file_lock(self._path):
        entries = self._read()
        prev_hash = entries[0]["_entry_hash"] if entries else _GENESIS_HASH
        stamped = dict(entry)
        stamped["_prev_hash"] = prev_hash
        stamped["_entry_hash"] = _entry_hash(prev_hash, {**entry, "_prev_hash": prev_hash})
        entries.insert(0, stamped)  # newest first
        self._write(entries)
        return stamped
```

## Results on Real Complaint Data

Every other number in this README comes from [`fixtures/sample_complaints.csv`](fixtures/sample_complaints.csv) — **clean, hand-written synthetic text**, shaped specifically to exercise each code path. It is good for regression-testing the code's own logic, but it is not evidence the system works on how people actually write complaints. This section instead reports what the pipeline actually produces on [`fixtures/real_dataset_sample.csv`](fixtures/real_dataset_sample.csv) — 10 rows taken **verbatim, unedited** from [Dev523/Crime-Reports-Dataset](https://huggingface.co/datasets/Dev523/Crime-Reports-Dataset) on Hugging Face (Apache-2.0, ~125k rows, appears derived from the real I4C/NCRP dataset released during the CyberGuard AI Hackathon) — real run-on sentences, missing punctuation, bank names spelled as prose instead of structured fields.

Reproducible with one command, no fixture editing required:

```bash
python run_real_dataset_report.py
```

**Actual output, this session, unedited:**

| Row | NCRP Category (real label) | Extractable signal? | Risk level | AI fraud-type suggestion | Confidence | Self-critique concerns raised |
|---|---|---|---|---|---|---|
| 1 | Online and Social Media Related Crime | No | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 2 | Online Financial Fraud | No | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 3 | Online Financial Fraud | **Yes** | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 4 | Online Financial Fraud | No | Low (0.0%) | Fake banking/financial | 0.45 | 2 |
| 5 | Online Financial Fraud | No | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 6 | Online and Social Media Related Crime | No | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 7 | Online Financial Fraud | **Yes** | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 8 | Online Financial Fraud | No | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 9 | Online Financial Fraud | No | Low (0.0%) | Suspicious — category undetermined | 0.20 | 2 |
| 10 | Any Other Cyber Crime | **Yes** | Low (16.9%) | Other cyber-fraud | 0.45 | 3 |

**Summary, computed, not estimated:**

| Metric | Value |
|---|---|
| Rows producing at least one extractable indicator | 3 / 10 |
| Rows triggering a payment-risk red flag | 1 / 10 |
| Mean classification confidence | 0.25 |
| Mean self-critique concerns raised per row | 2.1 |
| Rows the self-critique pass flagged as low-confidence or under-corroborated | 10 / 10 |

**Read honestly, not generously:** on this real sample, the regex-only extraction layer finds a signal in only 3 of 10 complaints, and the self-critique pass ([`self_critique.py`](self_critique.py)) correctly flags every single classification as low-confidence or under-corroborated — it is doing its job of refusing to let an 8-of-10 "undetermined" result look more confident than it is. The gap is already named, not hidden: [`tests/test_realistic_data.py`](tests/test_realistic_data.py) encodes this exact finding as a locked-in regression test, and documents two specific causes — free-form prose with no structured identifier at all (a name instead of a handle), and at least one domain with stripped punctuation ("Vimeocom" instead of "Vimeo.com") that the current dot-dependent domain regex cannot see. This is precisely the gap the spec's optional LLM-classification layer exists to close; this prototype reports it rather than papering over it with a weakened assertion.

**On sample size:** this sandbox has no outbound network path to Hugging Face's file storage, so only the 10-row sample already vendored into [`fixtures/real_dataset_sample.csv`](fixtures/real_dataset_sample.csv) could be run here — not the full ~125k-row dataset. Ten rows is a real but small sample; treat the table above as a documented finding on that sample, not a statistically representative benchmark. Re-running [`run_real_dataset_report.py`](run_real_dataset_report.py) against the full `train.csv`/`test.csv` from the dataset's repo, somewhere with normal internet access, is the natural next step before citing these numbers as general performance.

## Working Demo

All screenshots below are **real captures of the running application** (Playwright, headless Chromium) hitting the live FastAPI backend over real fixture data — not mockups.

<table>
<tr>
<td width="50%"><img src="assets/screenshot_complaint_detail.png" alt="Complaint Detail page"></td>
<td width="50%"><img src="assets/screenshot_fraud_ring.png" alt="Fraud-Ring Correlation graph"></td>
</tr>
<tr>
<td align="center"><sub><b>Complaint Detail</b> — extracted indicators, animated risk-flag bars, AI self-critique panel, Golden-Hour box</sub></td>
<td align="center"><sub><b>Fraud-Ring Correlation</b> — cross-batch graph with fund-layering velocity box</sub></td>
</tr>
<tr>
<td width="50%"><img src="assets/screenshot_jurisdiction.png" alt="Jurisdiction & Fund-Trail Flags page"></td>
<td width="50%"><img src="assets/screenshot_admin.png" alt="Admin Settings — live scoring configuration"></td>
</tr>
<tr>
<td align="center"><sub><b>Jurisdiction &amp; Multi-State Fund-Trail Flags</b> — the new, research-grounded page</sub></td>
<td align="center"><sub><b>Admin Settings</b> — live, officer-tunable risk-scoring weights (spec requirement, not a mockup)</sub></td>
</tr>
</table>

**Write-up:** an officer signs in, lands on the Triage Dashboard where every complaint is already extracted, scored, and bucketed (Escalate Now / Queue for Review / Insufficient Signal) by the local rule-based pipeline — no network call required. Opening a complaint shows the AI's indicators and classification clearly marked unverified, next to its own self-critique and a live fund-freeze countdown. Confirming or overriding routes to Case Analysis & Sign-Off, a per-indicator confirm/reject table; signing off unlocks the Legal Document Preview, where an evidence certificate and takedown notice are drafted — never auto-filed — with an optional Sahyog-format export. Fraud-Ring Correlation and Jurisdiction pages surface what a single-complaint view can't: shared infrastructure across the batch, and fund trails about to cross a state line.

> Icon glyphs may render as short text labels in a screenshot taken without outbound internet access (Material Symbols is loaded from Google Fonts); with normal internet access in deployment, icons render as intended.

## Prerequisites

| Tool | Version used in this project | Notes |
|---|---|---|
| 🐍 [Python](https://www.python.org/) | ≥ 3.10 | Standard library only for the detection pipeline; `fastapi`/`uvicorn` for the API layer |
| 🟩 [Node.js](https://nodejs.org/) | 22.x (npm 10.x) | For the Vite/React frontend |
| 🌐 A modern browser | — | Chrome/Edge/Firefox; UI uses CSS custom properties and `prefers-reduced-motion` |
| 🔧 [git](https://git-scm.com/) | any recent | To clone this repository |

No database, no Docker, no cloud account, and no API key are required to run the full prototype — that's deliberate (see [Design](#design)).

## Getting Started

```bash
git clone <this-repository-url>
cd cyberpatrol

# 1. Backend — install and run the FastAPI wrapper
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000

# 2. Frontend — in a second terminal
cd frontend
npm install
npm run dev
```

Open the printed Vite URL (typically `http://localhost:5173`). The frontend talks to `http://localhost:8000` by default (override with `VITE_API_BASE` in `frontend/.env.local`); if the backend isn't running, every page still works against local mock data with a visible "degraded" banner.

To run the original offline CLI demo (no server at all):

```bash
python demo.py
```

With the backend running, FastAPI auto-generates interactive Swagger docs at `http://localhost:8000/docs` — every endpoint below, live, with a "Try it out" button, no separate API-doc file to keep in sync.

## API Reference

| Method | Endpoint | What it does |
|---|---|---|
| `GET` | `/api/complaints` | Full pipeline output (extraction → risk → classification → self-critique → fraud-ring → jurisdiction → golden-hour) for every complaint in the fixture set. |
| `GET` | `/api/complaints/{id}` | Same, for one complaint. |
| `GET` | `/api/search?q=` | Free-text/indicator search across all complaints ([Indicator Search](frontend/src/pages/IndicatorSearch.tsx)). |
| `GET` | `/api/stats/overview` | Batch-level aggregates: escalation/blacklist/golden-hour counts, average risk, and the [AI accuracy feedback loop](#human-in-the-loop-and-audit-trail) stats below. |
| `GET` | `/api/system-health` | Rule-based vs. LLM method mix and backend reachability, for [System Health](frontend/src/pages/SystemHealth.tsx). |
| `GET` | `/api/config` | The live, officer-tunable scoring parameters (`RED_FLAG_WEIGHTS`, lookalike-similarity floor, max complaint length). |
| `POST` | `/api/config/weights` | Nodal-officer-only (server-enforced). Changes a red-flag weight live — the next `/api/complaints` call reflects it immediately. |
| `GET` | `/api/audit-log` | The full hash-chained log, newest first. |
| `GET` | `/api/audit-log/integrity` | Re-walks the hash chain and reports the first broken link, if any — a real check, not a decorative badge. |
| `POST` | `/api/complaints/{id}/confirm` | Records a complaint-level officer sign-off (unlocks the legal-document drafts). |
| `POST` | `/api/complaints/{id}/indicators/verify` | Records **one** officer confirm/reject disposition on **one** AI-suggested indicator — the granular data the false-positive-rate metric above is computed from. |
| `GET` | `/api/complaints/{id}/legal-documents` | Drafts the Section 63 BSA certificate and Section 79(3)(b) reasoned intimation from this complaint's own data. |
| `GET` | `/api/complaints/{id}/website-evidence` | Runs the bounded, read-only DNS/HTTP-HEAD/TLS check against this complaint's first extracted domain. |

## Design

Highlights:

- **Palette** — navy `#122B52`, warm gold `#C9A227`, crimson `#8E1F2B` — a close approximation of the Tamil Nadu Police emblem's color direction (not a pixel-extracted match).
- **Typography** — IBM Plex Sans for UI chrome, IBM Plex Mono for codes/hashes/numeric data, Noto Sans Tamil for தமிழ் content.
- **The one non-negotiable design rule, carried through every single page:** an AI-generated finding is *visually* distinct from an officer-confirmed one — dashed border + muted badge + "AI-Suggested · Unverified" label, until an action makes it solid, labeled, and timestamped with an officer ID.
- **Motion** — Framer Motion on every page (fade/stagger on mount, hover-lift on interactive cards, a shared `layoutId` underline for active nav/tabs, `AnimatePresence` for collapsible panels and toasts), tuned to the design system's own "no decorative bounce" motion guidance and respecting `prefers-reduced-motion`.
- **Logo** — [`branding/sentinel-ncrp-logo.webp`](branding/sentinel-ncrp-logo.webp), a shield + gold scan-ring mark.

## Project Structure

```
cyberpatrol/
├── extractor.py, risk_scoring.py, blacklist_check.py, classification.py   # Core pipeline (spec floor)
├── self_critique.py, fraud_ring.py, jurisdiction.py, golden_hour.py       # New agentic/research-grounded modules
├── demo.py                                                                # Offline CLI demo, no server needed
├── run_real_dataset_report.py                                            # Reproduces the Results section's numbers
├── legal_documents.py, website_evidence.py, persistence.py               # Trust & compliance layer
├── api/main.py                                                           # FastAPI wrapper (JSON only, no new logic)
├── fixtures/                                                             # Synthetic sample + real-dataset-derived complaints, blacklist seed
├── tests/                                                                # 86 pytest tests, one file per module
├── frontend/                                                             # React + TypeScript app (17 pages)
│   └── src/{pages,components,lib,types,i18n}/
├── branding/                                                             # Approved logo asset
├── assets/                                                               # README images (hero, architecture, screenshots)
├── DECISIONS.md, REVIEW_NOTES.md, UNTESTED_CONDITIONS.md                 # Engineering transparency log (see below)
└── PROTOTYPE_UNIQUES.md                                                  # Strategy doc
```

## Testing

```bash
python -m pytest -q
```

89/89 tests passing — covering DoS-safety regex bounds, extraction edge cases (including a [live-found bug](REVIEW_NOTES.md) fixed this session), risk scoring, blacklist fuzzy-matching, classification fallback behavior, the self-critique/fraud-ring/jurisdiction/golden-hour modules, legal-document structure, bounded website-evidence checks, a realistic-data smoke test, a real-multi-process concurrency test for the hash-chained audit log, and the AI-feedback false-positive-rate computation.

```bash
cd frontend && npm run build   # tsc -b && vite build — typechecks and builds all 17 pages
```

**Verification performed this session, not just claimed:**

| Check | Result |
|---|---|
| ✅ Backend test suite (`python -m pytest -q`) | 89/89 passing |
| ✅ Frontend typecheck + production build (`tsc -b && vite build`) | Clean — 17 pages build, zero errors |
| 🔗 Every relative link in this README resolves to a real file | 82/82 checked, 0 broken |
| 📊 [Real-dataset report](#results-on-real-complaint-data) reproduced (`python run_real_dataset_report.py`) | Output matches the table above, byte-for-byte |
| 🔐 Hash-chain integrity after concurrent writes (`tests/test_persistence.py`) | 5 real OS subprocesses × 8 appends each → all 40 entries intact |
| 🖼️ Login-page/top-bar logo contrast | Verified by Playwright screenshot, not just by eye |

## Documentation

This project keeps an explicit, running engineering-transparency log instead of only a clean final diff — the same discipline [`about_engineering_transparency`](frontend/src/pages/AboutTransparency.tsx) surfaces in-app:

- [`DECISIONS.md`](DECISIONS.md) — every non-obvious architectural/product decision, and why, in the order they were made.
- [`REVIEW_NOTES.md`](REVIEW_NOTES.md) — self-critique passes against the spec, including a section on a real bug a live screenshot caught that unit tests didn't.
- [`UNTESTED_CONDITIONS.md`](UNTESTED_CONDITIONS.md) — explicit, numbered list of assumptions and edge cases not yet verified against real NCRP data.
- [`PROTOTYPE_UNIQUES.md`](PROTOTYPE_UNIQUES.md) — the differentiator strategy in full.

## Known Limitations

Stated here in the open, not just in [`UNTESTED_CONDITIONS.md`](UNTESTED_CONDITIONS.md):

- 🤖 No LLM is actually wired in — [`classify_fraud_type`](classification.py) always runs the rule-based fallback path in this prototype. The System Health chart's rule/LLM mix uses illustrative demo numbers, labeled as such.
- 🗺️ [`jurisdiction.py`](jurisdiction.py)'s IFSC→state lookup is a 5-entry demo table covering only this project's fixture data, not a general IFSC resolver.
- ⏱️ [`golden_hour.py`](golden_hour.py)'s likelihood bands are quoted from public 1930-helpline reporting, not a model trained on this project's own outcome data.
- 💾 Officer sessions (frontend-only, by design) and live-tuned scoring weights are still held in memory only and reset on a backend restart; the audit log and officer confirmations, by contrast, are now durably persisted and hash-chained on disk (see [Human-in-the-Loop and Audit Trail](#human-in-the-loop-and-audit-trail)) — that gap has been closed, this one has not.
- 🔒 [`website_evidence.py`](website_evidence.py)'s check has never been exercised against a real live network — only against local fixtures — since this sandbox's outbound network is restricted; the DNS/HEAD/TLS logic itself is unit-tested, but not yet proven against the open internet.
- 📉 The [real-data results](#results-on-real-complaint-data) above are measured on only 10 real rows — the full ~125k-row source dataset could not be downloaded into this sandbox (no outbound path to Hugging Face's file storage); the 3/10 signal rate is a genuine, reproducible finding on that sample, not a validated benchmark.
- 🗣️ Tamil UI strings are the builder's own translation, not yet reviewed by a native speaker or officer.

**Natural next steps, not yet built:** two patterns worth borrowing from elsewhere. First, OCR'd extraction from the evidence a complainant actually has — payment-app screenshots, chat logs — rather than only free-text, the same way automated document review elsewhere has cut manual evaluation time by cutting straight to the structured fields inside an image instead of asking a person to retype them. Second, a deeper red-flag table: [`risk_scoring.py`](risk_scoring.py)'s [`RED_FLAG_WEIGHTS`](risk_scoring.py) currently checks 8 signals; specialized fraud-document scrutiny elsewhere runs into the hundreds of narrow checks on a single document. Both are scoped out of this 24–36 hour build deliberately, not overlooked.

## License

**Code, documentation, and original assets in this repository:** Apache-2.0 — see [`LICENSE`](LICENSE) if present, or the standard [Apache-2.0 text](https://www.apache.org/licenses/LICENSE-2.0) otherwise. Permissive by design: a Cyber Crime Wing or another hackathon team should be able to take this, fork it, and extend it without friction.

**Third-party data used, and under what terms:**
- [`fixtures/real_dataset_sample.csv`](fixtures/real_dataset_sample.csv) — 10 rows from [Dev523/Crime-Reports-Dataset](https://huggingface.co/datasets/Dev523/Crime-Reports-Dataset) on Hugging Face, itself Apache-2.0 licensed. Used under that license, unmodified text, with provenance documented in [`fixtures/README.md`](fixtures/README.md) and the [Results](#results-on-real-complaint-data) section above.
- [`fixtures/sample_complaints.csv`](fixtures/sample_complaints.csv) and [`fixtures/blacklist_seed.csv`](fixtures/blacklist_seed.csv) — synthetic, written for this project; no third-party rights involved.
- Icons: [Material Symbols](https://fonts.google.com/icons) (Apache-2.0). Typography: [IBM Plex Sans/Mono](https://github.com/IBM/plex) (SIL Open Font License) and [Noto Sans Tamil](https://fonts.google.com/noto/specimen/Noto+Sans+Tamil) (SIL Open Font License).

**What this license does *not* grant or imply:** it is a software license, not a certification. Apache-2.0 says nothing about whether the Section 63 BSA / Section 79(3)(b) document drafts this project produces are legally sufficient for any specific case — that determination is always the signing officer's and the Cyber Crime Wing's own, per the "draft, never auto-filed" principle in [Legal Grounding](#legal-grounding). Likewise, licensing the code does not constitute endorsement by, or affiliation with, the Tamil Nadu Police, NCRP, I4C, or MHA — see the disclaimer below.

**Attribution:** built independently, by one person, as a submission to the TN Police Hackathon 2026 — no team, no company, no prior commercial product behind it. This is a hackathon prototype, **not an official Tamil Nadu Police product**, and nothing in this repository should be read as a statement on behalf of the Tamil Nadu Police Cyber Crime Wing, NCRP, I4C, or the Government of India.
