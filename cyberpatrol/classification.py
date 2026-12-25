"""
Fraud-type classification (spec section k) with mandatory human
verification (spec section l: "AI-generated classification shall be
treated as a recommendation only").

Two paths, same output shape:
  - A pluggable LLM call (the real path -- a cloud LLM API, per this
    project's stated compute plan) injected as `llm_call`.
  - A rule-based fallback that runs with zero network dependency, used
    automatically if no llm_call is given, or if the given one raises.
    This is the predetermined fallback for "LLM API unreachable at the
    venue" decided on earlier in the build plan -- implemented here as
    actual code, not just a line in a risk table.

Rule-based confidence is deliberately capped well below what a real
classifier would claim, because keyword matching is not a validated
classifier -- overstating its confidence would be exactly the kind of
asserted-but-unverified claim this project has been trying to avoid
elsewhere.
"""

from dataclasses import dataclass, field

from extractor import ExtractedIndicators
from risk_scoring import RiskAssessment

# Taxonomy copied verbatim from spec section (k). Order matters only for
# readability; matching below is independent of order.
FRAUD_TYPES = [
    "Phishing", "Fake website", "Impersonation", "Fake government",
    "Fake banking/financial", "Fake investment/trading", "Fake loan",
    "Fake job/recruitment", "Fake e-commerce", "Fake customer-care",
    "Fake service-provider", "Fake social-media/login page",
    "Malware/malicious download", "Scam/fraud landing page",
    "Gambling/betting", "Illegal content", "Fraudulent payment",
    "Crypto/virtual-asset scam", "Other cyber-fraud",
    "Suspicious-category undetermined", "Benign/legitimate",
]

# Rule-based matching is deliberately conservative: it never outputs
# "Benign/legitimate" from keyword presence alone, and caps its own
# reported confidence -- see _RULE_BASED_CONFIDENCE_CAP.
_RULE_BASED_CONFIDENCE_CAP = 0.65

_CATEGORY_KEYWORD_RULES = [
    # (fraud_type, keywords, explanation)
    # NOTE: generic KYC-document mentions ("aadhaar", "pan card") were
    # removed from this rule after test_fake_loan_classified caught a real
    # misclassification -- a loan-fraud complaint that mentioned Aadhaar for
    # identity verification was being filed as "Fake government" purely
    # because of that keyword, even though Aadhaar/PAN mentions are common
    # across loan, job, and government-impersonation scams alike and are
    # not themselves government-specific. Only actual government-body/
    # portal references are discriminative enough to use here.
    ("Fake government", ("income tax department", "income tax refund",
                          "customs", "cbi", "passport office",
                          "government portal", "govt portal"),
     "Government-agency impersonation language detected"),
    # NOTE: "bank account", "ifsc", "debit card", "credit card" were removed
    # from here after the same class of bug as the Fake-government fix
    # above resurfaced: these are generic payment-*mechanism* details that
    # show up across loan scams, job scams, and e-commerce scams alike --
    # they describe how money moved, not that the scam impersonates a bank.
    # Only an actual bank-identity/portal-impersonation signal (a netbanking
    # login page, an OTP request framed as coming from the bank, a named
    # bank app like YONO) is specific enough for this category.
    ("Fake banking/financial", ("netbanking", "net banking", "yono",
                                 "account has been suspended", "update your pan"),
     "Bank-identity/portal impersonation language detected"),
    ("Fake loan", ("loan", "processing fee", "loan approval"),
     "Loan-related fee-collection language detected"),
    ("Fake job/recruitment", ("job", "task", "part time", "recruitment",
                              "liking videos", "work from home"),
     "Job/task-offer language detected"),
    ("Crypto/virtual-asset scam", ("bitcoin", "crypto", "usdt", "wallet address"),
     "Cryptocurrency investment language detected"),
    ("Fake investment/trading", ("invest", "returns", "trading", "guaranteed"),
     "Investment/guaranteed-returns language detected"),
    ("Gambling/betting", ("betting", "gambling", "casino"),
     "Gambling/betting language detected"),
    ("Fake e-commerce", ("order", "delivery", "product", "refund"),
     "E-commerce transaction language detected"),
]


@dataclass
class ClassificationResult:
    fraud_type: str
    confidence: float
    ai_explanation: str
    method: str  # "llm" or "rule_based_fallback"
    human_verification: str = "PENDING"  # never anything else from this module

    def as_dict(self):
        return {
            "fraud_type": self.fraud_type,
            "ai_confidence": round(self.confidence, 2),
            "ai_explanation": self.ai_explanation,
            "classification_method": self.method,
            "human_verification": self.human_verification,
        }


def _rule_based_classify(text: str, indicators: ExtractedIndicators,
                          risk: RiskAssessment) -> ClassificationResult:
    text_lower = text.lower()
    matched = []

    for fraud_type, keywords, explanation in _CATEGORY_KEYWORD_RULES:
        if any(kw in text_lower for kw in keywords):
            matched.append((fraud_type, explanation))

    if indicators.remote_access_apps_mentioned:
        matched.append((
            "Other cyber-fraud",
            "Remote-access app requested -- likely tech-support/device-takeover scam",
        ))

    if any(d for d in indicators.domains):
        matched.append((
            "Fake website",
            "Suspect domain present, not yet classified by content review",
        ))

    if not matched and not risk.red_flags and not indicators.domains \
            and not indicators.upi_ids and not indicators.bank_accounts:
        # Explicitly NOT "Benign/legitimate" -- absence of signal from a
        # keyword matcher is not evidence of legitimacy, only absence of
        # evidence. See spec section (l): human verification is mandatory
        # regardless, but this module should not even *suggest* benign.
        return ClassificationResult(
            fraud_type="Suspicious-category undetermined",
            confidence=0.2,
            ai_explanation="No matching fraud-category keywords or indicators found; "
                            "absence of signal is not evidence of legitimacy",
            method="rule_based_fallback",
        )

    if not matched:
        return ClassificationResult(
            fraud_type="Suspicious-category undetermined",
            confidence=0.3,
            ai_explanation="Fraud/payment indicators present but no specific "
                            "category keyword matched",
            method="rule_based_fallback",
        )

    # Most-specific-first heuristic: prefer the first non-generic match.
    specific = [m for m in matched if m[0] not in ("Fake website", "Other cyber-fraud")]
    chosen = specific[0] if specific else matched[0]
    confidence = min(
        _RULE_BASED_CONFIDENCE_CAP,
        0.35 + 0.1 * len(matched),  # more corroborating cues -> more confidence, still capped
    )
    explanations = "; ".join(dict.fromkeys(e for _, e in matched))

    return ClassificationResult(
        fraud_type=chosen[0],
        confidence=confidence,
        ai_explanation=explanations,
        method="rule_based_fallback",
    )


def classify_fraud_type(text: str, indicators: ExtractedIndicators,
                         risk: RiskAssessment, llm_call=None) -> ClassificationResult:
    """Classify fraud type. Tries `llm_call` first if given; falls back to
    the rule-based classifier on any failure or if no llm_call is given.

    `llm_call` is injected rather than hard-coded to a specific provider so
    this stays testable offline and swappable without touching this
    function -- callers pass a callable `(text, indicators_dict) -> dict`
    with keys fraud_type/confidence/explanation.
    """
    if llm_call is not None:
        try:
            result = llm_call(text, indicators.as_dict())
            fraud_type = result["fraud_type"]
            if fraud_type not in FRAUD_TYPES:
                raise ValueError(f"LLM returned unknown fraud_type: {fraud_type!r}")
            return ClassificationResult(
                fraud_type=fraud_type,
                confidence=float(result["confidence"]),
                ai_explanation=result["explanation"],
                method="llm",
            )
        except Exception as exc:
            # Predetermined fallback, decided before the build started: an
            # LLM failure (network, rate limit, malformed response, venue
            # wifi down) must never crash the pipeline or silently drop the
            # record -- it degrades to the rule-based path and says so.
            fallback = _rule_based_classify(text, indicators, risk)
            fallback.ai_explanation = (
                f"[LLM call failed: {exc}; used rule-based fallback] "
                + fallback.ai_explanation
            )
            return fallback

    return _rule_based_classify(text, indicators, risk)
