import { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Table, type Column } from "../components/Table";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { useLocale } from "../i18n/LocaleContext";
import { getAuditLog, getAuditLogIntegrity } from "../lib/api";
import type { AuditLogEntry } from "../types/domain";

// Every officer action (sign-off, weight change, classification override,
// etc.) that writes to the backend's hash-chained log (persistence.py)
// shows up here, newest first, filterable by officer/action type. The
// integrity badge at the top calls getAuditLogIntegrity -> the backend's
// /api/audit-log/integrity endpoint, which actually re-walks the whole
// hash chain and reports the first entry where it breaks -- this is a real
// tamper check, not a decorative "verified" icon.
const ACTION_TYPES = [
  "Evidence Certificate / Takedown Sign-Off",
  "AI Classification Override",
  "AI Indicator Confirmation / Escalation",
  "Domain Blacklist / Whitelist Change",
  "Website Evidence Attachment",
];

export function AuditLog() {
  const { t } = useLocale();
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [officerFilter, setOfficerFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [integrity, setIntegrity] = useState<{ intact: boolean; total_entries: number; broken_at_index: number | null } | null>(null);

  useEffect(() => {
    getAuditLog().then((r) => setEntries(r.data));
    getAuditLogIntegrity().then((r) => setIntegrity(r.data));
  }, []);

  const officers = Array.from(new Set(entries.map((e) => e.officer.name)));
  const filtered = entries.filter(
    (e) => (officerFilter === "all" || e.officer.name === officerFilter) &&
      (actionFilter === "all" || e.action.includes(actionFilter)),
  );

  const cols: Column<AuditLogEntry>[] = [
    { key: "timestamp", header: "Timestamp (IST)", mono: true, render: (r) => r.timestamp.replace("T", " ").replace("+05:30", "") },
    { key: "officer", header: "Officer & Role", render: (r) => (
      <div className="flex flex-col">
        <span>{r.officer.name}</span>
        <span className="text-body-sm text-on-surface-variant">{r.officer.role === "investigating_officer" ? t.login_role_io : t.login_role_nodal}</span>
      </div>
    ) },
    { key: "action", header: "Action Taken", render: (r) => r.action },
    { key: "record", header: "Affected Record", mono: true, render: (r) => r.complaint_id ?? "—" },
  ];

  return (
    <Layout>
      <PageTransition>
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined" aria-hidden="true">receipt_long</span>
            {t.audit_title}
          </h1>
          {integrity && (
            <Badge variant={integrity.intact ? "officer-confirmed" : "escalate"} icon={integrity.intact ? "verified" : "gpp_bad"}>
              {integrity.intact
                ? `Hash-chain intact · ${integrity.total_entries} ${integrity.total_entries === 1 ? "entry" : "entries"}`
                : `Tampering detected at entry ${integrity.broken_at_index}`}
            </Badge>
          )}
        </div>
        <p className="text-body-sm text-on-surface-variant -mt-gutter-sm">
          Every entry below is chained to the hash of the one before it (see <code className="font-mono text-mono-sm">persistence.py</code>) and
          written to a local file, so it survives a restart and any edit, reorder, or deletion is detectable — not just a plain in-memory list.
        </p>

        <Card className="flex flex-wrap items-center gap-gutter-md">
          <select value={officerFilter} onChange={(e) => setOfficerFilter(e.target.value)} className="px-gutter-sm py-gutter-xs rounded border border-outline-variant text-body-sm">
            <option value="all">All Officers</option>
            {officers.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="px-gutter-sm py-gutter-xs rounded border border-outline-variant text-body-sm">
            <option value="all">All Action Types</option>
            {ACTION_TYPES.map((a) => <option key={a} value={a.split(" ")[0]}>{a}</option>)}
          </select>
          <Button variant="ghost" icon="filter_alt_off" onClick={() => { setOfficerFilter("all"); setActionFilter("all"); }}>
            Clear Filters
          </Button>
        </Card>

        {filtered.length === 0 ? (
          <EmptyState icon="receipt_long" title="No audit entries match these filters." />
        ) : (
          <Table columns={cols} rows={filtered} getRowKey={(r, i) => `${r.timestamp}-${i}`} />
        )}
      </PageTransition>
    </Layout>
  );
}
