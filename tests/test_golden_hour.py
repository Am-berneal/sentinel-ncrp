import os
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from golden_hour import assess_golden_hour


def _iso(minutes_ago):
    return (datetime.now(timezone.utc) - timedelta(minutes=minutes_ago)).isoformat()


def test_just_filed_is_critical_window():
    status = assess_golden_hour(_iso(2))
    assert status.band == "critical_window"
    assert status.minutes_remaining_in_golden_hour > 0


def test_forty_minutes_is_golden_hour():
    status = assess_golden_hour(_iso(40))
    assert status.band == "golden_hour"


def test_two_hours_is_extended_window():
    status = assess_golden_hour(_iso(120))
    assert status.band == "extended_window"


def test_five_hours_is_degraded_window():
    status = assess_golden_hour(_iso(300))
    assert status.band == "degraded_window"
    # Raw field can go negative (elapsed - 60); as_dict() is the public,
    # clamped contract the API actually serves.
    assert status.as_dict()["minutes_remaining_in_golden_hour"] == 0


def test_as_dict_shape():
    d = assess_golden_hour(_iso(10)).as_dict()
    assert set(d.keys()) == {
        "elapsed_minutes", "band", "likelihood_note", "minutes_remaining_in_golden_hour",
    }
