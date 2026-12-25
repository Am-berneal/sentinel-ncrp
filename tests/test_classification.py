import csv
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from risk_scoring import assess_payment_risk
from classification import classify_fraud_type, FRAUD_TYPES, ClassificationResult

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _classify_text(text, llm_call=None):
    indicators = extract_indicators(text)
    risk = assess_payment_risk(text, indicators)
    return classify_fraud_type(text, indicators, risk, llm_call=llm_call)


def test_fake_government_classified():
    text = "Caller claimed to be from Income Tax department, fake govt portal for refund"
    result = _classify_text(text)
    assert result.fraud_type == "Fake government"
    assert result.method == "rule_based_fallback"


def test_fake_loan_classified():
    text = "website offering loans asked for Aadhaar and processing fee via bank transfer"
    result = _classify_text(text)
    assert result.fraud_type == "Fake loan"


def test_fake_loan_not_misfiled_as_fake_banking_just_for_mentioning_ifsc():
    # Same bug class as the "aadhaar" fix above, resurfacing on a different
    # keyword pair: generic payment-mechanism details (IFSC, bank account,
    # debit card) are common to loan/job/e-commerce scams alike and must
    # not by themselves trigger "Fake banking/financial", which should be
    # reserved for actual bank-identity/portal impersonation.
    text = ("A website offering loans asked for processing fee via bank "
            "transfer to account number 123456789012 IFSC ABCD0123456")
    result = _classify_text(text)
    assert result.fraud_type == "Fake loan"


def test_bank_identity_impersonation_classified_as_fake_banking():
    text = ("i received a message from cell no that my SBI YONO Account has "
            "been suspended and to update your PAN card immediately")
    result = _classify_text(text)
    assert result.fraud_type == "Fake banking/financial"


def test_crypto_scam_classified():
    text = "deposit bitcoin to a wallet address for guaranteed returns of 40 percent monthly"
    result = _classify_text(text)
    assert result.fraud_type in ("Crypto/virtual-asset scam", "Fake investment/trading")


def test_remote_access_classified_as_other_cyberfraud():
    text = "download anydesk app and share my screen to fix the issue"
    result = _classify_text(text)
    assert result.fraud_type == "Other cyber-fraud"


def test_no_signal_is_undetermined_never_benign():
    # Critical: absence of keyword matches must never be reported as
    # "Benign/legitimate" -- that would be a false-negative risk the spec
    # explicitly guards against (human verification is mandatory either way,
    # but the AI layer itself should not even suggest benign from silence).
    text = "I went for a walk in the park yesterday"
    result = _classify_text(text)
    assert result.fraud_type != "Benign/legitimate"
    assert result.fraud_type == "Suspicious-category undetermined"


def test_rule_based_confidence_is_capped():
    text = ("income tax government aadhaar pan card loan processing fee "
            "job task part time bitcoin crypto wallet address invest returns "
            "trading guaranteed betting gambling casino order delivery refund")
    result = _classify_text(text)
    assert result.confidence <= 0.65


def test_human_verification_always_pending():
    for text in ["income tax refund scam", "just a normal sentence", ""]:
        result = _classify_text(text)
        assert result.human_verification == "PENDING"


def test_all_rule_based_fraud_types_are_in_taxonomy():
    texts = [
        "income tax government refund",
        "netbanking otp bank account",
        "loan processing fee",
        "part time job task",
        "bitcoin wallet address",
        "guaranteed returns trading invest",
        "betting gambling casino",
        "order delivery refund product",
        "anydesk remote access",
        "totally unrelated sentence with no signal at all",
    ]
    for text in texts:
        result = _classify_text(text)
        assert result.fraud_type in FRAUD_TYPES


def test_llm_call_used_when_provided_and_succeeds():
    def fake_llm(text, indicators_dict):
        return {"fraud_type": "Phishing", "confidence": 0.92,
                "explanation": "LLM-asserted phishing pattern"}

    result = _classify_text("some phishing-like text", llm_call=fake_llm)
    assert result.method == "llm"
    assert result.fraud_type == "Phishing"
    assert result.confidence == 0.92


def test_llm_failure_falls_back_to_rule_based_without_crashing():
    # This is the exact scenario named in the project's own pre-mortem:
    # cloud LLM API unreachable (venue wifi down, rate limited, timeout).
    # The pipeline must degrade gracefully, not crash or drop the record.
    def broken_llm(text, indicators_dict):
        raise ConnectionError("simulated: venue wifi down / API unreachable")

    text = "Caller claimed to be from Income Tax department asking for refund"
    result = _classify_text(text, llm_call=broken_llm)
    assert isinstance(result, ClassificationResult)
    assert result.method == "rule_based_fallback"
    assert result.fraud_type == "Fake government"
    assert "LLM call failed" in result.ai_explanation
    assert result.human_verification == "PENDING"


def test_llm_returning_invalid_fraud_type_also_falls_back():
    def malformed_llm(text, indicators_dict):
        return {"fraud_type": "Not A Real Category", "confidence": 0.9,
                "explanation": "hallucinated category"}

    result = _classify_text("income tax refund government scam", llm_call=malformed_llm)
    assert result.method == "rule_based_fallback"
    assert result.fraud_type in FRAUD_TYPES


def test_against_real_dataset_sample_never_crashes_and_never_claims_benign():
    path = os.path.join(BASE_DIR, "fixtures", "real_dataset_sample.csv")
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    for row in rows:
        result = _classify_text(row["crimeaditionalinfo"])
        assert isinstance(result, ClassificationResult)
        assert result.fraud_type in FRAUD_TYPES
        assert result.fraud_type != "Benign/legitimate"
        assert result.human_verification == "PENDING"
