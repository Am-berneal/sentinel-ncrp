"""
Tests for the AI-indicator-feedback false-positive-rate computation added
to api/main.py (`_compute_ai_feedback_stats`). This is the real-world-
precedent feature: pairing every AI-suggested indicator with a mandatory
officer confirm/reject disposition, then surfacing the rejection rate as a
measurable "is the AI's output actually trustworthy" metric, the same
pattern bank fraud-operations teams use to track and drive down false
positives over time -- not an illustrative demo number.

Tested against a fixed, hand-built list of audit-log-shaped dicts (via the
`entries` parameter) rather than the real file-backed audit log, so this
suite never touches data/audit_log.json and stays fast and isolated.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from api.main import _compute_ai_feedback_stats


def test_no_entries_reports_rate_as_none_not_zero():
    """"No data yet" must not be indistinguishable from "zero false
    positives so far" -- a None rate makes the frontend render "Not enough
    data yet" instead of a misleadingly reassuring "0.0%"."""
    stats = _compute_ai_feedback_stats(entries=[])
    assert stats["indicator_confirmations"] == 0
    assert stats["indicator_rejections_false_positive"] == 0
    assert stats["false_positive_rate_pct"] is None


def test_mixed_confirmations_and_rejections_computes_real_percentage():
    entries = [
        {"action": "AI Indicator Confirmed"},
        {"action": "AI Indicator Confirmed"},
        {"action": "AI Indicator Confirmed"},
        {"action": "AI Indicator Rejected (False Positive)"},
        {"action": "Some Other Unrelated Audit Action"},  # must be ignored, not miscounted
    ]
    stats = _compute_ai_feedback_stats(entries=entries)
    assert stats["indicator_confirmations"] == 3
    assert stats["indicator_rejections_false_positive"] == 1
    # 1 rejection out of 4 total dispositions = 25.0%, unrelated entries excluded from the denominator
    assert stats["false_positive_rate_pct"] == 25.0


def test_all_rejections_is_a_real_100_percent_not_a_bug():
    entries = [{"action": "AI Indicator Rejected (False Positive)"}] * 5
    stats = _compute_ai_feedback_stats(entries=entries)
    assert stats["false_positive_rate_pct"] == 100.0
