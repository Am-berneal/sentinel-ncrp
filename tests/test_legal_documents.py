import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from legal_documents import draft_evidence_certificate, draft_takedown_notice


def test_certificate_cites_section_63_not_65b():
    cert = draft_evidence_certificate("NCRP-TEST-0001", "pay to agent1@ybl now", {"upi_ids": ["agent1@ybl"]})
    assert "Section 63(4)" in cert.legal_citation
    assert "65B" not in cert.legal_citation or "replaced" in cert.legal_citation


def test_certificate_has_two_independently_signed_parts():
    # Regression/structure test for the official Schedule format (verified
    # via web research this session, not assumed): Part A (the device-
    # responsible declarant) and Part B (the cyber-forensics expert) are
    # two separate statements, each with its own signature block -- a
    # single merged "certifying officer" signature line is not sufficient.
    cert = draft_evidence_certificate("NCRP-TEST-0001b", "text", {"upi_ids": []})
    assert "Part A" in cert.part_a.role
    assert "Part B" in cert.part_b.role
    assert cert.part_a.signature_block_placeholder != cert.part_b.signature_block_placeholder
    # Part A alone carries the lawful-control/working-properly statement;
    # Part B must not repeat it (per the Schedule's own structure).
    assert "lawful control" in cert.part_a.statement
    assert "lawful control" not in cert.part_b.statement
    assert "two" in cert.human_action_required.lower() or "Part A" in cert.human_action_required


def test_certificate_hash_is_deterministic_and_complaint_specific():
    cert_a = draft_evidence_certificate("NCRP-A", "same text", {"upi_ids": []})
    cert_b = draft_evidence_certificate("NCRP-B", "same text", {"upi_ids": []})
    cert_a_again = draft_evidence_certificate("NCRP-A", "same text", {"upi_ids": []})
    assert cert_a.part_a.hash_value != cert_b.part_a.hash_value  # different complaint id -> different hash
    assert cert_a.part_a.hash_value == cert_a_again.part_a.hash_value  # same inputs -> same hash
    assert cert_a.part_a.hash_value == cert_a.part_b.hash_value  # both parts attest to the same record


def test_certificate_lists_real_payment_identifiers():
    indicators = extract_indicators("pay to scammer123@okaxis or account 123456789012 IFSC HDFC0001842").as_dict()
    cert = draft_evidence_certificate("NCRP-TEST-0002", "pay to scammer123@okaxis", indicators)
    assert "scammer123@okaxis" in cert.part_a.statement
    assert "123456789012" in cert.part_a.statement and "HDFC0001842" in cert.part_a.statement


def test_takedown_notice_requires_a_domain():
    # No domain extracted at all -- must honestly report it can't draft a
    # notice rather than inventing a recipient/domain.
    notice = draft_takedown_notice("NCRP-TEST-0003", {"domains": [], "social_handles": []})
    assert notice.can_draft_notice is False
    assert notice.reason_if_not_draftable


def test_takedown_notice_cites_section_79_and_lists_real_domain():
    notice = draft_takedown_notice(
        "NCRP-TEST-0004",
        {"domains": ["tn-task-earn.in"], "social_handles": ["@chennai_fx_signals"]},
        risk_level="Critical",
    )
    assert notice.can_draft_notice is True
    assert "79(3)(b)" in notice.legal_citation
    assert "tn-task-earn.in" in notice.body_text
    assert "@chennai_fx_signals" in notice.body_text
    assert "Critical" in notice.stated_reason


def test_takedown_notice_is_an_intimation_with_reason_rank_and_window():
    # Regression test for the 2025 Rule 3(1)(d) amendment requirements
    # (verified via web research this session): a Section 79(3)(b) item
    # must be phrased as a reasoned intimation (not a 69A-style blocking
    # order), must record WHY, must name the issuing officer's rank, and
    # must state the intermediary's compliance window.
    notice = draft_takedown_notice("NCRP-TEST-0006", {"domains": ["bad.example"], "social_handles": []})
    assert "reasoned intimation" in notice.body_text
    assert notice.stated_reason
    assert notice.issuing_officer_rank_placeholder
    assert notice.compliance_window


def test_both_documents_are_explicitly_drafts_never_auto_signed():
    cert = draft_evidence_certificate("NCRP-TEST-0005", "text", {"upi_ids": []})
    notice = draft_takedown_notice("NCRP-TEST-0005", {"domains": ["bad.example"], "social_handles": []})
    assert "DRAFT" in cert.status and "SIGNATURE" in cert.status
    assert "DRAFT" in notice.status and "SIGNATURE" in notice.status
    assert "does not sign" in cert.human_action_required
    assert "does not send" in notice.human_action_required
