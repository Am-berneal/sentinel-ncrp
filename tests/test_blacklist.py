import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from blacklist_check import (
    load_blacklist,
    check_domain,
    STATUS_BLACKLISTED,
    STATUS_WHITELISTED,
    STATUS_NEW,
    STATUS_LOOKALIKE,
    STATUS_LOOKALIKE_OF_TRUSTED,
)

FIXTURE_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "fixtures",
    "blacklist_seed.csv",
)


def test_load_blacklist_reads_all_rows():
    table = load_blacklist(FIXTURE_PATH)
    assert "statebank-verify.net" in table
    assert len(table) >= 6


def test_exact_blacklisted_match():
    table = load_blacklist(FIXTURE_PATH)
    result = check_domain("statebank-verify.net", table)
    assert result["status"] == STATUS_BLACKLISTED


def test_exact_whitelisted_match():
    table = load_blacklist(FIXTURE_PATH)
    result = check_domain("paypal.com", table)
    assert result["status"] == STATUS_WHITELISTED


def test_unknown_domain_is_new():
    table = load_blacklist(FIXTURE_PATH)
    result = check_domain("totally-unseen-domain-xyz123.com", table)
    assert result["status"] == STATUS_NEW


def test_lookalike_typosquat_detected():
    table = load_blacklist(FIXTURE_PATH)
    # one character removed from a known blacklisted domain
    result = check_domain("statebank-verifyy.net", table)
    assert result["status"] in (STATUS_LOOKALIKE, STATUS_BLACKLISTED)


def test_case_insensitive_matching():
    table = load_blacklist(FIXTURE_PATH)
    result = check_domain("CryptoXGains.NET", table)
    assert result["status"] == STATUS_BLACKLISTED


def test_typosquat_of_trusted_whitelisted_domain_is_flagged():
    # The classic phishing case: one character off from a real, trusted
    # bank domain. An earlier version of check_domain excluded whitelisted
    # domains from the fuzzy look-alike check entirely, which meant this
    # exact scenario -- the single most common real-world phishing pattern
    # -- was silently reported as "New" with no warning at all.
    table = load_blacklist(FIXTURE_PATH)
    result = check_domain("sbi-co.in", table)
    assert result["status"] == STATUS_LOOKALIKE_OF_TRUSTED
    assert result["status"] != STATUS_NEW
