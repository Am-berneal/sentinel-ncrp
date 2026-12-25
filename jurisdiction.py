"""
Jurisdiction & multi-state fund-trail flagging (new, research-grounded
feature -- see DECISIONS.md "Jurisdiction page reframing").

NCRP already auto-assigns investigating jurisdiction from the
complainant's address, so this module deliberately does NOT reassign
jurisdiction -- that would be redundant with something NCRP already does.
The documented, real gap is different: once a mule-account fund trail
crosses a state line, inter-state coordination between cyber cells is
slow and ad hoc. A 2024 Rajya Sabha reply cited "multi-jurisdictional
issues" as a cause of failed victim fund relief, and field reporting puts
the added cost of a multi-state investigation at roughly INR 75,000-
80,000 per officer. This module flags, as early as possible, when a
complaint's fund trail is heading out of the complainant's state so an
officer can start that coordination before the trail goes cold.

Known limitation (see UNTESTED_CONDITIONS.md): resolving an IFSC code to
the bank branch's actual state requires the RBI's full IFSC master, which
is not bundled in this offline prototype. The lookup below is a small,
explicitly-labeled demo table covering only the bank codes present in
this project's fixture data -- it is NOT a general IFSC-to-state
resolver and must not be treated as authoritative outside the demo.
"""

from dataclasses import dataclass, field

# DEMO-ONLY: first 4 characters of an IFSC code (the bank code) mapped to
# a single representative state for that bank's presence in this fixture
# set. A real deployment needs the RBI IFSC master (bank code + branch
# code -> actual branch state), not a per-bank guess.
_DEMO_BANK_CODE_STATE = {
    "HDFC": "Tamil Nadu",   # fixture default: Chennai branch
    "SBIN": "Karnataka",    # fixture default: Bengaluru mule layer
    "ICIC": "Jharkhand",    # fixture default: Ranchi mule layer
    "YESB": "Telangana",    # fixture default: Hyderabad mule layer
    "AXIS": "Maharashtra",
}

RECOMMENDED_ACTION_NONE = "none"
RECOMMENDED_ACTION_NOTIFY = "notify_nodal_officer_other_state"
RECOMMENDED_ACTION_INITIATE = "initiate_interstate_coordination"


@dataclass
class JurisdictionFlag:
    complainant_state: str
    fund_trail_states: list = field(default_factory=list)
    crosses_state_line: bool = False
    recommended_action: str = RECOMMENDED_ACTION_NONE
    reasoning: str = ""

    def as_dict(self):
        return {
            "complainant_state": self.complainant_state,
            "fund_trail_states": self.fund_trail_states,
            "crosses_state_line": self.crosses_state_line,
            "recommended_action": self.recommended_action,
            "reasoning": self.reasoning,
        }


def _state_from_ifsc(ifsc: str):
    if not ifsc or len(ifsc) < 4:
        return None
    return _DEMO_BANK_CODE_STATE.get(ifsc[:4].upper())


def flag_jurisdiction(complainant_state: str, indicators) -> JurisdictionFlag:
    """complainant_state: the state NCRP already assigned from the
    complainant's address (passed in, not derived here -- this module is
    explicitly scoped to fund-trail crossing, not jurisdiction assignment).
    """
    states_seen = []
    for ifsc in getattr(indicators, "ifsc_codes", []):
        state = _state_from_ifsc(ifsc)
        if state and state not in states_seen:
            states_seen.append(state)

    if not states_seen:
        return JurisdictionFlag(
            complainant_state=complainant_state,
            fund_trail_states=[complainant_state] if complainant_state else [],
            crosses_state_line=False,
            recommended_action=RECOMMENDED_ACTION_NONE,
            reasoning="No bank IFSC code extracted from this complaint; fund trail cannot yet be traced to another state.",
        )

    trail = ([complainant_state] if complainant_state else []) + [s for s in states_seen if s != complainant_state]
    crosses = any(s != complainant_state for s in states_seen)

    if not crosses:
        return JurisdictionFlag(
            complainant_state=complainant_state,
            fund_trail_states=trail,
            crosses_state_line=False,
            recommended_action=RECOMMENDED_ACTION_NONE,
            reasoning="Beneficiary bank branch resolves to the complainant's own state; no inter-state coordination needed yet.",
        )

    # BUG FIX (found during a dedicated bug-hunt pass): this previously
    # compared len(states_seen) > 1, but states_seen can include the
    # complainant's own home state (when one IFSC code happens to resolve
    # there too) alongside one genuinely out-of-state code -- e.g.
    # states_seen == ["Tamil Nadu", "Karnataka"] has length 2 but only ONE
    # state actually needs inter-state coordination. That wrongly escalated
    # a single-state crossing to "initiate_interstate_coordination" instead
    # of the lighter "notify_nodal_officer_other_state". The action should
    # scale with how many *other* states the fund trail actually touches.
    other_states = [s for s in states_seen if s != complainant_state]
    action = (
        RECOMMENDED_ACTION_INITIATE
        if len(other_states) > 1
        else RECOMMENDED_ACTION_NOTIFY
    )
    reasoning = (
        f"Fund trail resolves to {', '.join(s for s in states_seen if s != complainant_state)} "
        f"while the complainant is in {complainant_state} -- recommend contacting that state's cyber cell "
        "nodal officer before the mule-account layer moves again."
    )
    return JurisdictionFlag(
        complainant_state=complainant_state,
        fund_trail_states=trail,
        crosses_state_line=True,
        recommended_action=action,
        reasoning=reasoning,
    )
