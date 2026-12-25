"""
Regression tests for a real denial-of-service vulnerability found by
stress-testing (not by inspection): _BARE_DOMAIN_RE, _EMAIL_RE, and _UPI_RE
all exhibited quadratic (O(n^2)) backtracking on adversarial input -- a
40,000-char payload of "a." with no valid TLD took ~40 seconds before the
fix; the 500,000-char version did not finish in two minutes. This matters
specifically because this module processes untrusted, user-submitted
complaint text (NCRP complaints are filed by the public) -- a single
oversized or malformed field could hang the whole ingestion pipeline.

Fixed via MAX_COMPLAINT_TEXT_LENGTH (global truncation, based on the real
dataset's own observed max field length of ~1.52k chars) plus per-token
length bounding before each vulnerable regex runs. These tests assert a
wall-clock budget, not just "doesn't crash" -- a regression here would
silently reintroduce an availability bug, not a feature bug, so a normal
correctness assertion wouldn't catch it.
"""

import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators

# Generous budget: observed fixed-case runtime is sub-millisecond; 500ms
# leaves wide margin for a slower CI machine while still catching a
# regression back to quadratic-or-worse behavior (which would push any of
# these payloads into multi-second-to-multi-minute territory, not a
# borderline miss of the budget).
_TIME_BUDGET_SECONDS = 0.5

_ADVERSARIAL_PAYLOADS = {
    "repeated_dots_no_tld": "a." * 20000,
    "huge_single_token_no_whitespace": "a." * 25000,
    "huge_line_no_matches_at_all": "x" * 500000,
    "email_class_adversarial": "a" * 8000,
    "upi_class_adversarial": "a." * 4000,
    "repeated_hyphens_domain_like": ("a-" * 2000) + ".com",
}


def test_each_adversarial_payload_completes_within_budget():
    for name, payload in _ADVERSARIAL_PAYLOADS.items():
        start = time.monotonic()
        extract_indicators(payload)
        elapsed = time.monotonic() - start
        assert elapsed < _TIME_BUDGET_SECONDS, (
            f"{name} took {elapsed:.2f}s (budget {_TIME_BUDGET_SECONDS}s) -- "
            "possible reintroduction of quadratic regex backtracking"
        )


def test_global_truncation_applies_before_processing():
    from extractor import MAX_COMPLAINT_TEXT_LENGTH
    # A legitimate-looking domain placed just past the truncation point
    # must NOT be found -- proves truncation runs before extraction, not
    # just that long input happens to be fast.
    padding = "x " * (MAX_COMPLAINT_TEXT_LENGTH // 2 + 10)
    text = padding + " definitely-should-be-truncated-away.com"
    result = extract_indicators(text)
    assert "definitely-should-be-truncated-away.com" not in result.domains


def test_normal_short_complaint_still_works_correctly():
    # The DoS fix must not have broken ordinary extraction on realistic,
    # short complaint text -- re-run one real case end to end.
    text = "pay via UPI id scammer123@okaxis to visit hxxps://scam-site.com"
    result = extract_indicators(text)
    assert "scammer123@okaxis" in result.upi_ids
    assert "https://scam-site.com" in result.urls
