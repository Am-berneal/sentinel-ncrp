import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { useLocale } from "../i18n/LocaleContext";
import { getWebsiteEvidence, type WebsiteEvidenceResult } from "../lib/api";
import { PRIMARY_CASE } from "../lib/scenario";

// Chain-of-custody steps for the manual screenshot workflow -- this page's
// screenshot-and-hash story is still illustrative/scripted (see the fixed
// demo timestamps below), since taking a real screenshot stays the
// officer's own job, on their own machine. The "Automated Metadata
// Pre-Check" card rendered further down is the one part of this page that
// is real: it calls website_evidence.py's bounded DNS/HTTP-HEAD/TLS check
// through getWebsiteEvidence, never rendering or downloading the page.
const STEPS = [
  { label: "1. Captured", detail: "13:48:12 IST · Manual officer screenshot", done: true },
  { label: "2. Hashed", detail: "13:48:14 IST · SHA-256 computed locally", done: true },
  { label: "3. Attached to Complaint", detail: `13:50:02 IST · ${PRIMARY_CASE.id}`, done: true },
  { label: "4. Certificate Generated", detail: "Pending attachment to Section 63 BSA draft", done: false },
];

export function WebsiteEvidenceCapture() {
  const { id = PRIMARY_CASE.id } = useParams();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [attached, setAttached] = useState(false);
  const [webEvidence, setWebEvidence] = useState<WebsiteEvidenceResult | null>(null);

  useEffect(() => {
    getWebsiteEvidence(id).then((r) => setWebEvidence(r.data));
  }, [id]);

  return (
    <Layout>
      <PageTransition>
        <h1 className="font-headline text-headline-lg">{t.evidence_title}</h1>

        <Card className="flex items-center gap-gutter-sm bg-warning-bg text-warning-text">
          <span className="material-symbols-outlined" aria-hidden="true">policy</span>
          <p className="text-body-sm">{t.evidence_manualNotice}</p>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-gutter-lg">
          <Card className="lg:col-span-3 p-0 overflow-hidden">
            <div className="bg-surface-container-high px-gutter-sm py-gutter-xs flex items-center gap-gutter-xs border-b border-outline-variant">
              <span className="material-symbols-outlined text-[14px] text-error" aria-hidden="true">gpp_maybe</span>
              <span className="font-mono text-mono-sm text-on-surface-variant truncate">https://{PRIMARY_CASE.phishingDomain}/vip-deposit</span>
            </div>
            <div className="p-gutter-xl flex flex-col items-center gap-gutter-md bg-gradient-to-b from-surface to-surface-container-low">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
                <p className="font-headline text-headline-md text-escalation-red">VIP Task Payout Gateway</p>
                <Badge variant="escalate">EXPIRES 04:12</Badge>
              </motion.div>
              <p className="text-body-sm text-center max-w-xs">Mandatory Verification Deposit to Unlock ₹42,500 Reward</p>
              <p className="font-mono text-display-md tabular-nums">₹25,000.00</p>
              <div className="flex items-center gap-gutter-sm bg-surface rounded p-gutter-sm border border-outline-variant">
                <span className="material-symbols-outlined" aria-hidden="true">qr_code_2</span>
                <span className="font-mono text-mono-sm">{PRIMARY_CASE.suspectUpi}</span>
              </div>
              <Button variant="danger">Pay ₹25,000 Now (Instant UPI)</Button>
            </div>
          </Card>

          <div className="lg:col-span-2 flex flex-col gap-gutter-lg">
            <Card className="flex flex-col gap-gutter-sm text-body-sm">
              <div><span className="text-on-surface-variant">Complaint Reference</span><br /><span className="font-mono">{id}</span></div>
              <div><span className="text-on-surface-variant">Captured URL</span><br /><span className="font-mono break-all">https://{PRIMARY_CASE.phishingDomain}/vip-deposit</span></div>
              <div><span className="text-on-surface-variant">Capture Timestamp</span><br /><span className="font-mono">2026-12-25 13:48:12 IST</span></div>
              <div><span className="text-on-surface-variant">SHA-256 Hash (Screenshot PNG)</span><br /><span className="font-mono text-mono-sm break-all">9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08</span></div>
            </Card>

            <Card className="flex flex-col gap-gutter-md">
              <span className="font-label text-label-lg">Chain of Custody</span>
              {STEPS.map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex items-start gap-gutter-sm">
                  <span className={`material-symbols-outlined ${s.done ? "text-confirmed-text" : "text-outline"}`} aria-hidden="true">
                    {s.done ? "check_circle" : "radio_button_unchecked"}
                  </span>
                  <div>
                    <p className="text-body-sm font-label">{s.label}</p>
                    <p className="text-body-sm text-on-surface-variant">{s.detail}</p>
                  </div>
                </motion.div>
              ))}
            </Card>

            {webEvidence && (
              <Card dashed className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-lg flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined" aria-hidden="true">dns</span>
                  Automated Metadata Pre-Check
                </span>
                {!webEvidence.can_capture ? (
                  <p className="text-body-sm text-on-surface-variant">{webEvidence.reason}</p>
                ) : webEvidence.evidence?.capture_succeeded ? (
                  <div className="flex flex-col gap-1 text-body-sm">
                    <div className="flex justify-between"><span className="text-on-surface-variant">Domain</span><span className="font-mono">{webEvidence.evidence.domain}</span></div>
                    <div className="flex justify-between"><span className="text-on-surface-variant">DNS resolved to</span><span className="font-mono">{webEvidence.evidence.resolved_ips.join(", ")}</span></div>
                    <div className="flex justify-between"><span className="text-on-surface-variant">HTTP status</span><span className="font-mono">{webEvidence.evidence.http_status_code}</span></div>
                    <div className="flex justify-between"><span className="text-on-surface-variant">Server header</span><span className="font-mono">{webEvidence.evidence.server_header || "none sent"}</span></div>
                    <div className="flex justify-between"><span className="text-on-surface-variant">TLS issuer</span><span className="font-mono truncate max-w-[60%]">{webEvidence.evidence.tls_issuer || "—"}</span></div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <Badge variant="neutral" icon="wifi_off">Capture attempted, did not complete</Badge>
                    <p className="text-body-sm text-on-surface-variant font-mono">{webEvidence.evidence?.error}</p>
                  </div>
                )}
                <p className="text-body-sm text-on-surface-variant pt-gutter-xs border-t border-outline-variant">{webEvidence.evidence?.scope_note ?? "Read-only metadata only — never renders or screenshots the page."}</p>
              </Card>
            )}

            <Button icon="attach_file" disabled={attached} onClick={() => { setAttached(true); navigate(`/certificates/${id}`); }}>
              {attached ? "Attached" : "Attach to Evidence Certificate"}
            </Button>
          </div>
        </div>
      </PageTransition>
    </Layout>
  );
}
