"""
Blacklist correlation against a local seeded intelligence table
(spec sections c/f). Deliberately offline/local-only -- no live calls to
any external threat-intel API, per the scope decision to avoid rate-limited
dependencies during the hackathon build (see fallback-table discussion).
"""

import csv
import difflib
from dataclasses import dataclass


STATUS_NEW = "New"
STATUS_PREVIOUSLY_REPORTED = "Previously Reported"
STATUS_BLACKLISTED = "Blacklisted"
STATUS_WHITELISTED = "Whitelisted / Benign"
STATUS_LOOKALIKE = "Suspected (look-alike of known-bad entry)"
# A typosquat of a *trusted* domain (sbi.co.in, paypal.com) is the classic
# phishing/impersonation pattern and a materially stronger signal than a
# near-miss to an already-blacklisted domain -- it gets its own status so
# it isn't buried under the same label.
STATUS_LOOKALIKE_OF_TRUSTED = "Suspected (impersonates trusted/whitelisted domain)"

# Below this similarity ratio, two domains are not considered a look-alike
# match -- tunable by the Cyber Crime Wing per spec's configurability
# requirement, not hard-coded logic buried in a function body.
LOOKALIKE_SIMILARITY_THRESHOLD = 0.82


@dataclass
class BlacklistEntry:
    domain: str
    status: str
    source: str
    reason: str


def load_blacklist(path: str) -> dict:
    """Load the seeded local intelligence table into a lookup dict."""
    table = {}
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            table[row["domain"].lower()] = BlacklistEntry(
                domain=row["domain"].lower(),
                status=row["status"],
                source=row["source"],
                reason=row["reason"],
            )
    return table


def _closest_match(domain: str, known_domains: list):
    matches = difflib.get_close_matches(
        domain, known_domains, n=1, cutoff=LOOKALIKE_SIMILARITY_THRESHOLD
    )
    return matches[0] if matches else None


def check_domain(domain: str, blacklist: dict) -> dict:
    """Return the correlation status for one domain against the local table.

    Exact match wins first. Failing that, two separate fuzzy checks run,
    in order of severity:

    1. Look-alike of a *whitelisted/trusted* domain (e.g. "sbi-co.in" vs
       "sbi.co.in") -- this is the classic brand-impersonation phishing
       pattern and the single most important case the spec's "Similar/
       look-alike domains" and "Typographical variations" requirements
       (section c) are meant to catch. An earlier version of this function
       excluded whitelisted domains from the fuzzy check entirely, on the
       reasoning that "a near-miss to a benign domain is not itself a
       signal" -- that reasoning was backwards: a near-miss to a *trusted*
       domain is exactly the signal a brand-impersonation detector exists
       to catch, and excluding it was a real gap, not a design choice.
    2. Look-alike of an already blacklisted/reported domain -- a weaker
       signal (why typosquat a domain that's already known-bad?), but
       still relevant if scammers are rotating infrastructure.
    """
    domain = domain.lower()

    exact = blacklist.get(domain)
    if exact:
        if exact.status == "whitelisted":
            return {
                "domain": domain,
                "status": STATUS_WHITELISTED,
                "source": exact.source,
                "reason": exact.reason,
            }
        if exact.status == "blacklisted":
            return {
                "domain": domain,
                "status": STATUS_BLACKLISTED,
                "source": exact.source,
                "reason": exact.reason,
            }
        if exact.status == "reported":
            return {
                "domain": domain,
                "status": STATUS_PREVIOUSLY_REPORTED,
                "source": exact.source,
                "reason": exact.reason,
            }

    trusted_domains = [d for d, e in blacklist.items() if e.status == "whitelisted"]
    trusted_lookalike = _closest_match(domain, trusted_domains)
    if trusted_lookalike and trusted_lookalike != domain:
        matched_entry = blacklist[trusted_lookalike]
        return {
            "domain": domain,
            "status": STATUS_LOOKALIKE_OF_TRUSTED,
            "source": matched_entry.source,
            "reason": f"Resembles trusted domain '{trusted_lookalike}' -- possible brand impersonation",
        }

    risky_known_domains = [
        d for d, e in blacklist.items() if e.status in ("blacklisted", "reported")
    ]
    lookalike = _closest_match(domain, risky_known_domains)
    if lookalike and lookalike != domain:
        matched_entry = blacklist[lookalike]
        return {
            "domain": domain,
            "status": STATUS_LOOKALIKE,
            "source": matched_entry.source,
            "reason": f"Similar to known entry '{lookalike}' ({matched_entry.reason})",
        }

    return {
        "domain": domain,
        "status": STATUS_NEW,
        "source": None,
        "reason": "Not found in local intelligence database",
    }
