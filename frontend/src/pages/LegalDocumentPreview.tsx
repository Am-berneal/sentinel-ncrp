import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { OfflineBanner } from "../components/OfflineBanner";
import { LoadingState } from "../components/LoadingState";
import { useSession } from "../lib/session";
import { useLocale } from "../i18n/LocaleContext";
import { getLegalDocuments, getComplaint } from "../lib/api";
import type { LegalDocuments, Complaint } from "../types/domain";
import { OFFICERS, PRIMARY_CASE } from "../lib/scenario";

type DocTab = "certificate" | "notice";

// Renders the two legal documents drafted from this complaint's own data
// (legal_documents.py): the Section 63 BSA evidence certificate -- shown in
// its real two-part Part A/Part B Schedule format, each part with its own
// signature block -- and the Section 79(3)(b) takedown notice, framed as
// the "reasoned intimation" the 2025 Rule 3(1)(d) amendment requires, not
// a blocking order. Both are always rendered as drafts pending signature;
// only a nodal officer (`canSign`) can mark them signed in this prototype.
export function LegalDocumentPreview() {
  const { id = PRIMARY_CASE.id } = useParams();
  const { t } = useLocale();
  const { officer } = useSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState<DocTab>("certificate");
  const [signed, setSigned] = useState(false);
  const [sahyogExported, setSahyogExported] = useState(false);
  const canSign = officer?.role === "nodal_officer";
  const [docs, setDocs] = useState<LegalDocuments | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [complaint, setComplaint] = useState<Complaint | null>(null);

  // Fetches THIS complaint's own drafted documents from legal_documents.py
  // via api/main.py -- previously this page always rendered PRIMARY_CASE's
  // fixed demo narrative regardless of which complaint id was open, because
  // nothing drafted these documents from real per-complaint data at all.
  // See REVIEW_NOTES.md for the bug-hunt finding this fixes.
  useEffect(() => {
    getLegalDocuments(id).then((r) => {
      setDocs(r.data);
      setDegraded(r.degraded);
    });
    // Also fetch the real complaint so the takedown notice's ring-linkage
    // sentence below can reflect this complaint's actual fraud_ring data
    // instead of always comparing against the old hardcoded PRIMARY_CASE
    // id (which never matches a real complaint, so it silently never
    // appeared against the live backend -- the same "static" bug class as
    // FraudRingGraph.tsx and JurisdictionFundTrail.tsx; see DECISIONS.md's
    // 2026-12-26 entry).
    getComplaint(id).then((r) => setComplaint(r.data));
  }, [id]);

  if (!docs) return <Layout><LoadingState label="Drafting legal documents from this complaint's indicators…" /></Layout>;
  const { certificate: cert, takedown_notice: notice } = docs;

  return (
    <Layout>
      <PageTransition>
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg font-mono tabular-nums">{id}</h1>
          <div className="flex gap-gutter-xs p-gutter-xs rounded bg-surface-container border border-outline-variant">
            {(["certificate", "notice"] as DocTab[]).map((tb) => (
              <button
                key={tb}
                onClick={() => setTab(tb)}
                className={`relative px-gutter-md py-gutter-sm rounded-sm text-label-sm font-label transition-colors duration-100 ${
                  tab === tb ? "text-on-secondary" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab === tb && (
                  <motion.span layoutId="doc-tab" className="absolute inset-0 bg-secondary rounded-sm" transition={{ duration: 0.18 }} />
                )}
                <span className="relative z-10">{tb === "certificate" ? t.cert_title : t.cert_takedownTitle}</span>
              </button>
            ))}
          </div>
        </div>

        <OfflineBanner show={degraded} message="Backend unreachable — showing a fixed demo narrative, not this complaint's own drafted documents." />

        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <Card className="font-headline bg-surface-container-lowest">
            <div className="flex items-center justify-between text-body-sm text-on-surface-variant mb-gutter-md pb-gutter-sm border-b border-outline-variant">
              <span className="font-label flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">auto_awesome</span>
                AI-drafted from this complaint's own extracted indicators — not fixed statutory text
              </span>
              <span className="font-label">Active Role: {canSign ? t.login_role_nodal : t.login_role_io}</span>
            </div>

            {tab === "certificate" ? (
              <div className="font-serif flex flex-col gap-gutter-lg max-w-2xl mx-auto text-body-md">
                <p className="text-center font-headline text-headline-md">Government of Tamil Nadu · Cyber Crime Wing</p>
                <p className="text-center text-label-sm">{t.cert_title} — Schedule to the BSA, two-part format</p>
                <p className="text-center text-body-sm text-on-surface-variant">Complaint Reference: <span className="font-mono">{cert.complaint_id}</span></p>

                {[cert.part_a, cert.part_b].map((part) => (
                  <div key={part.role} className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant p-gutter-md bg-surface-container-low/40">
                    <span className="font-label text-label-lg not-italic">{part.role}</span>
                    <div className="grid grid-cols-2 gap-gutter-md text-body-sm">
                      <div><span className="text-on-surface-variant">Declarant</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{part.declarant_placeholder}</span></div>
                      <div><span className="text-on-surface-variant">Source Type</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{part.source_type}</span></div>
                      <div className="col-span-2"><span className="text-on-surface-variant">Device Particulars</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{part.device_particulars}</span></div>
                      <div className="col-span-2"><span className="text-on-surface-variant">{part.hash_algorithm} Hash Value</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono text-mono-sm break-all">{part.hash_value}</span></div>
                    </div>
                    <p className="text-body-sm">{part.statement}</p>
                    <div className="flex justify-between pt-gutter-sm border-t border-outline-variant text-body-sm">
                      <span className="font-mono text-on-surface-variant">{part.signature_block_placeholder}</span>
                      <span>{signed ? `Signed — ${OFFICERS.nodal2.name}` : "Awaiting signature"}</span>
                    </div>
                  </div>
                ))}
                <p className="text-body-sm text-center text-on-surface-variant">Status: {cert.status}</p>
              </div>
            ) : (
              <div className="font-serif flex flex-col gap-gutter-md max-w-2xl mx-auto text-body-md">
                <p className="text-center font-headline text-headline-md">Government of Tamil Nadu · Cyber Crime Wing</p>
                {!notice.can_draft_notice ? (
                  <div className="flex flex-col gap-gutter-sm items-center text-center py-gutter-lg">
                    <Badge variant="neutral" icon="block">Cannot draft a takedown notice for this complaint</Badge>
                    <p className="text-body-sm text-on-surface-variant max-w-md">{notice.reason_if_not_draftable}</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-gutter-md text-body-sm">
                      <div><span className="text-on-surface-variant">Notice Ref</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{notice.notice_ref}</span></div>
                      <div><span className="text-on-surface-variant">Issued</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{notice.issued_at}</span></div>
                      <div><span className="text-on-surface-variant">Issuing Officer Rank</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{notice.issuing_officer_rank_placeholder}</span></div>
                      <div><span className="text-on-surface-variant">Intermediary Compliance Window</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{notice.compliance_window}</span></div>
                    </div>
                    <p>To: {notice.recipient_placeholder}</p>
                    <p>
                      {notice.body_text}
                      {complaint && complaint.fraud_ring.length > 0
                        ? ` (Also linked to ${complaint.fraud_ring.length} other complaint${complaint.fraud_ring.length > 1 ? "s" : ""} via shared ${complaint.fraud_ring[0].shared_indicator_type.replace("_", " ")}: ${complaint.fraud_ring.map((m) => m.complaint_id).join(", ")}.)`
                        : ""}
                    </p>
                    <p className="text-body-sm text-on-surface-variant">Stated reason (required by the 2025 Rule 3(1)(d) amendment): {notice.stated_reason}</p>
                    <div className="grid grid-cols-2 gap-gutter-md text-body-sm">
                      <div><span className="text-on-surface-variant">Unlawful Domain(s) / URL(s)</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{notice.unlawful_domains.join(", ")}</span></div>
                      <div><span className="text-on-surface-variant">Associated Suspect Handle(s)</span><br /><span className="bg-secondary-container/60 px-1 rounded font-mono">{notice.associated_handles.join(", ") || "none extracted"}</span></div>
                    </div>
                    <div className="flex justify-between pt-gutter-lg text-body-sm">
                      <span>Authorizing Nodal Officer: {OFFICERS.nodal2.name} ({OFFICERS.nodal2.id})</span>
                      <span>{signed ? "Signed" : notice.status}</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </Card>
        </motion.div>

        <div className="flex flex-wrap gap-gutter-sm">
          <Button icon="draw" disabled={!canSign || signed || (tab === "notice" && !notice.can_draft_notice)} onClick={() => setSigned(true)}>
            {signed ? "Signed" : t.cert_approveSign}
          </Button>
          <Button variant="secondary" icon="edit_note">{t.cert_requestChanges}</Button>
          <Button variant="secondary" icon="picture_as_pdf">{t.cert_exportPdf}</Button>
          <Button variant="ghost" icon="arrow_back" onClick={() => navigate(`/complaints/${id}`)}>Return to IO</Button>
        </div>

        {tab === "notice" && (
          <Card dashed className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between flex-wrap gap-gutter-sm">
              <span className="font-label text-label-lg flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined" aria-hidden="true">sync_alt</span>
                {t.cert_sahyogExport}
              </span>
              <Button variant="secondary" icon="file_download" onClick={() => setSahyogExported(true)}>
                {sahyogExported ? "Exported" : "Export"}
              </Button>
            </div>
            <p className="text-body-sm text-on-surface-variant">{t.cert_sahyogNote}</p>
          </Card>
        )}
      </PageTransition>
    </Layout>
  );
}
