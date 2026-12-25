import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extractor import extract_indicators


def test_defanged_url_and_domain():
    text = "visit hxxps://investquick-returns.com for returns"
    result = extract_indicators(text)
    assert "https://investquick-returns.com" in result.urls
    assert "investquick-returns.com" in result.domains


def test_bare_domain_without_scheme():
    text = "the fake site statebank-verify.net asked for netbanking login"
    result = extract_indicators(text)
    assert "statebank-verify.net" in result.domains


def test_upi_id_not_counted_as_email():
    text = "pay via UPI id scammer123@okaxis to complete the task"
    result = extract_indicators(text)
    assert "scammer123@okaxis" in result.upi_ids
    assert "scammer123@okaxis" not in result.emails


def test_email_extracted_when_not_upi():
    text = "email from support@paypal-secure-verify.com asking to update card"
    result = extract_indicators(text)
    assert "support@paypal-secure-verify.com" in result.emails


def test_phone_number_extraction():
    text = "contacted me on WhatsApp +919876543210 about an investment"
    result = extract_indicators(text)
    assert "9876543210" in result.phone_numbers or "+919876543210" in result.phone_numbers
    assert result.whatsapp_mentioned is True


def test_telegram_channel_extraction():
    text = "offering jobs on Telegram channel t.me/easymoneyjobs2026 for easy income"
    result = extract_indicators(text)
    assert "easymoneyjobs2026" in result.telegram_channels


def test_facebook_page_extraction():
    text = "saw this on fb.com/luckywinner.offers telling me I won a lottery"
    result = extract_indicators(text)
    assert "luckywinner.offers" in result.facebook_pages


def test_bank_account_and_ifsc():
    text = "transfer processing fee to account number 123456789012 IFSC ABCD0123456"
    result = extract_indicators(text)
    assert "123456789012" in result.bank_accounts
    assert "ABCD0123456" in result.ifsc_codes


def test_empty_text_returns_empty_indicators():
    result = extract_indicators("")
    assert result.urls == []
    assert result.domains == []
    assert result.upi_ids == []


def test_no_false_positive_domain_on_plain_sentence():
    text = "I called the police station and filed a report about the incident"
    result = extract_indicators(text)
    assert result.domains == []
    assert result.urls == []


def test_social_platform_host_not_reported_as_fraud_domain():
    # fb.com / t.me are the platform's own infrastructure, not the
    # suspect's -- they must not leak into `domains` even though a
    # facebook page or telegram channel was mentioned.
    text = "scam page at fb.com/luckywinner.offers and also t.me/easymoneyjobs2026"
    result = extract_indicators(text)
    assert "fb.com" not in result.domains
    assert "t.me" not in result.domains
    assert "luckywinner.offers" in result.facebook_pages
    assert "easymoneyjobs2026" in result.telegram_channels


def test_upi_tail_not_misread_as_handle():
    # Regression test: @okaxis is the PSP tail of the UPI id
    # scammer123@okaxis, not a standalone Instagram mention. Found live
    # (a stray "okaxis" indicator chip in the running frontend) before it
    # was ever caught by a unit test -- see extractor.py's _INSTAGRAM_RE
    # comment and REVIEW_NOTES.md.
    text = "pay via UPI id scammer123@okaxis as instructed"
    result = extract_indicators(text)
    assert result.instagram_handles == []
    assert "scammer123@okaxis" in result.upi_ids


def test_standalone_instagram_handle_still_detected():
    text = "Someone created a fake Instagram profile @priya_official_support impersonating a company"
    result = extract_indicators(text)
    assert "priya_official_support" in result.instagram_handles
