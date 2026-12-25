import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { GoldenHourBadge } from "../components/GoldenHourBadge";
import { LoadingState } from "../components/LoadingState";
import { useLocale } from "../i18n/LocaleContext";
import { getComplaint, getConfig } from "../lib/api";
import type { Complaint, PipelineConfig } from "../types/domain";
import { PRIMARY_CASE, RISK_FLAGS_DETAIL } from "../lib/scenario";

// The core "case file" screen for one complaint: verbatim source text,
// extracted indicators, risk score/red flags, AI fraud-type classification
// (with the self-critique panel below it), jurisdiction flag, and the
// entry points into the two downstream workflows -- generating the Section
// 63 BSA certificate and capturing website evidence. Everything AI-derived
// here renders with the dashed "AI-Suggested · Unverified" treatment until
// an officer acts on it via Case Analysis Sign-Off.
export function ComplaintDetail() {
  const { id = PRIMARY_CASE.id } = useParams();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [config, setConfig] = useState<PipelineConfig | null>(null);
  const [critiqueOpen, setCritiqueOpen] = useState(false);

  useEffect(() => {
    getComplaint(id).then((r) => setComplaint(r.data));
    getConfig().then((r) => setConfig(r.data));
  }, [id]);

  if (!complaint) return <Layout><LoadingState label="Loading complaint…" /></Layout>;

  const isPrimary = complaint.id === PRIMARY_CASE.id;
  const flags = isPrimary ? RISK_FLAGS_DETAIL : complaint.risk.red_flags.filter((f) => f.present).map((f) => ({ label: f.flag.replace(/_/g, " "), points: f.weight }));

  return (
    <Layout>
      <PageTransition>
        <div className="flex items-center gap-gutter-sm">
          <Button variant="icon" icon="arrow_back" onClick={() => navigate("/dashboard")} aria-label="Back" />
          <h1 className="font-headline text-headline-lg font-mono tabular-nums">{complaint.id}</h1>
          <Badge variant={complaint.triage_state === "escalate_now" ? "escalate" : "gold"}>
            {complaint.triage_state === "escalate_now" ? `${t.triage_escalateNow} · ${complaint.risk.score}/100` : complaint.triage_state}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          <Card className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm text-on-surface-variant">
              <span className="material-symbols-outlined" aria-hidden="true">article</span>
              <span className="font-label text-label-lg">{t.detail_verbatimSource}</span>
            </div>
            <p className="font-mono text-mono-md whitespace-pre-wrap leading-relaxed bg-surface-container-low rounded p-gutter-md">
              {complaint.raw_text}
            </p>
            <div className="flex flex-wrap gap-gutter-md text-body-sm text-on-surface-variant">
              <span>Filed: {complaint.filed_at}</span>
              <span>District: {complaint.complainant_state}</span>
            </div>
            <div className="text-body-sm text-on-surface-variant font-mono">
              Source SHA-256 {PRIMARY_CASE.sourceHash.slice(0, 16)}...{PRIMARY_CASE.sourceHash.slice(-8)}
            </div>
            <GoldenHourBadge status={complaint.golden_hour} />
          </Card>

          <div className="flex flex-col gap-gutter-lg">
            <Card dashed className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg">1. {t.detail_extractedIndicators}</span>
                <Badge variant="ai-suggested" icon="auto_awesome">{t.triage_aiSuggested}</Badge>
              </div>
              <div className="flex flex-wrap gap-gutter-xs">
                {complaint.indicators.upi_ids.map((v) => <Badge key={v} variant="neutral">UPI · {v}</Badge>)}
                {complaint.indicators.bank_accounts.length > 0 && <Badge variant="neutral">BANK · {complaint.indicators.bank_accounts.join(", ")}</Badge>}
                {complaint.indicators.domains.map((v) => <Badge key={v} variant="neutral">DOMAIN · {v}</Badge>)}
                {complaint.indicators.phone_numbers.map((v) => <Badge key={v} variant="neutral">PHONE · +91 {v}</Badge>)}
                {complaint.indicators.social_handles.map((v) => <Badge key={v} variant="neutral">{v}</Badge>)}
              </div>
            </Card>

            <Card className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-lg">2. {t.detail_riskAssessment}</span>
              <div className="flex items-center gap-gutter-sm">
                <span className="font-mono text-display-md tabular-nums">{complaint.risk.score}</span>
                <span className="text-on-surface-variant">/ 100</span>
                {complaint.risk.score >= 80 && <Badge variant="escalate">{t.triage_escalateNow}</Badge>}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                {flags.map((f, i) => (
                  <motion.div
                    key={f.label}
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "100%" }}
                    transition={{ duration: 0.3, delay: i * 0.08 }}
                    className="flex items-center justify-between text-body-sm"
                  >
                    <span>{f.label}</span>
                    <span className="font-mono tabular-nums text-gold-text">+{f.points} pts</span>
                  </motion.div>
                ))}
              </div>
              {config && (
                <p className="text-body-sm text-on-surface-variant pt-gutter-xs border-t border-outline-variant">
                  Weights are Cyber Crime Wing-configurable (spec requirement) — current total weight pool: {config.red_flag_weight_total}/100.{" "}
                  <Link to="/admin" className="text-gold-text hover:underline">View / adjust in Admin Settings</Link>
                </p>
              )}
            </Card>

            <Card dashed className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg">3. {t.detail_classification}</span>
                <Badge variant="ai-suggested" icon="auto_awesome">AI-Suggested · Awaiting Officer Decision</Badge>
              </div>
              <div className="grid grid-cols-3 gap-gutter-md text-body-sm">
                <div><div className="text-on-surface-variant">Assigned Category</div><div className="font-label">{complaint.classification.fraud_type}</div></div>
                <div><div className="text-on-surface-variant">Confidence</div><div className="font-mono tabular-nums">{Math.round(complaint.classification.confidence * 100)}%</div></div>
                <div><div className="text-on-surface-variant">Method</div><div className="font-label">{complaint.classification.method === "llm" ? "LLM-Based" : "Rule-Based"}</div></div>
              </div>
              <div className="flex gap-gutter-sm pt-gutter-xs">
                <Button variant="secondary" icon="verified" onClick={() => navigate(`/case-analysis/${complaint.id}`)}>{t.detail_confirmIndicator}</Button>
                <Button variant="ghost" icon="edit_note" onClick={() => navigate(`/case-analysis/${complaint.id}`)}>{t.detail_overrideClassification}</Button>
              </div>
            </Card>

            <Card className="flex flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={() => setCritiqueOpen((o) => !o)}
                className="flex items-center justify-between w-full text-left"
              >
                <span className="flex items-center gap-gutter-sm font-label text-label-lg">
                  <span className="material-symbols-outlined" aria-hidden="true">psychology_alt</span>
                  {t.detail_selfCritique}
                </span>
                <motion.span animate={{ rotate: critiqueOpen ? 180 : 0 }} className="material-symbols-outlined" aria-hidden="true">
                  expand_more
                </motion.span>
              </button>
              <AnimatePresence>
                {critiqueOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    className="overflow-hidden flex flex-col gap-gutter-xs text-body-sm"
                  >
                    {complaint.self_critique.concerns.length === 0 ? (
                      <p className="text-on-surface-variant">{complaint.self_critique.note}</p>
                    ) : (
                      <>
                        <ul className="list-disc list-inside text-on-surface-variant">
                          {complaint.self_critique.concerns.map((c) => <li key={c}>{c}</li>)}
                        </ul>
                        <p className="text-on-surface-variant italic">{complaint.self_critique.note}</p>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>

            <Card className="flex items-center justify-between">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-warm-gold" aria-hidden="true">map</span>
                <span className="font-label text-label-md">{t.detail_jurisdictionFlag}</span>
              </div>
              <Link to="/jurisdiction" className="text-gold-text hover:underline text-body-sm flex items-center gap-1">
                {complaint.jurisdiction.crosses_state_line ? "Crosses state line" : "No crossing"}
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
              </Link>
            </Card>

            <Button icon="gavel" onClick={() => navigate(`/certificates/${complaint.id}`)}>{t.detail_generateCertificate}</Button>
            <Button variant="secondary" icon="travel_explore" onClick={() => navigate(`/evidence-capture/${complaint.id}`)}>
              Capture Website Evidence
            </Button>
          </div>
        </div>
      </PageTransition>
    </Layout>
  );
}
