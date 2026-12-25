import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators
from fraud_ring import correlate_fraud_rings


def _complaint(cid, text):
    return {"id": cid, "indicators": extract_indicators(text)}


def test_shared_upi_links_two_complaints():
    complaints = [
        _complaint("A", "Paid via UPI scammer@okaxis for fake investment"),
        _complaint("B", "Also paid scammer@okaxis for a task scam"),
        _complaint("C", "Unrelated complaint with no shared indicators at all"),
    ]
    rings = correlate_fraud_rings(complaints)
    assert "A" in rings and "B" in rings
    assert "C" not in rings
    assert rings["A"][0].complaint_id == "B"
    assert rings["A"][0].shared_indicator_type == "upi_id"


def test_transitive_chain_groups_three_complaints():
    complaints = [
        _complaint("A", "UPI scammer@okaxis used here"),
        _complaint("B", "Same scammer@okaxis, also phone +919876543210"),
        _complaint("C", "Different UPI but same phone +919876543210"),
    ]
    rings = correlate_fraud_rings(complaints)
    assert set(rings.keys()) == {"A", "B", "C"}


def test_no_shared_indicators_returns_empty():
    complaints = [
        _complaint("A", "No identifiers in this text whatsoever"),
        _complaint("B", "Also nothing identifiable here"),
    ]
    rings = correlate_fraud_rings(complaints)
    assert rings == {}
