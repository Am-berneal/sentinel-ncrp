"""
Indicator extraction from NCRP-style complaint text.

Covers spec section B(b): websites/URLs, domain names, social media handles
(Instagram/Facebook/Telegram/WhatsApp), emails, phone numbers, payment
identifiers (UPI IDs, bank account numbers).

Deliberately regex/keyword based (no LLM call) so it is fast, deterministic,
and testable without any network or API dependency -- this is the layer that
must never fail, even if the LLM layer is unavailable (see fallback table).
"""

import re
from dataclasses import dataclass, field


# --- DoS guards -----------------------------------------------------------
#
# Found by actually stress-testing this module against adversarial input
# (a 40,000-char string of "a." with no valid TLD), not by inspection:
# _BARE_DOMAIN_RE below is quadratic (O(n^2)) on pathological input --
# 1,000 chars took 50ms, 8,000 chars took 3.2s, and a 500,000-char payload
# did not finish in two minutes. A single oversized or adversarial
# complaint field would hang the whole pipeline. Two independent layers of
# defense, not one:
#
# 1. A hard cap on total input length. The real NCRP-derived dataset's own
#    published metadata states its free-text field runs "up to about 1.52k
#    characters" -- this cap is set generously above that observed real
#    maximum, not picked arbitrarily.
# 2. Domain-matching runs per whitespace-token rather than across the raw
#    text, with a per-token length guard -- no legitimate domain name
#    exceeds ~253 characters (RFC 1035), so a token longer than that is
#    skipped before the regex ever sees it. This bounds worst-case
#    backtracking cost by a small constant regardless of total text length,
#    which is a more robust fix than trying to hand-verify the regex itself
#    is linear.
MAX_COMPLAINT_TEXT_LENGTH = 8000
_MAX_DOMAIN_TOKEN_LENGTH = 260
# Same quadratic-backtracking vulnerability found independently in _EMAIL_RE
# and _UPI_RE (confirmed by timing: 58ms and 256ms respectively on an
# 8,000-char adversarial payload with no "@" in it at all) -- both have a
# greedy quantifier over a character class that can consume the whole
# payload, followed by a required "@" that never appears, forcing
# exhaustive backtracking. Same mitigation as the domain regex: bound by
# token length. No legitimate email/UPI identifier is anywhere near this long.
_MAX_IDENTIFIER_TOKEN_LENGTH = 320

# --- Regex patterns -----------------------------------------------------

# Domains written in "defanged" form (hxxps://, [.]com) are common in NCRP
# complaints because complainants copy-paste from warning messages.
_URL_RE = re.compile(
    r"(?:hxxps?|https?)://[^\s,]+",
    re.IGNORECASE,
)

# Bare domains mentioned without a scheme, e.g. "statebank-verify.net"
_BARE_DOMAIN_RE = re.compile(
    r"\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+"
    r"(?:com|net|org|in|co\.in|co|info|biz|io|me)\b",
    re.IGNORECASE,
)

_EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")

# UPI IDs look like "name@bankhandle" -- distinguished from email by the
# handle part matching a known-ish UPI suffix list rather than a dotted TLD.
_UPI_HANDLES = (
    "okaxis", "okicici", "okhdfcbank", "oksbi", "ybl", "paytm", "apl",
    "ibl", "axl", "upi",
)
_UPI_RE = re.compile(
    r"\b[a-zA-Z0-9.\-_]{2,}@(?:" + "|".join(_UPI_HANDLES) + r")\b",
    re.IGNORECASE,
)

_PHONE_RE = re.compile(r"(?<!\d)(?:\+?91[-\s]?)?([6-9]\d{9})(?!\d)")

_BANK_ACCOUNT_RE = re.compile(r"\b\d{9,18}\b")
_IFSC_RE = re.compile(r"\b[A-Z]{4}0[A-Z0-9]{6}\b")

# Negative lookbehind for an identifier character (letter/digit/dot)
# immediately before the "@" -- without it, this matches the "@okaxis"
# tail of a UPI id like "scammer123@okaxis" as a false-positive Instagram
# handle, because the pre-existing "not in upi_matches" guard below only
# ever compares the bare "@handle" capture against the *full* UPI string
# and so never actually catches this case. Found via a live screenshot of
# the running app showing a stray "okaxis" indicator chip, not a unit
# test -- see tests/test_extractor.py::test_upi_tail_not_misread_as_handle
# and REVIEW_NOTES.md.
_INSTAGRAM_RE = re.compile(r"(?<![\w.])@([a-zA-Z0-9._]{2,30})\b")
_FACEBOOK_RE = re.compile(r"fb\.com/([a-zA-Z0-9._-]+)", re.IGNORECASE)
_TELEGRAM_RE = re.compile(r"t\.me/([a-zA-Z0-9_]+)", re.IGNORECASE)
_WHATSAPP_RE = re.compile(r"whatsapp", re.IGNORECASE)

# Real NCRP-style complaints (verified against a real, Apache-2.0-licensed
# sample -- see fixtures/README.md) very often name a payment mode or a
# remote-access app in plain prose with no structured identifier at all
# ("FRAUD THROUGH UPI PHONE PE BANK...", "download anydesk app"). These
# never produce a UPI id or domain match, but they are still a real signal
# that a payment/remote-access vector is in play and should not be
# silently scored as "no payment mentioned."
_PAYMENT_MODE_KEYWORDS = (
    "upi", "phonepe", "phone pe", "paytm", "gpay", "google pay",
    "net banking", "netbanking", "imps", "neft", "rtgs",
    "bank account", "debit card", "credit card",
)
_REMOTE_ACCESS_APP_KEYWORDS = (
    "anydesk", "teamviewer", "quick support", "quicksupport", "ammyy",
)

# Social-platform hosts are not themselves the suspect's infrastructure --
# reporting "fb.com" or "t.me" as *the* fraud domain would send an
# investigator chasing Meta/Telegram instead of the scammer. These are
# excluded from `domains` and surfaced only via the dedicated handle/
# channel/page fields instead.
_PLATFORM_HOST_DENYLIST = {
    "fb.com", "facebook.com", "t.me", "telegram.org", "instagram.com",
    "whatsapp.com", "wa.me", "x.com", "twitter.com", "youtube.com",
}


@dataclass
class ExtractedIndicators:
    urls: list = field(default_factory=list)
    domains: list = field(default_factory=list)
    emails: list = field(default_factory=list)
    upi_ids: list = field(default_factory=list)
    phone_numbers: list = field(default_factory=list)
    bank_accounts: list = field(default_factory=list)
    ifsc_codes: list = field(default_factory=list)
    instagram_handles: list = field(default_factory=list)
    facebook_pages: list = field(default_factory=list)
    telegram_channels: list = field(default_factory=list)
    whatsapp_mentioned: bool = False
    # Weak signals: a payment mode or remote-access app named in prose with
    # no structured identifier attached. Lower confidence than a parsed UPI
    # id/domain -- surfaced separately so callers don't conflate the two.
    payment_modes_mentioned: list = field(default_factory=list)
    remote_access_apps_mentioned: list = field(default_factory=list)

    def as_dict(self):
        return {
            "urls": self.urls,
            "domains": self.domains,
            "emails": self.emails,
            "upi_ids": self.upi_ids,
            "phone_numbers": self.phone_numbers,
            "bank_accounts": self.bank_accounts,
            "ifsc_codes": self.ifsc_codes,
            "instagram_handles": self.instagram_handles,
            "facebook_pages": self.facebook_pages,
            "telegram_channels": self.telegram_channels,
            "whatsapp_mentioned": self.whatsapp_mentioned,
            "payment_modes_mentioned": self.payment_modes_mentioned,
            "remote_access_apps_mentioned": self.remote_access_apps_mentioned,
        }


def _normalize_defanged_url(url: str) -> str:
    """hxxps://foo[.]com -> https://foo.com"""
    return (
        url.replace("hxxps://", "https://")
        .replace("hxxp://", "http://")
        .replace("[.]", ".")
    )


def _domain_from_url(url: str) -> str:
    domain = re.sub(r"^https?://", "", url, flags=re.IGNORECASE)
    domain = domain.split("/")[0]
    return domain.lower()


def _scan_tokens(text: str, pattern, max_token_length: int, use_finditer: bool = False):
    """Run `pattern` per whitespace-token instead of across the raw text,
    skipping any token longer than `max_token_length`. Bounds worst-case
    regex backtracking cost to a small constant (per-token length) instead
    of the length of the whole complaint text -- see MAX_COMPLAINT_TEXT_LENGTH
    and _MAX_IDENTIFIER_TOKEN_LENGTH above for why this is necessary, not
    just defensive. Used for every pattern found to have this vulnerability
    class (greedy class-quantifier followed by a literal that may be
    entirely absent): domains, emails, UPI ids.
    """
    found = []
    for token in text.split():
        if len(token) > max_token_length:
            continue  # no legitimate identifier is this long; skip rather than risk a slow match
        if use_finditer:
            found.extend(pattern.finditer(token))
        else:
            found.extend(pattern.findall(token))
    return found


def _find_bare_domains(text: str) -> list:
    return _scan_tokens(text, _BARE_DOMAIN_RE, _MAX_DOMAIN_TOKEN_LENGTH)


def extract_indicators(text: str) -> ExtractedIndicators:
    """Extract all spec section B(b) indicator types from one complaint text."""
    if not text:
        return ExtractedIndicators()

    if len(text) > MAX_COMPLAINT_TEXT_LENGTH:
        text = text[:MAX_COMPLAINT_TEXT_LENGTH]

    result = ExtractedIndicators()

    # URLs (including defanged) and the domains they contain
    raw_urls = _URL_RE.findall(text)
    for raw in raw_urls:
        normalized = _normalize_defanged_url(raw.rstrip(".,"))
        result.urls.append(normalized)
        domain = _domain_from_url(normalized)
        if domain not in _PLATFORM_HOST_DENYLIST:
            result.domains.append(domain)

    # Bare domains not already captured via a URL match
    for bare in _find_bare_domains(text):
        bare_lower = bare.lower()
        if bare_lower in _PLATFORM_HOST_DENYLIST:
            continue
        if bare_lower not in result.domains:
            result.domains.append(bare_lower)

    # UPI IDs first (so they are not double-counted as emails)
    upi_matches = {
        m.group(0)
        for m in _scan_tokens(text, _UPI_RE, _MAX_IDENTIFIER_TOKEN_LENGTH, use_finditer=True)
    }
    result.upi_ids = sorted(upi_matches)

    # Emails, excluding anything already identified as a UPI id
    for m in _scan_tokens(text, _EMAIL_RE, _MAX_IDENTIFIER_TOKEN_LENGTH, use_finditer=True):
        addr = m.group(0)
        if addr not in upi_matches:
            result.emails.append(addr)

    # Capture group 1 is the bare 10-digit number (no +91/country-code
    # prefix), which is what gets stored and compared downstream.
    result.phone_numbers = sorted({m.group(1) for m in _PHONE_RE.finditer(text)})
    result.ifsc_codes = sorted(set(_IFSC_RE.findall(text)))

    # Bank account numbers: digit runs of plausible length that are not
    # phone numbers (with or without a +91/91 country-code prefix glued on
    # the front, e.g. "919876543210") and not part of an IFSC code context.
    for m in _BANK_ACCOUNT_RE.finditer(text):
        num = m.group(0)
        is_a_phone_number = len(num) >= 9 and any(
            num.endswith(phone) for phone in result.phone_numbers
        )
        if len(num) >= 9 and not is_a_phone_number:
            result.bank_accounts.append(num)

    result.facebook_pages = sorted(set(_FACEBOOK_RE.findall(text)))
    result.telegram_channels = sorted(set(_TELEGRAM_RE.findall(text)))

    # Instagram handles: only count @-mentions that aren't actually UPI ids
    for m in _INSTAGRAM_RE.finditer(text):
        handle = m.group(0)
        if handle not in upi_matches:
            result.instagram_handles.append(m.group(1))
    result.instagram_handles = sorted(set(result.instagram_handles))

    result.whatsapp_mentioned = bool(_WHATSAPP_RE.search(text))

    text_lower = text.lower()
    result.payment_modes_mentioned = sorted({
        kw for kw in _PAYMENT_MODE_KEYWORDS if kw in text_lower
    })
    result.remote_access_apps_mentioned = sorted({
        kw for kw in _REMOTE_ACCESS_APP_KEYWORDS if kw in text_lower
    })

    # De-dupe while preserving order for list fields that can repeat
    result.urls = list(dict.fromkeys(result.urls))
    result.domains = list(dict.fromkeys(result.domains))
    result.emails = list(dict.fromkeys(result.emails))
    result.bank_accounts = list(dict.fromkeys(result.bank_accounts))

    return result
