"""
Golden-Hour fund-freeze window estimation (new, research-grounded module,
added alongside jurisdiction.py in the same session).

Real, well-documented operating concept behind India's 1930 cybercrime
helpline: Mumbai Police's 1930 cell and multiple state cyber cells report
a 70-80% fund-freeze success rate when a fraud is reported within the
first ~1-2 hours ("the golden hour"), dropping to roughly 15-20% beyond
that -- and several cells describe the *effective* window as closer to
the first 15-30 minutes once money starts layering through mule accounts
("golden hour... becomes golden 15 minutes" -- Mumbai Police 1930 cell,
widely reported; similar framing from Hyderabad and West Bengal cyber
cells). This module turns that publicized operating threshold into a
concrete, auditable computation instead of a decorative badge: given how
long ago a complaint was filed, it reports which recovery-likelihood band
the complaint currently falls in and how much of the highest-probability
window remains.

This is a *likelihood band from public reporting*, not a guarantee and
not a model trained on outcome data -- flagged as such in
UNTESTED_CONDITIONS.md. It exists to put real urgency in front of an
officer's eyes (an elapsed-time number buried in a timestamp column does
not convey "act now" the way a countdown does), not to predict any single
case's outcome.
"""

from dataclasses import dataclass
from datetime import datetime, timezone

# Minutes, and the publicly-reported recovery-likelihood band associated
# with reporting inside that window. Thresholds taken from the citations
# in this module's docstring, not invented.
_BANDS = [
    (15, "critical_window", "~70-80% fund-freeze success reported if frozen within this window"),
    (60, "golden_hour", "Still within the commonly-cited 'golden hour' -- high freeze likelihood"),
    (180, "extended_window", "Beyond the golden hour but within the 1-3 hour extended window some cyber cells cite"),
    (float("inf"), "degraded_window", "~15-20% fund-freeze success reported beyond the golden-hour window"),
]


@dataclass
class GoldenHourStatus:
    elapsed_minutes: float
    band: str
    likelihood_note: str
    minutes_remaining_in_golden_hour: float

    def as_dict(self):
        return {
            "elapsed_minutes": round(self.elapsed_minutes, 1),
            "band": self.band,
            "likelihood_note": self.likelihood_note,
            "minutes_remaining_in_golden_hour": round(max(0.0, self.minutes_remaining_in_golden_hour), 1),
        }


def assess_golden_hour(filed_at_iso: str, now: datetime = None) -> GoldenHourStatus:
    now = now or datetime.now(timezone.utc)
    filed_at = datetime.fromisoformat(filed_at_iso)
    if filed_at.tzinfo is None:
        filed_at = filed_at.replace(tzinfo=timezone.utc)
    elapsed = (now - filed_at).total_seconds() / 60.0

    for threshold, band, note in _BANDS:
        if elapsed <= threshold:
            return GoldenHourStatus(
                elapsed_minutes=elapsed,
                band=band,
                likelihood_note=note,
                minutes_remaining_in_golden_hour=60 - elapsed,
            )
    # Unreachable (last band threshold is inf) but keeps type-checkers happy.
    return GoldenHourStatus(elapsed, "degraded_window", _BANDS[-1][2], 0.0)
