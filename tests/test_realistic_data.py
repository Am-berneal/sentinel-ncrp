"""
Stress test against fixtures/real_dataset_sample.csv -- 10 rows taken
verbatim from a real, Apache-2.0-licensed NCRP-style complaint dataset
(see fixtures/README.md), not written by this project.

Unlike test_extractor.py and test_risk_scoring.py, this file is not meant
to all pass cleanly forever. Its job is to keep an honest, numeric record
of how much of the real complaint distribution the current regex-only
layer actually covers, so that number can't quietly drift into an
unsubstantiated "it works" claim. Where coverage is still zero, the test
says so explicitly rather than being weakened to pass.
"""

import csv
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from risk_scoring import assess_payment_risk

FIXTURE_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "fixtures",
    "real_dataset_sample.csv",
)


def _load_rows():
    with open(FIXTURE_PATH, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def test_fixture_file_has_expected_shape():
    rows = _load_rows()
    assert len(rows) == 10
    assert all(r["crimeaditionalinfo"] for r in rows)


def test_at_least_some_real_rows_now_trigger_a_signal():
    """
    Before the payment_modes_mentioned/remote_access_app weak-signal layer
    was added, this was 0/10 -- every single real row produced zero
    indicators and zero red flags, despite several describing actual UPI
    fraud and a remote-access-app takeover. That was the finding that
    prompted the fix. This test locks in that the fix produced a real,
    measurable improvement, not just a plausible-sounding one.
    """
    rows = _load_rows()
    rows_with_any_signal = 0
    for row in rows:
        text = row["crimeaditionalinfo"]
        indicators = extract_indicators(text)
        risk = assess_payment_risk(text, indicators)
        has_signal = bool(
            indicators.domains or indicators.upi_ids or indicators.bank_accounts
            or indicators.payment_modes_mentioned
            or indicators.remote_access_apps_mentioned
            or risk.red_flags
        )
        if has_signal:
            rows_with_any_signal += 1

    # Honest bar: better than zero, not a claim of "solved". Rows 3, 7, and
    # 10 (UPI/payment-mode-in-prose and the AnyDesk row) are the ones the
    # new keyword layer was built for.
    assert rows_with_any_signal >= 3, (
        f"Only {rows_with_any_signal}/10 real rows produced any signal -- "
        "regression in the weak-signal keyword layer."
    )


def test_known_gap_informal_platform_mentions_without_structured_identifiers():
    """
    Documents a gap this project is NOT claiming to have fixed: rows that
    mention a platform (facebook, instagram, whatsapp) and describe fraud
    entirely in free-form prose with no URL, handle, or payment identifier
    of any kind (e.g. row 6: "khushi gupta account on facebook ... demand
    money to me" -- a name, not a parseable handle). A regex layer cannot
    reasonably extract an actionable indicator from this; it needs the NLP/
    LLM classification layer that was already scoped separately. This test
    exists so that layer's absence stays a visible, written limitation
    instead of silently passing as "looks fine."
    """
    rows = _load_rows()
    row6 = rows[5]  # facebook impersonation row, no structured identifier at all
    indicators = extract_indicators(row6["crimeaditionalinfo"])
    assert indicators.domains == []
    assert indicators.upi_ids == []
    assert indicators.facebook_pages == []  # no fb.com/xxx URL present, only a name
    # This is the expected (gap) behavior today, not a bug to silently fix here.


def test_known_gap_domain_with_stripped_punctuation():
    """
    Row 9 contains "Vimeocom" instead of "Vimeo.com" -- the period appears
    to be missing in this dataset's text. If that turns out to be systematic
    (unconfirmed from 10 rows -- would need checking against a larger sample
    before trusting this as a general fact about the data source), the
    current dot-dependent domain regex would be structurally blind to
    domains in that form. Documented as an open question, not assumed.
    """
    rows = _load_rows()
    row9 = rows[8]
    indicators = extract_indicators(row9["crimeaditionalinfo"])
    assert indicators.domains == []  # current, known behavior -- not asserting this is correct
