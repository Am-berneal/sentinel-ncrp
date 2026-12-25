import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from risk_scoring import assess_payment_risk
from classification import classify_fraud_type
from self_critique import critique_classification


def test_low_confidence_fallback_raises_concern():
    text = "Something vaguely suspicious happened but no real details."
    indicators = extract_indicators(text)
    risk = assess_payment_risk(text, indicators)
    classification = classify_fraud_type(text, indicators, risk)
    critique = critique_classification(text, indicators, risk, classification)
    assert classification.method == "rule_based_fallback"
    # Low corroboration should always be flagged regardless of exact wording.
    assert critique.concerns
    assert critique.confidence_adjustment < 0


def test_well_corroborated_case_has_fewer_or_no_concerns():
    text = (
        "Urgent! Pay immediately via UPI scammer@okaxis or bitcoin wallet, "
        "visit hxxps://fake-bank-verify[.]com and install anydesk now, "
        "account will be blocked otherwise."
    )
    indicators = extract_indicators(text)
    risk = assess_payment_risk(text, indicators)
    classification = classify_fraud_type(text, indicators, risk)
    critique = critique_classification(text, indicators, risk, classification)
    # Multiple corroborating indicator types present -> should not trigger
    # the "too few signals" concern.
    assert not any("independent indicator type" in c for c in critique.concerns)


def test_as_dict_shape():
    text = "test"
    indicators = extract_indicators(text)
    risk = assess_payment_risk(text, indicators)
    classification = classify_fraud_type(text, indicators, risk)
    critique = critique_classification(text, indicators, risk, classification)
    d = critique.as_dict()
    assert set(d.keys()) == {"concerns", "confidence_adjustment", "note"}
    assert isinstance(d["concerns"], list)
    assert isinstance(d["note"], str)
