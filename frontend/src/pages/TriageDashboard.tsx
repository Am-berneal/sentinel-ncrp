import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { OfflineBanner } from "../components/OfflineBanner";
import { EmptyState } from "../components/EmptyState";
import { ToastStack, useDemoToasts } from "../components/Toast";
import { GoldenHourBadge } from "../components/GoldenHourBadge";
import { LoadingState } from "../components/LoadingState";
import { useLocale } from "../i18n/LocaleContext";
import { getComplaints, getSystemHealth, getStatsOverview } from "../lib/api";
import type { Complaint, StatsOverview, SystemHealth, TriageState } from "../types/domain";

// Landing page after login: a three-column Kanban-style triage board
// (escalate now / queue for review / insufficient signal), driven entirely
// by each complaint's `triage_state` from the backend's risk-scoring pass.
// `loading` exists specifically so an empty column shows a spinner rather
// than "queue is clear" while data is still in flight -- that empty state
// previously could flash misleadingly before the real (non-empty) data
// had actually arrived.
const COLUMNS: { state: TriageState; accent: string }[] = [
  { state: "escalate_now", accent: "border-t-4 border-t-error" },
  { state: "queue_for_review", accent: "border-t-4 border-t-secondary" },
  { state: "insufficient_signal", accent: "border-t-4 border-t-outline" },
];

export function TriageDashboard() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [overview, setOverview] = useState<StatsOverview | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toasts, dismiss } = useDemoToasts();

  useEffect(() => {
    getComplaints().then((r) => {
      setComplaints(r.data);
      setDegraded((d) => d || r.degraded);
      setLoading(false);
    });
    getSystemHealth().then((r) => {
      setHealth(r.data);
      setDegraded((d) => d || r.degraded);
    });
    getStatsOverview().then((r) => {
      setOverview(r.data);
      setDegraded((d) => d || r.degraded);
    });
  }, []);

  const byState = (state: TriageState) => complaints.filter((c) => c.triage_state === state);

  return (
    <Layout>
      <PageTransition>
        <ToastStack toasts={toasts} onDismiss={dismiss} />
        <div className="flex items-center justify-between">
          <h1 className="font-headline text-headline-lg">{t.triage_title}</h1>
        </div>

        <OfflineBanner show={degraded} message="Backend unreachable — showing local demo data. Classification and scoring still ran, just not against the live Python service." />

        {overview && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md">
            <Card className="flex flex-col gap-1" delay={0}>
              <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">assignment</span>Total Batch</span>
              <span className="font-mono text-headline-md tabular-nums">{overview.total_complaints}</span>
            </Card>
            <Card className="flex flex-col gap-1" delay={0.04}>
              <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">priority_high</span>Escalated</span>
              <span className="font-mono text-headline-md tabular-nums text-error">{overview.escalated_count}</span>
            </Card>
            <Card className="flex flex-col gap-1" delay={0.08}>
              <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">hub</span>In a Fraud Ring</span>
              <span className="font-mono text-headline-md tabular-nums">{overview.in_fraud_ring_count}</span>
            </Card>
            <Card className="flex flex-col gap-1" delay={0.12}>
              <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">gpp_bad</span>Blacklisted Domain</span>
              <span className="font-mono text-headline-md tabular-nums">{overview.blacklisted_domain_count}</span>
            </Card>
            <Card className="flex flex-col gap-1" delay={0.16}>
              <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">hourglass_top</span>In Golden Hour</span>
              <span className="font-mono text-headline-md tabular-nums text-gold-text">{overview.within_golden_hour_count}</span>
            </Card>
          </div>
        )}

        {health && (
          <Card className="flex flex-wrap items-center gap-gutter-xl">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-warm-gold" aria-hidden="true">monitor_heart</span>
              <span className="font-label text-label-lg">{t.triage_systemHealthWidget}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-body-sm text-on-surface-variant">{t.triage_ruleVsLlm}</span>
              <span className="font-mono text-mono-md tabular-nums">
                {health.rule_based_count} / {health.llm_count}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-body-sm text-on-surface-variant">{t.triage_avgConfidence}</span>
              <span className="font-mono text-mono-md tabular-nums">{Math.round(health.average_confidence * 100)}%</span>
            </div>
            {!health.llm_available && <Badge variant="warning" icon="cloud_off">Offline fallback active</Badge>}
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
          {COLUMNS.map((col, colIdx) => {
            const items = byState(col.state);
            const label =
              col.state === "escalate_now" ? t.triage_escalateNow :
              col.state === "queue_for_review" ? t.triage_queueForReview :
              t.triage_insufficientSignal;
            return (
              <motion.div
                key={col.state}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: colIdx * 0.05 }}
                className={`flex flex-col gap-gutter-md rounded-md bg-surface-container-low p-gutter-md ${col.accent}`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-title-md">{label}</h2>
                  <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">{items.length}</span>
                </div>
                {col.state === "insufficient_signal" && (
                  <p className="text-body-sm text-on-surface-variant -mt-gutter-sm">{t.triage_insufficientSignalHint}</p>
                )}
                {loading ? (
                  <LoadingState label="Loading…" />
                ) : items.length === 0 ? (
                  <EmptyState icon="inbox" title={t.empty_queueClear} />
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    {items.map((c, i) => (
                      <Card key={c.id} interactive delay={i * 0.04} onClick={() => navigate(`/complaints/${c.id}`)} className="flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">{c.id}</span>
                          {c.classification.method === "llm" ? (
                            <Badge variant="gold" icon="auto_awesome">LLM</Badge>
                          ) : (
                            <Badge variant="neutral" icon="rule">Rule</Badge>
                          )}
                        </div>
                        <p className="text-body-sm line-clamp-2">{c.raw_text}</p>
                        <div className="flex items-center justify-between">
                          <Badge variant={c.officer_confirmed ? "officer-confirmed" : "ai-suggested"}>
                            {c.classification.fraud_type}
                          </Badge>
                          <span className="font-mono text-mono-sm tabular-nums">{Math.round(c.classification.confidence * 100)}%</span>
                        </div>
                        <div className="flex items-center justify-between flex-wrap gap-1">
                          {c.fraud_ring.length > 0 && (
                            <Badge variant="escalate" icon="hub">{t.triage_ringBadge(c.fraud_ring.length)}</Badge>
                          )}
                          <GoldenHourBadge status={c.golden_hour} compact />
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </PageTransition>
    </Layout>
  );
}
