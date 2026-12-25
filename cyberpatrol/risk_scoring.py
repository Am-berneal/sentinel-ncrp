"""
Payment red-flag detection and risk scoring (spec sections g/h/i/j).

Rule-based and configurable on purpose: the spec explicitly requires
"The scoring methodology should be configurable by the Cyber Crime Wing"
and "a configurable rules-based scoring mechanism rather than treating all
red flags as equally significant" -- so weights live in one place
(RED_FLAG_WEIGHTS) and are not hard-coded into the detection logic.
"""

import re
from dataclasses import dataclass, field

from extractor import ExtractedIndicators


# Weight out of 100 total, redistributed proportionally if not all flags
# are applicable to a given complaint. Kept deliberately simple (not ML)
# so the "AI Explanation" column in the output stays human-readable.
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

_URGENCY_KEYWORDS = (
    "urgent", "immediately", "within 24 hours", "last chance", "act now",
    "limited time", "your account will be blocked",
)
_GIFT_CARD_KEYWORDS = ("gift card", "gift voucher", "google play card")
_CRYPTO_KEYWORDS = ("bitcoin", "crypto", "usdt", "wallet address")
_BUSINESS_CLAIM_KEYWORDS = (
    "company", "official", "support", "bank", "government", "department",
    "income tax", "customs",
)


@dataclass
class RiskAssessment:
    red_flags: list = field(default_factory=list)
    weighted_score: int = 0
    risk_percentage: float = 0.0
    risk_level: str = "Low"
    explanations: list = field(default_factory=list)

    def as_dict(self):
        return {
            "red_flags": self.red_flags,
            "number_of_red_flags": len(self.red_flags),
            "weighted_score": self.weighted_score,
            "risk_percentage": round(self.risk_percentage, 1),
            "risk_level": self.risk_level,
            "ai_explanation": "; ".join(self.explanations),
        }


def _risk_level_from_percentage(pct: float) -> str:
    if pct >= 70:
        return "Critical"
    if pct >= 45:
        return "High"
    if pct >= 20:
        return "Medium"
    return "Low"


def assess_payment_risk(text: str, indicators: ExtractedIndicators) -> RiskAssessment:
    """Detect applicable payment red flags and compute a weighted risk score.

    Only flags that are *applicable* to this complaint (e.g. there has to be
    a payment mention at all) count toward the denominator, per spec section
    (h): "based on the number and significance of payment-related red flags
    detected" -- a complaint with no payment indicators at all should not be
    penalized to 0% by flags that simply don't apply.
    """
    text_lower = text.lower()
    assessment = RiskAssessment()

    has_payment_mention = bool(
        indicators.upi_ids or indicators.bank_accounts
        or indicators.payment_modes_mentioned
        or any(k in text_lower for k in _CRYPTO_KEYWORDS)
        or any(k in text_lower for k in _GIFT_CARD_KEYWORDS)
    )
    # A remote-access-app request is a fraud-adjacent signal in its own
    # right (device/account takeover) even with no payment mention at all
    # -- it must not be gated behind has_payment_mention, or the flag never
    # fires on the exact "anydesk, no payment yet" pattern it exists for.
    has_remote_access_mention = bool(indicators.remote_access_apps_mentioned)

    if not has_payment_mention and not has_remote_access_mention:
        assessment.explanations.append("No payment mechanism mentioned in complaint")
        return assessment

    applicable_weight_total = 0

    def flag(key: str, applicable: bool, triggered: bool, reason: str):
        nonlocal applicable_weight_total
        if not applicable:
            return
        applicable_weight_total += RED_FLAG_WEIGHTS[key]
        if triggered:
            assessment.red_flags.append(key)
            assessment.weighted_score += RED_FLAG_WEIGHTS[key]
            assessment.explanations.append(reason)

    flag(
        "crypto_only_payment",
        applicable=True,
        triggered=any(k in text_lower for k in _CRYPTO_KEYWORDS)
        and not indicators.upi_ids and not indicators.bank_accounts,
        reason="Cryptocurrency-only payment requested, difficult to trace",
    )
    flag(
        "gift_card_request",
        applicable=True,
        triggered=any(k in text_lower for k in _GIFT_CARD_KEYWORDS),
        reason="Payment requested via gift cards/vouchers",
    )
    flag(
        "personal_account_for_business_claim",
        applicable=bool(indicators.upi_ids or indicators.bank_accounts),
        triggered=bool(indicators.upi_ids or indicators.bank_accounts)
        and any(k in text_lower for k in _BUSINESS_CLAIM_KEYWORDS),
        reason="Personal UPI/account used despite a claimed business/official identity",
    )
    flag(
        "anonymous_fund_transfer",
        # BUG FIX (found during a dedicated bug-hunt pass, not by a user
        # report): this flag can only ever fire when a bank account is
        # present (see `triggered` below), but `applicable` previously read
        # `bool(upi_ids or bank_accounts)` -- so a complaint with a UPI id
        # but *no* bank account still counted this flag's full weight
        # toward the denominator, even though it could never trigger for
        # that complaint. That silently diluted risk_percentage downward
        # for every UPI-only complaint. `applicable` must match the actual
        # triggerable condition, not a looser superset of it.
        applicable=bool(indicators.bank_accounts),
        triggered=bool(indicators.bank_accounts) and not indicators.domains,
        reason="Fund transfer requested with no verifiable linked domain/entity",
    )
    flag(
        "multiple_unrelated_payment_ids",
        applicable=True,
        triggered=len(indicators.upi_ids) > 1,
        reason="Multiple unrelated UPI IDs mentioned in one complaint",
    )
    flag(
        "payment_domain_mismatch",
        # BUG FIX (same class as anonymous_fund_transfer above, found in the
        # same bug-hunt pass): `triggered` requires a domain AND a upi_id,
        # but `applicable` previously accepted domain + (upi_id OR bank_
        # account) -- so a complaint with a domain and a bank account but
        # no UPI id counted this flag's weight as applicable even though it
        # could never trigger, again silently diluting risk_percentage.
        applicable=bool(indicators.domains) and bool(indicators.upi_ids),
        triggered=bool(indicators.domains) and bool(indicators.upi_ids)
        and not any(d.split(".")[0] in upi for d in indicators.domains for upi in indicators.upi_ids),
        reason="Payment identifier does not correspond to the claimed website/domain",
    )
    flag(
        "urgent_payment_demand",
        applicable=True,
        triggered=any(k in text_lower for k in _URGENCY_KEYWORDS),
        reason="Urgent/time-pressured payment demand detected",
    )
    flag(
        "remote_access_app_requested",
        applicable=True,
        triggered=bool(indicators.remote_access_apps_mentioned),
        reason="Remote-access app (e.g. AnyDesk/TeamViewer) requested -- "
        "common vector for direct account/device takeover",
    )

    if applicable_weight_total > 0:
        assessment.risk_percentage = (
            assessment.weighted_score / applicable_weight_total
        ) * 100
    assessment.risk_level = _risk_level_from_percentage(assessment.risk_percentage)

    if not assessment.explanations:
        assessment.explanations.append("Payment mentioned but no red flags triggered")

    return assessment
