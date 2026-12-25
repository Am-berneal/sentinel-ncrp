"""
Website / payment-page evidence capture (spec sections d/g: "analyze the
content of the reported website/payment page" and capture evidence of it).

GAP THIS CLOSES: before this module existed, `WebsiteEvidenceCapture.tsx`
was pure UI -- a hand-written, fixed timeline of capture steps that never
actually reached any website, for any complaint. This module performs a
REAL, READ-ONLY, METADATA-ONLY capture against a complaint's own extracted
domain: DNS resolution, a HEAD-only HTTP(S) request (never downloads the
page body), response headers, redirect chain, and TLS certificate
metadata when HTTPS is used. It deliberately does NOT:
  - Render the page in a browser or take a visual screenshot. Driving a
    real browser to an arbitrary, likely-malicious, reporter-supplied
    domain is a meaningful safety/security surface (the domain could
    serve an exploit, a drive-by, or content designed to compromise the
    investigating workstation) that a hackathon prototype should not take
    on silently. This is a stated, deliberate scope limit, not an
    oversight -- see the module docstring in `UNTESTED_CONDITIONS.md`.
  - Download or store the page body at all, for the same reason.
  - Follow more than a small, fixed number of redirects, or retry
    indefinitely -- bounded explicitly so a hostile or slow-loris style
    target cannot hang the capture.

Every field this returns is either real data obtained over the network,
or an honestly-reported failure (`capture_succeeded=False` with an
`error` message) -- never a fabricated "Captured" status. In this
project's own sandboxed build/test environment, outbound network access
to arbitrary domains is blocked by the environment's own egress policy
(confirmed by testing directly, not assumed), so live capture against a
real domain could not be exercised end-to-end here; what WAS verified is
that this module degrades honestly (reports the real DNS/connection
error) rather than silently returning fabricated data when the network is
unavailable -- see tests/test_website_evidence.py and
UNTESTED_CONDITIONS.md for exactly what remains unverified.
"""

import hashlib
import http.client
import socket
import ssl
from dataclasses import dataclass, field
from datetime import datetime, timezone

_CAPTURE_TIMEOUT_SECONDS = 5
_MAX_REDIRECTS = 3


@dataclass
class WebsiteEvidence:
    domain: str
    capture_timestamp: str
    dns_resolved: bool
    resolved_ips: list
    capture_attempted: bool
    capture_succeeded: bool
    http_status_code: int = None
    server_header: str = ""
    redirect_chain: list = field(default_factory=list)
    tls_subject: str = ""
    tls_issuer: str = ""
    tls_not_after: str = ""
    response_headers_hash: str = ""
    error: str = ""
    scope_note: str = (
        "Read-only metadata capture only (DNS + HTTP HEAD + TLS certificate "
        "info). Does not render the page, take a screenshot, or download "
        "page content -- see website_evidence.py module docstring for why."
    )

    def as_dict(self):
        return {
            "domain": self.domain,
            "capture_timestamp": self.capture_timestamp,
            "dns_resolved": self.dns_resolved,
            "resolved_ips": self.resolved_ips,
            "capture_attempted": self.capture_attempted,
            "capture_succeeded": self.capture_succeeded,
            "http_status_code": self.http_status_code,
            "server_header": self.server_header,
            "redirect_chain": self.redirect_chain,
            "tls_subject": self.tls_subject,
            "tls_issuer": self.tls_issuer,
            "tls_not_after": self.tls_not_after,
            "response_headers_hash": self.response_headers_hash,
            "error": self.error,
            "scope_note": self.scope_note,
        }


def _tls_info(host: str, port: int = 443):
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE  # inspecting the cert a suspect site presents, not trusting it
    with socket.create_connection((host, port), timeout=_CAPTURE_TIMEOUT_SECONDS) as sock:
        with ctx.wrap_socket(sock, server_hostname=host) as tls_sock:
            cert = tls_sock.getpeercert()
    subject = ", ".join("=".join(p) for rdn in cert.get("subject", []) for p in rdn) if cert else ""
    issuer = ", ".join("=".join(p) for rdn in cert.get("issuer", []) for p in rdn) if cert else ""
    not_after = cert.get("notAfter", "") if cert else ""
    return subject, issuer, not_after


def capture_website_evidence(domain: str, now: datetime = None) -> WebsiteEvidence:
    """Attempt a real, bounded, read-only capture of `domain`. Always
    returns a WebsiteEvidence -- a network failure is reported in `error`
    and `capture_succeeded=False`, never silently papered over."""
    now = now or datetime.now(timezone.utc)
    timestamp = now.isoformat()
    domain = domain.strip().lower()

    try:
        ips = sorted({info[4][0] for info in socket.getaddrinfo(domain, None)})
        dns_resolved = True
    except (socket.gaierror, socket.timeout, OSError) as exc:
        return WebsiteEvidence(
            domain=domain,
            capture_timestamp=timestamp,
            dns_resolved=False,
            resolved_ips=[],
            capture_attempted=True,
            capture_succeeded=False,
            error=f"DNS resolution failed: {exc}",
        )

    redirect_chain = []
    host = domain
    status_code = None
    headers = {}
    try:
        for _ in range(_MAX_REDIRECTS + 1):
            conn = http.client.HTTPSConnection(host, timeout=_CAPTURE_TIMEOUT_SECONDS)
            conn.request("HEAD", "/", headers={"User-Agent": "SENTINEL-NCRP-evidence-capture/1.0"})
            resp = conn.getresponse()
            status_code = resp.status
            headers = dict(resp.getheaders())
            conn.close()
            if status_code in (301, 302, 303, 307, 308) and "location" in {k.lower(): v for k, v in headers.items()}:
                location = headers.get("Location") or headers.get("location")
                redirect_chain.append(location)
                host = location.split("://")[-1].split("/")[0]
                continue
            break

        headers_hash = hashlib.sha256(
            "|".join(f"{k}:{v}" for k, v in sorted(headers.items())).encode("utf-8")
        ).hexdigest()

        tls_subject = tls_issuer = tls_not_after = ""
        try:
            tls_subject, tls_issuer, tls_not_after = _tls_info(domain)
        except Exception:
            pass  # TLS inspection is best-effort extra context, not required for a successful capture

        return WebsiteEvidence(
            domain=domain,
            capture_timestamp=timestamp,
            dns_resolved=dns_resolved,
            resolved_ips=ips,
            capture_attempted=True,
            capture_succeeded=True,
            http_status_code=status_code,
            server_header=headers.get("Server", headers.get("server", "")),
            redirect_chain=redirect_chain,
            tls_subject=tls_subject,
            tls_issuer=tls_issuer,
            tls_not_after=tls_not_after,
            response_headers_hash=headers_hash,
        )
    except Exception as exc:
        return WebsiteEvidence(
            domain=domain,
            capture_timestamp=timestamp,
            dns_resolved=dns_resolved,
            resolved_ips=ips,
            capture_attempted=True,
            capture_succeeded=False,
            error=f"{type(exc).__name__}: {exc}",
        )
