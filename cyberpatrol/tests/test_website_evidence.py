import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from website_evidence import capture_website_evidence


def test_unresolvable_domain_reports_honest_failure():
    # This project's own sandboxed build/test environment blocks outbound
    # network access to arbitrary domains (confirmed by direct testing,
    # not assumed -- see website_evidence.py's module docstring), so this
    # is also representative of what happens against a genuinely
    # nonexistent domain in any environment. The important behavior is
    # that a DNS failure is reported honestly, not papered over with a
    # fabricated "Captured" status.
    result = capture_website_evidence("this-domain-should-not-resolve-anywhere-zzqx123.invalid")
    assert result.dns_resolved is False
    assert result.capture_attempted is True
    assert result.capture_succeeded is False
    assert "DNS" in result.error or "resolution" in result.error


def test_result_always_has_a_scope_note():
    # Whatever happens, the result must say plainly that this is a
    # metadata-only capture (no screenshot/page-body download) -- this is
    # the honesty boundary the module exists to enforce, not an
    # implementation detail that can silently drift.
    result = capture_website_evidence("another-nonexistent-domain-zzqx456.invalid")
    assert "screenshot" in result.scope_note.lower() or "metadata" in result.scope_note.lower()


def test_as_dict_shape():
    result = capture_website_evidence("yet-another-nonexistent-domain-zzqx789.invalid")
    d = result.as_dict()
    assert set(d.keys()) == {
        "domain", "capture_timestamp", "dns_resolved", "resolved_ips",
        "capture_attempted", "capture_succeeded", "http_status_code",
        "server_header", "redirect_chain", "tls_subject", "tls_issuer",
        "tls_not_after", "response_headers_hash", "error", "scope_note",
    }


def test_domain_is_lowercased_and_stripped():
    result = capture_website_evidence("  ExAmPlE-Zzqx999.invalid  ")
    assert result.domain == "example-zzqx999.invalid"
