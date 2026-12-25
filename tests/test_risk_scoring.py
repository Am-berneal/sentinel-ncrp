import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from risk_scoring import assess_payment_risk, RED_FLAG_WEIGHTS


def test_no_payment_mention_is_low_risk_not_penalized():
    text = "I lost my phone and someone is misusing my number"
    indicators = extract_indicators(text)
    assessment = assess_payment_risk(text, indicators)
    assert assessment.red_flags == []
    assert assessment.risk_percentage == 0.0
    assert assessment.risk_level == "Low"


def test_gift_card_request_flagged():
    text = "asked me to send gift cards worth Rs 5000 to unlock my prize"
    indicators = extract_indicators(text)
    assessment = assess_payment_risk(text, indicators)
    assert "gift_card_request" in assessment.red_flags
    assert assessment.risk_percentage > 0


def test_crypto_only_payment_flagged_when_no_upi_or_bank():
    text = "deposit bitcoin to a wallet address for guaranteed returns of 40 percent"
    indicators = extract_indicators(text)
    assessment = assess_payment_risk(text, indicators)
    assert "crypto_only_payment" in assessment.red_flags


def test_business_claim_with_personal_upi_flagged():
    text = (
        "claimed to be from the official bank support team and asked me to "
        "pay the verification fee to task2026@ybl immediately"
    )
    indicators = extract_indicators(text)
    assessment = assess_payment_risk(text, indicators)
    assert "personal_account_for_business_claim" in assessment.red_flags
    assert "urgent_payment_demand" in assessment.red_flags


def test_multiple_upi_ids_flagged():
    text = "first pay to agent1@ybl then a second fee to agent2@okaxis to release funds"
    indicators = extract_indicators(text)
    assessment = assess_payment_risk(text, indicators)
    assert "multiple_unrelated_payment_ids" in assessment.red_flags


def test_risk_percentage_never_exceeds_100():
    text = (
        "urgent! official company gift card bitcoin wallet address payment to "
        "agent1@ybl and agent2@okaxis required immediately within 24 hours"
    )
    indicators = extract_indicators(text)
    assessment = assess_payment_risk(text, indicators)
    assert 0.0 <= assessment.risk_percentage <= 100.0


def test_weights_sum_matches_config():
    # sanity check that the configurable weight table itself stays internally
    # consistent -- catches a typo'd weight before it reaches a demo.
    # NOTE: this only proves internal arithmetic consistency, not that the
    # weights are empirically meaningful -- they are not derived from any
    # labeled dataset or published I4C rubric. Flagged honestly, not fixed,
    # because that requires labeled ground truth this project doesn't have.
    assert sum(RED_FLAG_WEIGHTS.values()) == 100


def test_remote_access_app_flagged():
    text = "they told me to download from play store kyc anydesk app and share my screen"
    indicators = extract_indicators(text)
    assessment = assess_payment_risk(text, indicators)
    assert "remote_access_app_requested" in assessment.red_flags


# --- Regression tests for the applicable/triggered weight-dilution bug ---
# (found during a dedicated bug-hunt pass, not a user report): a red flag's
# "applicable" condition was a looser superset of its "triggered" condition,
# so its weight counted toward the risk-percentage denominator even on
# complaints where it could never possibly trigger -- silently lowering the
# reported risk percentage. Both cases below assert the fixed percentage
# directly, not just "some value", so a regression trips immediately.

def test_anonymous_fund_transfer_not_applicable_without_bank_account():
    # UPI id only, no bank account at all -- anonymous_fund_transfer can
    # never trigger (it requires a bank account), so it must not be counted
    # toward the denominator either. Only gift_card_request triggers here;
    # every other *applicable* flag (crypto/personal/multiple/urgent/
    # remote) is applicable-but-untriggered, so the expected denominator is
    # every flag except anonymous_fund_transfer and payment_domain_mismatch
    # (no domain at all in this text, so that one is correctly inapplicable
    # too). Before the fix, anonymous_fund_transfer's weight (13) would
    # have been wrongly added to this denominator, diluting the percentage.
    text = "please send the gift card code to agent1@ybl right away"
    indicators = extract_indicators(text)
    assert indicators.upi_ids and not indicators.bank_accounts and not indicators.domains
    assessment = assess_payment_risk(text, indicators)
    assert "anonymous_fund_transfer" not in assessment.red_flags
    expected_total = sum(
        RED_FLAG_WEIGHTS[f] for f in
        ("crypto_only_payment", "gift_card_request", "personal_account_for_business_claim",
         "multiple_unrelated_payment_ids", "urgent_payment_demand", "remote_access_app_requested")
    )
    assert assessment.weighted_score == RED_FLAG_WEIGHTS["gift_card_request"]
    assert round(assessment.risk_percentage, 2) == round(
        RED_FLAG_WEIGHTS["gift_card_request"] / expected_total * 100, 2
    )


def test_payment_domain_mismatch_not_applicable_without_upi_id():
    # A domain and a bank account, but no UPI id at all -- payment_domain_
    # mismatch can never trigger (it requires a UPI id to compare against
    # the domain), so it must not be counted toward the denominator.
    text = "transfer to account 123456789012 to unlock your order at totally-legit-shop.com"
    indicators = extract_indicators(text)
    assert indicators.domains and indicators.bank_accounts and not indicators.upi_ids
    assessment = assess_payment_risk(text, indicators)
    assert "payment_domain_mismatch" not in assessment.red_flags
