import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Table, type Column } from "../components/Table";
import { EmptyState } from "../components/EmptyState";
import { OfflineBanner } from "../components/OfflineBanner";
import { useLocale } from "../i18n/LocaleContext";
import { useSession } from "../lib/session";
import { getConfig, updateWeight, getBlacklist } from "../lib/api";
import type { PipelineConfig } from "../types/domain";

// Nodal-officer-only control panel: lets the Cyber Crime Wing retune each
// risk-scoring red flag's weight (the spec's "configurable rules-based
// scoring" requirement) and manage the blacklist table. The edit UI is
// hidden/disabled here for a non-nodal officer, but that's a UX nicety,
// not the real access control -- the actual enforcement is server-side in
// api/main.py's `_require_role`, which rejects the API call outright for
// any other role even if someone bypasses this page entirely.
const FLAG_LABELS: Record<string, string> = {
  crypto_only_payment: "Crypto-only payment requested",
  gift_card_request: "Gift card / voucher requested",
  personal_account_for_business_claim: "Personal account for a claimed business",
  anonymous_fund_transfer: "Anonymous fund transfer, no linked entity",
  multiple_unrelated_payment_ids: "Multiple unrelated payment IDs",
  payment_domain_mismatch: "Payment ID doesn't match claimed domain",
  urgent_payment_demand: "Urgent/time-pressure payment demand",
  remote_access_app_requested: "Remote-access app requested",
};

type Status = "trusted" | "reported" | "blacklisted";

interface Entry {
  domain: string;
  status: Status;
  source: string;
  reason: string;
}

const STATUS_BADGE: Record<Status, "officer-confirmed" | "warning" | "escalate"> = {
  trusted: "officer-confirmed",
  reported: "warning",
  blacklisted: "escalate",
};

export function AdminSettings() {
  const { t } = useLocale();
  const { officer } = useSession();
  const canEdit = officer?.role === "nodal_officer";
  // This table previously seeded itself from a hand-written array that
  // didn't match fixtures/blacklist_seed.csv at all -- a domain that was
  // never in the real table ("investquick-returns.com"), a real
  // blacklisted domain missing entirely, and a status, date, and officer
  // name invented for each row. Now fetched from /api/blacklist, which
  // reads the same file blacklist_check.py actually scores every
  // complaint's domains against.
  const [entries, setEntries] = useState<Entry[]>([]);
  const [blacklistDegraded, setBlacklistDegraded] = useState(false);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [showForm, setShowForm] = useState(false);
  const [newDomain, setNewDomain] = useState("");
  const [newStatus, setNewStatus] = useState<Status>("reported");
  const [config, setConfig] = useState<PipelineConfig | null>(null);
  const [savedFlag, setSavedFlag] = useState<string | null>(null);

  useEffect(() => {
    getConfig().then((r) => setConfig(r.data));
    getBlacklist().then((r) => {
      setEntries(r.data);
      setBlacklistDegraded(r.degraded);
    });
  }, []);

  async function handleWeightChange(flag: string, weight: number) {
    setConfig((prev) => prev && {
      ...prev,
      red_flag_weights: { ...prev.red_flag_weights, [flag]: weight },
      red_flag_weight_total: Object.values({ ...prev.red_flag_weights, [flag]: weight }).reduce((a, b) => a + b, 0),
    });
    const r = await updateWeight(flag, weight, officer?.role ?? "");
    setConfig((prev) => prev && { ...prev, red_flag_weights: r.data.red_flag_weights });
    setSavedFlag(flag);
    setTimeout(() => setSavedFlag(null), 1200);
  }

  const filtered = filter === "all" ? entries : entries.filter((e) => e.status === filter);

  const counts = {
    total: entries.length,
    trusted: entries.filter((e) => e.status === "trusted").length,
    reported: entries.filter((e) => e.status === "reported").length,
    blacklisted: entries.filter((e) => e.status === "blacklisted").length,
  };

  const columns: Column<Entry>[] = [
    { key: "domain", header: "Domain", mono: true, render: (r) => r.domain },
    { key: "status", header: "Status", render: (r) => <Badge variant={STATUS_BADGE[r.status]}>{r.status}</Badge> },
    { key: "source", header: "Source", render: (r) => r.source },
    { key: "reason", header: "Reason", render: (r) => <span className="text-on-surface-variant">{r.reason}</span> },
    {
      key: "edit",
      header: "Edit Controls",
      render: () =>
        canEdit ? (
          <Button variant="ghost" icon="edit" className="!px-gutter-xs !py-[2px]" />
        ) : (
          <span className="material-symbols-outlined text-outline" aria-hidden="true">lock</span>
        ),
    },
  ];

  function addEntry() {
    if (!newDomain.trim()) return;
    // Session-local only: there's no write-back endpoint (no database
    // behind this prototype), so this addition doesn't persist past a
    // backend restart -- an acknowledged limitation (see /api/blacklist's
    // docstring and UNTESTED_CONDITIONS.md), not silently pretended away.
    setEntries((prev) => [
      { domain: newDomain.trim(), status: newStatus, source: `Added by ${officer?.id ?? "officer"} this session`, reason: "Not yet persisted — session-local only" },
      ...prev,
    ]);
    setNewDomain("");
    setShowForm(false);
  }

  return (
    <Layout>
      <PageTransition>
        <OfflineBanner show={blacklistDegraded} message="Backend unreachable — showing a locally cached copy of the blacklist table, not the live file." />
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg">{t.admin_title}</h1>
          <Badge variant={canEdit ? "officer-confirmed" : "neutral"} icon={canEdit ? "verified_user" : "lock"}>
            {canEdit ? t.login_role_nodal : t.login_role_io}
          </Badge>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">dns</span>Total Indexed</span><span className="font-mono text-headline-md tabular-nums">{counts.total}</span></Card>
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>Trusted</span><span className="font-mono text-headline-md tabular-nums">{counts.trusted}</span></Card>
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">flag</span>Reported</span><span className="font-mono text-headline-md tabular-nums">{counts.reported}</span></Card>
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant flex items-center gap-1"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">gpp_bad</span>Blacklisted</span><span className="font-mono text-headline-md tabular-nums">{counts.blacklisted}</span></Card>
        </div>

        {config && (
          <Card className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between flex-wrap gap-gutter-sm">
              <span className="font-label text-label-lg flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined" aria-hidden="true">tune</span>
                Risk-Scoring Configuration
              </span>
              <Badge variant={config.red_flag_weight_total === 100 ? "officer-confirmed" : "warning"} icon="calculate">
                Weight pool: {config.red_flag_weight_total} / 100
              </Badge>
            </div>
            <p className="text-body-sm text-on-surface-variant">
              Per spec: "the scoring methodology should be configurable by the Cyber Crime Wing" — these are the
              live weights <code className="font-mono text-mono-sm">risk_scoring.py</code> applies to every complaint. A change here
              takes effect on the next complaint scored, in this session only (resets to file defaults on backend restart).
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
              {Object.entries(config.red_flag_weights).map(([flag, weight]) => (
                <div key={flag} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-body-sm">
                    <span>{FLAG_LABELS[flag] ?? flag}</span>
                    <span className="font-mono tabular-nums flex items-center gap-1">
                      {weight} pts
                      <AnimatePresence>
                        {savedFlag === flag && (
                          <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="material-symbols-outlined text-[14px] text-confirmed-text">
                            check
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={weight}
                    disabled={!canEdit}
                    onChange={(e) => handleWeightChange(flag, Number(e.target.value))}
                    className="w-full accent-[var(--color-warm-gold)] disabled:opacity-50"
                  />
                </div>
              ))}
            </div>
            <p className="text-body-sm text-on-surface-variant pt-gutter-xs border-t border-outline-variant">
              Look-alike domain similarity threshold: <span className="font-mono">{config.lookalike_similarity_threshold}</span> ·
              {" "}Max complaint text length processed: <span className="font-mono">{config.max_complaint_text_length.toLocaleString()}</span> chars
            </p>
          </Card>
        )}

        <div className="flex items-center justify-between flex-wrap gap-gutter-sm">
          <div className="flex gap-gutter-xs">
            {(["all", "trusted", "reported", "blacklisted"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-gutter-sm py-gutter-xs rounded-sm text-label-sm font-label transition-colors duration-100 ${
                  filter === f ? "bg-secondary text-on-secondary" : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <Button
            icon={canEdit ? "add" : "lock"}
            disabled={!canEdit}
            onClick={() => setShowForm((s) => !s)}
          >
            {t.admin_addEntry}
          </Button>
        </div>

        <AnimatePresence>
          {showForm && canEdit && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <Card className="flex flex-wrap items-end gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <label className="text-label-sm">Domain</label>
                  <input value={newDomain} onChange={(e) => setNewDomain(e.target.value)} className="px-gutter-sm py-gutter-xs rounded border border-outline-variant font-mono text-mono-sm" placeholder="example.com" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-label-sm">Status</label>
                  <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as Status)} className="px-gutter-sm py-gutter-xs rounded border border-outline-variant text-body-sm">
                    <option value="blacklisted">Blacklisted</option>
                    <option value="reported">Reported</option>
                    <option value="trusted">Trusted</option>
                  </select>
                </div>
                <Button variant="secondary" icon="close" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button icon="check" onClick={addEntry}>Save Entry</Button>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {filtered.length === 0 ? (
          <EmptyState icon="search_off" title="No entries match this filter." />
        ) : (
          <Table columns={columns} rows={filtered} getRowKey={(r) => r.domain} />
        )}
      </PageTransition>
    </Layout>
  );
}
