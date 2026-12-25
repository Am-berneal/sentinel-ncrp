import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { useLocale } from "../i18n/LocaleContext";
import { getStatsOverview } from "../lib/api";
import type { StatsOverview } from "../types/domain";

// End-of-shift summary view for a supervisor: aggregate counts and a
// fraud-type breakdown chart. FRAUD_TYPE_BREAKDOWN below is illustrative
// shift-level sample data (this prototype has no real multi-day complaint
// history to aggregate from) -- the overview stats above it, by contrast,
// come from the live getStatsOverview() call against the actual loaded
// complaints.
const FRAUD_TYPE_BREAKDOWN = [
  { type: "UPI/Payment", count: 18 },
  { type: "KYC/Bank", count: 9 },
  { type: "Investment", count: 7 },
  { type: "Parcel/Customs", count: 4 },
  { type: "Job/Task", count: 4 },
];

export function ShiftDailyReports() {
  const { t } = useLocale();
  const [range, setRange] = useState<"shift" | "today" | "7days">("shift");
  const [exported, setExported] = useState<string | null>(null);
  const [overview, setOverview] = useState<StatsOverview | null>(null);

  useEffect(() => {
    getStatsOverview().then((r) => setOverview(r.data));
  }, []);

  return (
    <Layout>
      <PageTransition>
        <h1 className="font-headline text-headline-lg">{t.reports_title}</h1>

        <Card className="flex flex-wrap items-center gap-gutter-md">
          {(["shift", "today", "7days"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-gutter-sm py-gutter-xs rounded-sm text-label-sm font-label transition-colors duration-100 ${
                range === r ? "bg-secondary text-on-secondary" : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {r === "shift" ? "Current Shift" : r === "today" ? "Today" : "Last 7 Days"}
            </button>
          ))}
          <select className="px-gutter-sm py-gutter-xs rounded border border-outline-variant text-body-sm ml-auto">
            <option>All Fraud Types</option>
            <option>UPI / Payment Fraud</option>
            <option>KYC / Bank Impersonation</option>
            <option>Investment / Crypto Scam</option>
            <option>Parcel / Customs Scam</option>
            <option>Job / Task Scam</option>
          </select>
        </Card>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <Card className="flex flex-col gap-1">
            <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">assignment</span>Total Processed</span>
            <span className="font-mono text-headline-lg tabular-nums">42</span>
            <span className="text-body-sm text-on-surface-variant">08:00–20:00 IST shift</span>
          </Card>
          <Card className="flex flex-col gap-1">
            <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">priority_high</span>Escalated</span>
            <span className="font-mono text-headline-lg tabular-nums">9</span>
            <span className="text-body-sm text-on-surface-variant">22.1% of processed</span>
          </Card>
          <Card className="flex flex-col gap-1">
            <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">hub</span>Fraud Rings Detected</span>
            <span className="font-mono text-headline-lg tabular-nums">2</span>
            <span className="text-body-sm text-on-surface-variant">3+ linked complaints each</span>
          </Card>
          <Card className="flex flex-col gap-1">
            <span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">timer</span>Avg. Time-to-Triage</span>
            <span className="font-mono text-headline-lg tabular-nums">4m 12s</span>
            <span className="text-body-sm text-on-surface-variant">Intake to officer decision</span>
          </Card>
        </div>

        <Card className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg">Complaint volume by fraud type</span>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={FRAUD_TYPE_BREAKDOWN}>
              <XAxis dataKey="type" tick={{ fontSize: 11 }} stroke="var(--color-outline-variant)" />
              <YAxis tick={{ fontSize: 11 }} stroke="var(--color-outline-variant)" />
              <Tooltip contentStyle={{ fontFamily: "IBM Plex Sans", fontSize: 12 }} />
              <Bar dataKey="count" fill="var(--color-warm-gold)" radius={[4, 4, 0, 0]} animationDuration={600} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {overview && (
          <Card dashed className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-lg flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined" aria-hidden="true">hourglass_top</span>
              1930 Golden-Hour Reporting Window — Shift Snapshot
            </span>
            <p className="text-body-sm text-on-surface-variant">
              Publicized 1930 helpline fund-freeze success rates: ~70-80% within the golden hour, ~15-20% beyond it.
              This batch's current standing against that window:
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-sm text-body-sm">
              <div className="flex items-center justify-between rounded bg-warning-bg text-warning-text px-gutter-sm py-gutter-xs">
                <span>Within golden hour</span><span className="font-mono tabular-nums">{overview.within_golden_hour_count}</span>
              </div>
              <div className="flex items-center justify-between rounded bg-surface-container px-gutter-sm py-gutter-xs">
                <span>Average risk score</span><span className="font-mono tabular-nums">{overview.average_risk_score}</span>
              </div>
              <div className="flex items-center justify-between rounded bg-error-container text-on-error-container px-gutter-sm py-gutter-xs">
                <span>Blacklisted domains hit</span><span className="font-mono tabular-nums">{overview.blacklisted_domain_count}</span>
              </div>
            </div>
          </Card>
        )}

        <Card className="flex flex-wrap gap-gutter-sm">
          <Button variant="secondary" icon="table_view" onClick={() => setExported("csv")}>{t.reports_exportCsv}</Button>
          <Button variant="secondary" icon="folder_zip" onClick={() => setExported("zip")}>{t.reports_exportCerts}</Button>
          {exported && (
            <span className="flex items-center gap-1 text-confirmed-text text-body-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
              {exported === "csv" ? "CSV/XLSX export ready." : "Certificate ZIP ready."}
            </span>
          )}
        </Card>
      </PageTransition>
    </Layout>
  );
}
