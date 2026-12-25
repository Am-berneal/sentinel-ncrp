import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from jurisdiction import (
    flag_jurisdiction,
    RECOMMENDED_ACTION_NONE,
    RECOMMENDED_ACTION_NOTIFY,
    RECOMMENDED_ACTION_INITIATE,
)


def test_no_ifsc_means_no_crossing_detected():
    indicators = extract_indicators("No bank details mentioned here at all")
    flag = flag_jurisdiction("Tamil Nadu", indicators)
    assert flag.crosses_state_line is False
    assert flag.recommended_action == RECOMMENDED_ACTION_NONE


def test_out_of_state_ifsc_flags_crossing():
    indicators = extract_indicators("Transfer to account 123456789012 IFSC SBIN0001234 urgently")
    flag = flag_jurisdiction("Tamil Nadu", indicators)
    assert flag.crosses_state_line is True
    assert "Karnataka" in flag.fund_trail_states
    assert flag.recommended_action != RECOMMENDED_ACTION_NONE


def test_same_state_ifsc_does_not_flag_crossing():
    indicators = extract_indicators("Transfer to account 123456789012 IFSC HDFC0001842 urgently")
    flag = flag_jurisdiction("Tamil Nadu", indicators)
    assert flag.crosses_state_line is False


def test_single_other_state_recommends_notify_not_initiate():
    # Regression test for a bug found during a dedicated bug-hunt pass: two
    # IFSC codes are mentioned, but one resolves to the complainant's own
    # home state (Tamil Nadu) and only the other is genuinely out-of-state
    # (Karnataka). Only ONE other state is actually involved, so the
    # recommendation should be the lighter "notify", not "initiate" -- the
    # previous code counted len(states_seen) including the home state
    # itself, which wrongly escalated this exact case to INITIATE.
    indicators = extract_indicators(
        "First payment to account 111122223333 IFSC HDFC0001842, "
        "second payment to account 444455556666 IFSC SBIN0001234"
    )
    flag = flag_jurisdiction("Tamil Nadu", indicators)
    assert flag.crosses_state_line is True
    assert flag.recommended_action == RECOMMENDED_ACTION_NOTIFY


def test_two_other_states_recommends_initiate():
    indicators = extract_indicators(
        "First payment IFSC SBIN0001234, second payment IFSC ICIC0005678"
    )
    flag = flag_jurisdiction("Tamil Nadu", indicators)
    assert flag.crosses_state_line is True
    assert flag.recommended_action == RECOMMENDED_ACTION_INITIATE


def test_as_dict_shape():
    indicators = extract_indicators("IFSC SBIN0001234 and ICIC0005678 both mentioned")
    flag = flag_jurisdiction("Tamil Nadu", indicators)
    d = flag.as_dict()
    assert set(d.keys()) == {
        "complainant_state", "fund_trail_states", "crosses_state_line",
        "recommended_action", "reasoning",
    }
