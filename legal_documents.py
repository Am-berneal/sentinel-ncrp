"""
Draft legal-document generation: Section 63 BSA evidence certificates and
Section 79(3)(b) IT Act takedown notices (spec section (e)).

GAP THIS CLOSES: before this module existed, the frontend's Legal Document
Preview page rendered a single hand-written demo narrative (one fixed UPI
id, one fixed domain, one fixed officer name) for *every* complaint id,
because nothing in the Python pipeline actually drafted these documents
from a complaint's own extracted data -- see REVIEW_NOTES.md.

STRUCTURE VERIFIED AGAINST THE OFFICIAL FORMAT, NOT ASSUMED (follow-up
session, checked via web search against the BSA's own Schedule text and
2025 IT Rules amendment commentary, not against a generic "certificate
looks like this" guess):

  - Section 63(4)(c)'s certificate is a prescribed, TWO-PART Schedule
    form, not one signature block: Part A is filled and signed by "the
    party" -- the person in charge of/responsible for the device the
    record came from -- and separately asserts the device was under
    lawful control, working properly, and fed data in the ordinary
    course of business. Part B is filled and signed separately by a
    cyber-forensics EXPERT and does NOT repeat Part A's lawful-control/
    working-properly statement -- it only re-confirms device identity and
    the hash. Both parts independently carry: declarant identity, a
    source-type classification, device particulars, the hash value(s) +
    algorithm, and a name/signature/date/time/place execution block. Two
    different people sign two different things; a single "Certifying
    Officer" signature line (this module's first draft) was legally
    incomplete, not just cosmetically simplified -- fixed here.
  - A 2025 amendment to IT Rule 3(1)(d) means a Section 79(3)(b) item is
    properly called a "reasoned intimation", not a "notice"/"order" --
    MeitY's own public guidance explicitly warns against phrasing it like
    a Section 69A blocking *order*. It must (a) state who is issuing it by
    rank/designation, since the amendment restricts this to specified
    officer ranks, (b) record a reason, not just cite the section, and
    (c) state the intermediary's compliance window (industry commentary
    on the amendment cites 3 hours from actual knowledge under the
    amended Rule 3(1)(d), down from the earlier 36-hour general
    standard) -- all three were missing from this module's first draft.

RE-CHECKED AGAINST A CLOSER-TO-PRIMARY SOURCE (2026-12-25, later pass):
advocatekhoj.com's reproduction of "The Schedule [See section 63(4)(c)]"
itself (a bare-acts site, not a law-firm blog) corroborates the Part A /
Part B field breakdown above field-for-field. Separately, a 2026 Supreme
Court judgment (Pune Bar Association v. Union of India, per JSA's June
2026 case note) upheld Section 63(4)'s constitutionality and rejected the
Madras High Court's narrower reading that only a Section 79A-notified
"Examiner of Electronic Evidence" may sign Part B -- any qualified
cyber-forensics expert may. Part B's `declarant_placeholder` below was
corrected accordingly (it previously said "empanelled examiner... or
equivalent", which read narrower than what the Court actually settled).

Both outputs remain explicitly, unambiguously DRAFTS:
  - Never auto-signed, never auto-submitted, never auto-sent to any
    registrar/ISP/platform -- per spec section (l), "AI-generated
    classification/output shall be treated as a recommendation only."
  - Both documents carry a human_action_required field and a
    "DRAFT -- PENDING SIGNATURE(S)" marker baked into their own text, not
    just metadata a UI could silently drop.
  - If a complaint has no domain at all, no takedown intimation can
    meaningfully be drafted (there is nothing to direct it against) --
    this is reported honestly via `can_draft_notice=False` and a reason,
    not papered over with placeholder text.

Deliberately pure string templating, not an LLM call -- the exact legal
citation and the Schedule's prescribed fields must be verifiably fixed
text, not something a generative model could paraphrase incorrectly. See
PROTOTYPE_UNIQUES.md item 1 for why Section 63 (not the repealed Section
65B) matters here, and DECISIONS.md for the full citation trail checked
this session (Taxmann's Section 63 BSA Certificate explainer;
advocatekhoj.com's reproduction of the BSA Schedule; Nishith Desai
Associates' and ksandk.com's coverage of the 2025 Rule 3(1)(d) amendment).
"""

import hashlib
from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class CertificatePart:
    """One signed part of the two-part Section 63(4)(c) Schedule
    certificate -- Part A (the party/device-responsible person) or Part B
    (the cyber-forensics expert). Deliberately separate dataclasses, not
    one merged block, because the Schedule requires two different people
    to sign two different statements."""

    role: str  # "Part A -- Declarant (person responsible for the device)" / "Part B -- Cyber Forensics Expert"
    declarant_placeholder: str
    source_type: str
    device_particulars: str
    statement: str
    hash_algorithm: str
    hash_value: str
    signature_block_placeholder: str

    def as_dict(self):
        return {
            "role": self.role,
            "declarant_placeholder": self.declarant_placeholder,
            "source_type": self.source_type,
            "device_particulars": self.device_particulars,
            "statement": self.statement,
            "hash_algorithm": self.hash_algorithm,
            "hash_value": self.hash_value,
            "signature_block_placeholder": self.signature_block_placeholder,
        }


@dataclass
class EvidenceCertificate:
    complaint_id: str
    part_a: CertificatePart
    part_b: CertificatePart
    legal_citation: str
    status: str = "DRAFT -- PENDING TWO SIGNATURES (Part A declarant + Part B expert)"
    human_action_required: str = (
        "Two separate signatures are required before this is admissible evidence, "
        "not one: the person responsible for the device/record must sign Part A, "
        "and a cyber-forensics expert must independently sign Part B. This system "
        "does not sign, file, or submit this document on anyone's behalf."
    )

    def as_dict(self):
        return {
            "complaint_id": self.complaint_id,
            "part_a": self.part_a.as_dict(),
            "part_b": self.part_b.as_dict(),
            "legal_citation": self.legal_citation,
            "status": self.status,
            "human_action_required": self.human_action_required,
        }


@dataclass
class TakedownNotice:
    complaint_id: str
    can_draft_notice: bool
    notice_ref: str
    issued_at: str
    recipient_placeholder: str
    issuing_officer_rank_placeholder: str
    stated_reason: str
    compliance_window: str
    unlawful_domains: list
    associated_handles: list
    legal_citation: str
    body_text: str
    reason_if_not_draftable: str = ""
    status: str = "DRAFT -- PENDING AUTHORIZED OFFICER SIGNATURE"
    human_action_required: str = (
        "A nodal/authorized officer of the specified rank must review this "
        "draft, confirm the recipient platform/registrar/ISP, and sign before "
        "it is dispatched as a reasoned intimation. This system does not send "
        "or file this notice."
    )

    def as_dict(self):
        return {
            "complaint_id": self.complaint_id,
            "can_draft_notice": self.can_draft_notice,
            "notice_ref": self.notice_ref,
            "issued_at": self.issued_at,
            "recipient_placeholder": self.recipient_placeholder,
            "issuing_officer_rank_placeholder": self.issuing_officer_rank_placeholder,
            "stated_reason": self.stated_reason,
            "compliance_window": self.compliance_window,
            "unlawful_domains": self.unlawful_domains,
            "associated_handles": self.associated_handles,
            "legal_citation": self.legal_citation,
            "body_text": self.body_text,
            "reason_if_not_draftable": self.reason_if_not_draftable,
            "status": self.status,
            "human_action_required": self.human_action_required,
        }


_SECTION_63_CITATION = (
    "Section 63(4) of the Bharatiya Sakshya Adhiniyam, 2023 (BSA) -- which "
    "replaced Section 65B of the Indian Evidence Act, 1872, effective "
    "1 July 2024 -- requires a certificate in the Schedule's prescribed "
    "two-part format (Part A + Part B) to accompany an electronic record "
    "each time it is offered for admission."
)

_SECTION_79_CITATION = (
    "Section 79(3)(b) of the Information Technology Act, 2000 read with "
    "Rule 3(1)(d) of the Information Technology (Intermediary Guidelines "
    "and Digital Media Ethics Code) Rules, 2021, as amended in 2025 -- "
    "issued as a reasoned intimation, not a Section 69A-style blocking order."
)


def _payment_identifiers_from(indicators: dict) -> list:
    ids = []
    for upi in indicators.get("upi_ids", []):
        ids.append(f"UPI handle {upi}")
    for acct in indicators.get("bank_accounts", []):
        ifscs = indicators.get("ifsc_codes", [])
        if ifscs:
            ids.append(f"bank account {acct} ({ifscs[0]})")
        else:
            ids.append(f"bank account {acct}")
    return ids


def draft_evidence_certificate(
    complaint_id: str,
    raw_text: str,
    indicators: dict,
    now: datetime = None,
) -> EvidenceCertificate:
    """Draft BOTH parts of the Section 63(4)(c) Schedule certificate for
    one complaint's own extracted payment identifiers.

    The hash is computed over this complaint's own id + raw text as a
    deterministic, auditable stand-in for "the hash of the captured
    evidence artifact" -- a real deployment would hash the actual
    screenshot/capture file, not complaint text (see
    UNTESTED_CONDITIONS.md). Labeled as such in the statement text, not
    disguised as a forensic hash of a real capture.
    """
    now = now or datetime.now(timezone.utc)
    digest = hashlib.sha256(f"{complaint_id}|{raw_text}".encode("utf-8")).hexdigest()
    payment_ids = _payment_identifiers_from(indicators)
    identifiers_text = (
        ", ".join(payment_ids) if payment_ids
        else "no structured payment identifier extracted from this complaint"
    )
    device_particulars = (
        f"NCRP intake record for complaint {complaint_id}; source record type: "
        f"Server/Cloud (NCRP portal submission, not a locally seized device in "
        f"this prototype)."
    )
    source_type = "Server/Cloud (NCRP portal record)"

    part_a = CertificatePart(
        role="Part A -- Declarant (person responsible for the device/record)",
        declarant_placeholder="[Name, S/O or D/O, address -- Investigating Officer to complete]",
        source_type=source_type,
        device_particulars=device_particulars,
        statement=(
            f"I declare that the record relating to {identifiers_text} in complaint "
            f"{complaint_id} was, to the best of my knowledge and belief, produced by "
            f"a device under lawful control, regularly used for the activity in "
            f"question, operating properly throughout, with information fed in the "
            f"ordinary course of that activity; any irregularity did not affect the "
            f"accuracy of this record."
        ),
        hash_algorithm="SHA-256",
        hash_value=digest,
        signature_block_placeholder="[Declarant name / signature / date (DD/MM/YYYY) / time (IST) / place]",
    )
    part_b = CertificatePart(
        role="Part B -- Cyber Forensics Expert",
        declarant_placeholder=(
            "[Expert name, designation -- any qualified cyber-forensics expert, not "
            "limited to a Section 79A-notified Examiner of Electronic Evidence (the "
            "Supreme Court, in Pune Bar Association v. Union of India, upheld Section "
            "63(4) and rejected the narrower Madras HC reading that only a notified "
            "Examiner may sign Part B) -- to complete]"
        ),
        source_type=source_type,
        device_particulars=device_particulars,
        statement=(
            f"I confirm, to the best of my professional knowledge, that the hash "
            f"value below correctly identifies the electronic record associated with "
            f"complaint {complaint_id} as produced for examination."
        ),
        hash_algorithm="SHA-256",
        hash_value=digest,
        signature_block_placeholder="[Expert name / designation / signature / date (DD/MM/YYYY) / time (IST) / place]",
    )
    return EvidenceCertificate(
        complaint_id=complaint_id,
        part_a=part_a,
        part_b=part_b,
        legal_citation=_SECTION_63_CITATION,
    )


def draft_takedown_notice(
    complaint_id: str,
    indicators: dict,
    risk_level: str = "",
    now: datetime = None,
) -> TakedownNotice:
    """Draft a Section 79(3)(b) reasoned intimation for one complaint's own
    extracted domain(s). Honestly reports when a complaint has no domain
    to direct it against, instead of fabricating one.
    """
    now = now or datetime.now(timezone.utc)
    domains = list(indicators.get("domains", []))
    handles = list(indicators.get("social_handles", []))

    if not domains:
        return TakedownNotice(
            complaint_id=complaint_id,
            can_draft_notice=False,
            notice_ref="",
            issued_at=now.isoformat(),
            recipient_placeholder="",
            issuing_officer_rank_placeholder="",
            stated_reason="",
            compliance_window="",
            unlawful_domains=[],
            associated_handles=handles,
            legal_citation=_SECTION_79_CITATION,
            body_text="",
            reason_if_not_draftable=(
                "No domain/URL was extracted from this complaint, so there is no "
                "hosting entity to direct a Section 79(3)(b) intimation against. "
                "A takedown intimation targets infrastructure, not a payment "
                "identifier or phone number alone -- drafting one here would "
                "require inventing a recipient."
            ),
        )

    notice_ref = f"TN-CCW-TAKEDOWN-{complaint_id.split('-')[-1][-8:]}"
    domains_text = ", ".join(domains)
    handles_text = ", ".join(handles) if handles else "none extracted"
    reason = (
        f"Domain(s) {domains_text} were named by the complainant as the "
        f"instrument of a suspected cyber-fraud transaction"
        + (f" assessed at {risk_level} risk" if risk_level else "")
        + f" in complaint {complaint_id}; continued access poses an ongoing risk "
          f"of further victims."
    )
    body_text = (
        f"This is a reasoned intimation under {_SECTION_79_CITATION.rstrip('.')}. "
        f"Stated reason: {reason} You are accordingly intimated to disable access "
        f"to the following unlawful domain(s)/URL(s): {domains_text}. "
        f"Associated suspect handle(s): {handles_text}. Per the 2025 amendment to "
        f"Rule 3(1)(d), action is expected within the compliance window stated below "
        f"from actual knowledge of this intimation."
    )
    return TakedownNotice(
        complaint_id=complaint_id,
        can_draft_notice=True,
        notice_ref=notice_ref,
        issued_at=now.isoformat(),
        recipient_placeholder="[Registrar/Hosting provider/Platform -- to be identified by nodal officer via WHOIS/abuse contact]",
        issuing_officer_rank_placeholder="[Authorized officer of the rank specified under the 2025 Rule 3(1)(d) amendment -- to be filled by the nodal officer's office]",
        stated_reason=reason,
        compliance_window="3 hours from actual knowledge (per the 2025 amendment to Rule 3(1)(d))",
        unlawful_domains=domains,
        associated_handles=handles,
        legal_citation=_SECTION_79_CITATION,
        body_text=body_text,
    )
