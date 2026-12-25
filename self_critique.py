"""
Adversarial self-critique pass (PROTOTYPE_UNIQUES.md item 2).

After classify_fraud_type produces a result, this module runs a second,
independent rule-based pass whose only job is to argue against the first
pass's conclusion: what would make this classification wrong? It does not
replace the human reviewer -- it hands them a sharper question instead of
a bare label, per the spec's human-verification requirement.

Deliberately rule-based, not an LLM call: the critique has to be cheap,
offline-capable, and auditable (the reviewer should be able to see exactly
why each concern was raised), matching the same "local-first, LLM is
optional polish" principle used throughout classification.py and
risk_scoring.py.
"""

from dataclasses import dataclass, field

from extractor import ExtractedIndicators
from risk_scoring import RiskAssessment
from classification import ClassificationResult

# Below this confidence, the classifier itself is signalling real doubt --
# worth surfacing explicitly rather than letting a low number speak for
# itself in a table column a tired reviewer might skim past.
_LOW_CONFIDENCE_THRESHOLD = 0.5

# A single corroborating signal (one keyword match, one red flag) is weak
# evidence for a specific category; this threshold is intentionally the
# same "more than one independent signal" bar used informally elsewhere
# in the pipeline's own confidence-capping logic.
_MIN_CORROBORATING_SIGNALS = 2


@dataclass
class SelfCritique:
    concerns: list = field(default_factory=list)
    confidence_adjustment: float = 0.0
    note: str = ""

    def as_dict(self):
        return {
            "concerns": self.concerns,
            "confidence_adjustment": round(self.confidence_adjustment, 2),
            "note": self.note,
        }


def critique_classification(
    text: str,
    indicators: ExtractedIndicators,
    risk: RiskAssessment,
    classification: ClassificationResult,
) -> SelfCritique:
    concerns = []
    adjustment = 0.0

    if classification.method == "rule_based_fallback" and classification.confidence < _LOW_CONFIDENCE_THRESHOLD:
        concerns.append(
            f"Classifier itself reports low confidence ({classification.confidence:.2f}) on the "
            "rule-based fallback path -- treat the suggested fraud type as a weak prior, not a finding."
        )
        adjustment -= 0.1

    corroborating = sum([
        bool(indicators.upi_ids),
        bool(indicators.bank_accounts),
        bool(indicators.domains),
        bool(risk.red_flags),
        bool(indicators.phone_numbers),
    ])
    if corroborating < _MIN_CORROBORATING_SIGNALS:
        concerns.append(
            f"Only {corroborating} independent indicator type(s) support this classification -- "
            "a single signal (e.g. one keyword match) can produce an over-confident category label."
        )
        adjustment -= 0.1

    if classification.fraud_type == "Fake website" and not indicators.upi_ids and not indicators.bank_accounts:
        concerns.append(
            "Classified as 'Fake website' on domain presence alone, with no payment identifier "
            "corroborating financial fraud -- consider whether this is simply a reported suspicious "
            "link rather than an active scam in progress."
        )

    if risk.risk_percentage >= 70 and classification.confidence < 0.6:
        concerns.append(
            "Risk score is Critical but classification confidence is comparatively low -- the "
            "indicators strongly suggest fraud is occurring, but the specific category may be "
            "mis-assigned; do not let the high risk score imply the label is equally certain."
        )

    if not indicators.domains and not indicators.upi_ids and not indicators.bank_accounts \
            and not indicators.phone_numbers and risk.red_flags:
        concerns.append(
            "Red flags were detected from free-text keywords with no structured indicator "
            "(domain/UPI/bank account/phone) to anchor them -- verify the complaint text directly "
            "before escalating on keyword signal alone."
        )

    if not concerns:
        note = "No material objections raised; classification is corroborated by multiple independent signals."
    else:
        note = (
            f"{len(concerns)} concern(s) raised against the primary classification -- "
            "review before relying on the suggested fraud type."
        )

    return SelfCritique(concerns=concerns, confidence_adjustment=adjustment, note=note)
