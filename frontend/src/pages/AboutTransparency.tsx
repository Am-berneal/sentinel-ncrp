import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { useLocale } from "../i18n/LocaleContext";
import logo from "../assets/sentinel-ncrp-logo.webp";

// The project's own "here's what we actually verified, and what we
// didn't" page -- links out to the three transparency docs in the repo
// root (DECISIONS.md / REVIEW_NOTES.md / UNTESTED_CONDITIONS.md) rather
// than restating their content, so this page can't drift out of sync with
// the actual engineering log as it gets updated.
const DOCS = [
  { id: "DOC-01", name: "Decisions Log", file: "DECISIONS.md", desc: "Every architectural and product call made during build, and why." },
  { id: "DOC-02", name: "Review Notes", file: "REVIEW_NOTES.md", desc: "Self-critique passes against the hackathon spec, section by section." },
  { id: "DOC-03", name: "Untested Conditions", file: "UNTESTED_CONDITIONS.md", desc: "Explicit list of edge cases and assumptions not yet verified against real NCRP data." },
];

const COMPETITORS = [
  { name: "Maltego", note: "Powerful generic link-analysis graphing — not purpose-built for NCRP intake or BSA/IT Act drafting." },
  { name: "CaseSafe", note: "Case management for law enforcement — lacks native cyber-indicator extraction or takedown drafting." },
  { name: "NiCE Evidencentral", note: "Evidence management at scale — not scoped to India's NCRP/1930/Sahyog ecosystem." },
  { name: "Kaseware", note: "Investigation case management — no built-in fraud-ring correlation or legal-document auto-drafting for Indian statutes." },
];

export function AboutTransparency() {
  const { t } = useLocale();
  return (
    <Layout>
      <PageTransition>
        <div className="flex items-center gap-gutter-md">
          <img src={logo} alt="SENTINEL-NCRP" className="w-14 h-14 rounded" />
          <div>
            <h1 className="font-headline text-headline-lg">{t.about_title}</h1>
            <p className="text-body-sm text-on-surface-variant">Project SENTINEL-NCRP · TN Police Hackathon 2026</p>
          </div>
        </div>

        <Card className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg">{t.about_mission}</span>
          <p className="text-body-md">
            SENTINEL-NCRP is a locally-deployable agentic assistant for cyber-crime triage: it extracts indicators from NCRP complaints,
            scores risk, checks blacklists, suggests fraud classification, and drafts Section 79(3)(b) / Section 63 BSA legal documents —
            with every AI output held as unverified until an officer confirms it.
          </p>
        </Card>

        <Card dashed className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined" aria-hidden="true">engineering</span>
            {t.about_engineeringPrinciple}
          </span>
          <ul className="list-disc pl-gutter-lg text-body-sm flex flex-col gap-gutter-xs">
            <li>Local rule-based engine runs offline-first; an optional LLM layer only adds confidence, never a hard dependency.</li>
            <li>Every AI finding renders dashed with an "AI-Suggested · Unverified" badge until an officer action confirms it.</li>
            <li>No system in this prototype auto-submits anything to NCRP, Sahyog, or any external portal — drafts only, officer-signed.</li>
            <li>Degraded modes (LLM unreachable, backend unreachable) are surfaced honestly in the UI, never silently masked.</li>
            <li>The Section 63 BSA certificate is drafted in its real two-part Schedule format (Part A declarant + Part B expert, each separately signed) — not a single merged signature block.</li>
            <li>The audit log is hash-chained and file-persisted, not an in-memory list — tampering or restart data-loss is detectable, not just assumed away (see Audit Log page).</li>
            <li>Role checks (e.g. "only a nodal officer may change scoring weights") are enforced server-side, not only hidden/disabled in the UI.</li>
            <li>Website evidence capture is bounded and read-only (DNS + HTTP headers + TLS metadata only) — it never renders, browses, or screenshots a suspect site automatically.</li>
          </ul>
        </Card>

        <Card className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg">{t.about_docs}</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            {DOCS.map((d) => (
              <div key={d.id} className="rounded border border-outline-variant p-gutter-sm flex flex-col gap-1">
                <Badge variant="neutral">{d.id}</Badge>
                <span className="font-label text-label-md">{d.name}</span>
                <span className="text-body-sm text-on-surface-variant">{d.desc}</span>
                <span className="font-mono text-mono-sm text-on-surface-variant">{d.file}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg">{t.about_competitors}</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {COMPETITORS.map((c) => (
              <div key={c.name} className="rounded border border-outline-variant p-gutter-sm">
                <span className="font-label text-label-md">{c.name}</span>
                <p className="text-body-sm text-on-surface-variant">{c.note}</p>
              </div>
            ))}
          </div>
        </Card>
      </PageTransition>
    </Layout>
  );
}
