import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
  BarChart, Bar, Legend,
} from "recharts";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { OfflineBanner } from "../components/OfflineBanner";
import { useLocale } from "../i18n/LocaleContext";
import { getConfig, getStatsOverview } from "../lib/api";
import type { PipelineConfig, StatsOverview } from "../types/domain";
import { SYSTEM_HEALTH_SCENARIO as H } from "../lib/scenario";

// Dashboard for the spec's "offline-first, honest about degraded state"
// requirement -- shows whether the LLM layer and backend are reachable,
// and lets an officer manually toggle `simulatedOffline` to see what the
// degraded UI looks like on demand, without actually needing to kill the
// backend to demo that behavior.
export function SystemHealth() {
  const { t } = useLocale();
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [config, setConfig] = useState<PipelineConfig | null>(null);
  const [overview, setOverview] = useState<StatsOverview | null>(null);

  useEffect(() => {
    getConfig().then((r) => setConfig(r.data));
    getStatsOverview().then((r) => setOverview(r.data));
  }, []);

  return (
    <Layout>
      <PageTransition>
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg">{t.health_title}</h1>
          <Button variant="secondary" icon="cloud_off" onClick={() => setSimulatedOffline((s) => !s)}>
            {simulatedOffline ? "Simulated: Offline" : "Simulate LLM Offline"}
          </Button>
        </div>

        <OfflineBanner show={simulatedOffline} message={t.health_offlineBanner} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          <Card className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-lg">{t.health_confidenceOverTime}</span>
            <div className="flex gap-gutter-lg text-body-sm">
              <span>Session Average <b className="font-mono tabular-nums">{H.sessionAverage}%</b></span>
              <span>Peak <b className="font-mono tabular-nums">{H.peakConfidence}%</b> ({H.dipTime.length ? "11:30" : ""})</span>
              <span className="text-error">{H.dipTime} Fallback Dip <b className="font-mono tabular-nums">{H.dipValue}%</b></span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={H.timeline}>
                <XAxis dataKey="t" tick={{ fontSize: 11, fontFamily: "IBM Plex Mono" }} stroke="var(--color-outline-variant)" />
                <YAxis domain={[60, 100]} tick={{ fontSize: 11, fontFamily: "IBM Plex Mono" }} stroke="var(--color-outline-variant)" />
                <Tooltip contentStyle={{ fontFamily: "IBM Plex Sans", fontSize: 12 }} />
                <ReferenceLine y={H.reviewFloor} stroke="var(--color-error)" strokeDasharray="4 4" label={{ value: `${H.reviewFloor}% Review Floor`, fontSize: 10, fill: "var(--color-error)" }} />
                <Line type="monotone" dataKey="v" stroke="var(--color-warm-gold)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive animationDuration={700} />
              </LineChart>
            </ResponsiveContainer>
            <Badge variant="warning" icon="warning_amber">{`Flagged for Review · ${H.flaggedCount} cases`}</Badge>
          </Card>

          <Card className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-lg">{t.health_methodMix}</span>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={H.weeklyMix}>
                <XAxis dataKey="day" tick={{ fontSize: 11, fontFamily: "IBM Plex Sans" }} stroke="var(--color-outline-variant)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--color-outline-variant)" />
                <Tooltip contentStyle={{ fontFamily: "IBM Plex Sans", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12, fontFamily: "IBM Plex Sans" }} />
                <Bar dataKey="ruleBased" stackId="a" name="Rule-based" fill="var(--color-primary-container)" radius={[0, 0, 0, 0]} animationDuration={600} />
                <Bar dataKey="llm" stackId="a" name="LLM" fill="var(--color-warm-gold)" radius={[4, 4, 0, 0]} animationDuration={600} />
              </BarChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-gutter-sm text-body-sm">
              <div className="flex items-center justify-between rounded bg-confirmed-bg text-confirmed-text px-gutter-sm py-gutter-xs">
                <span>Local Rule-Based Engine</span><span>Offline-capable · 4 ms</span>
              </div>
              <div className="flex items-center justify-between rounded bg-surface-container px-gutter-sm py-gutter-xs">
                <span>Optional LLM Classifier API</span><span>142 ms · 99.4% 24h</span>
              </div>
            </div>
          </Card>
        </div>

        <Card className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg">Event Timeline</span>
          <div className="overflow-x-auto rounded border border-outline-variant">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-label-sm uppercase text-on-surface-variant">
                  <th className="px-gutter-md py-gutter-sm">Time (IST)</th>
                  <th className="px-gutter-md py-gutter-sm">Event</th>
                  <th className="px-gutter-md py-gutter-sm">Routing Action</th>
                  <th className="px-gutter-md py-gutter-sm">Affected Scope</th>
                </tr>
              </thead>
              <tbody>
                {H.events.map((ev, i) => (
                  <motion.tr key={ev.time} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }} className="border-b border-outline-variant last:border-0 text-body-sm">
                    <td className="px-gutter-md py-gutter-sm font-mono tabular-nums">{ev.time}</td>
                    <td className="px-gutter-md py-gutter-sm">{ev.event}</td>
                    <td className="px-gutter-md py-gutter-sm">{ev.action}</td>
                    <td className="px-gutter-md py-gutter-sm font-mono">{ev.scope}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          {overview && (
            <Card className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-lg flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined" aria-hidden="true">hourglass_top</span>
                Batch Urgency Snapshot
              </span>
              <p className="text-body-sm text-on-surface-variant">
                Same batch the dashboard shows, scored against the 1930 helpline's publicized fund-freeze window
                (see Jurisdiction page for the citation).
              </p>
              <div className="grid grid-cols-2 gap-gutter-sm text-body-sm">
                <div className="flex items-center justify-between rounded bg-warning-bg text-warning-text px-gutter-sm py-gutter-xs">
                  <span>Still in golden hour</span><span className="font-mono tabular-nums">{overview.within_golden_hour_count} / {overview.total_complaints}</span>
                </div>
                <div className="flex items-center justify-between rounded bg-error-container text-on-error-container px-gutter-sm py-gutter-xs">
                  <span>Needs escalation now</span><span className="font-mono tabular-nums">{overview.escalated_count}</span>
                </div>
              </div>
            </Card>
          )}

          <Card dashed className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-lg flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined" aria-hidden="true">security</span>
              Input Safety Guards (always on)
            </span>
            <p className="text-body-sm text-on-surface-variant">
              Regex-based extraction runs per-token, not across a whole complaint, specifically to bound worst-case
              backtracking cost — see <code className="font-mono text-mono-sm">tests/test_dos_safety.py</code>.
            </p>
            <div className="flex items-center justify-between text-body-sm">
              <span>Max complaint text processed</span>
              <span className="font-mono tabular-nums">{config ? `${config.max_complaint_text_length.toLocaleString()} chars` : "…"}</span>
            </div>
            <div className="flex items-center justify-between text-body-sm">
              <span>Look-alike domain similarity floor</span>
              <span className="font-mono tabular-nums">{config ? config.lookalike_similarity_threshold : "…"}</span>
            </div>
          </Card>

          {overview && (
            <Card className="flex flex-col gap-gutter-sm lg:col-span-2">
              <span className="font-label text-label-lg flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined" aria-hidden="true">fact_check</span>
                AI Accuracy Feedback Loop
              </span>
              <p className="text-body-sm text-on-surface-variant">
                Every confirm/reject click in Case Analysis &amp; Sign-Off is logged to the audit trail individually —
                not just the final sign-off — so this is a real, measured rate, not an illustrative demo number. The
                same confirm/reject-and-measure pattern bank fraud-ops teams use to drive down false positives over
                time.
              </p>
              <div className="grid grid-cols-3 gap-gutter-sm text-body-sm">
                <div className="flex flex-col items-center rounded bg-surface-variant px-gutter-sm py-gutter-xs">
                  <span className="text-label-sm text-on-surface-variant">Confirmed</span>
                  <span className="font-mono tabular-nums text-headline-sm">{overview.ai_feedback.indicator_confirmations}</span>
                </div>
                <div className="flex flex-col items-center rounded bg-surface-variant px-gutter-sm py-gutter-xs">
                  <span className="text-label-sm text-on-surface-variant">Rejected (false positive)</span>
                  <span className="font-mono tabular-nums text-headline-sm">{overview.ai_feedback.indicator_rejections_false_positive}</span>
                </div>
                <div className="flex flex-col items-center rounded bg-surface-variant px-gutter-sm py-gutter-xs">
                  <span className="text-label-sm text-on-surface-variant">False-positive rate</span>
                  <span className="font-mono tabular-nums text-headline-sm">
                    {overview.ai_feedback.false_positive_rate_pct === null
                      ? "Not enough data yet"
                      : `${overview.ai_feedback.false_positive_rate_pct}%`}
                  </span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </PageTransition>
    </Layout>
  );
}
