import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { useLocale } from "../i18n/LocaleContext";
import { useSession } from "../lib/session";
import { confirmIndicator, verifyIndicator } from "../lib/api";
import { PRIMARY_CASE, INDICATORS, RISK_FLAGS_RING } from "../lib/scenario";

// Where the spec's mandatory human-in-the-loop verification step actually
// happens: an officer confirms or rejects each AI-extracted indicator one
// by one, then "signs off," which calls the real confirmIndicator API
// (writing an entry to the hash-chained audit log) before unlocking the
// legal-document certificates for this complaint.
export function CaseAnalysisSignOff() {
  const { id = PRIMARY_CASE.id } = useParams();
  const { t } = useLocale();
  const navigate = useNavigate();
  const { officer } = useSession();
  const [indicators, setIndicators] = useState(
    INDICATORS.map((ind) => ({ ...ind, confirmed: ind.verified, rejected: false })),
  );
  const [signingOff, setSigningOff] = useState(false);
  const [signOffDegraded, setSignOffDegraded] = useState(false);

  const confirmedCount = indicators.filter((i) => i.confirmed).length;
  const remaining = indicators.length - confirmedCount;

  // Every individual confirm/reject click -- not just the final sign-off
  // button -- is logged to the backend's audit trail via verifyIndicator.
  // A "reject" here is a real, measured AI false-positive, not just a UI
  // state flip: it's what /api/stats/overview's ai_feedback.false_positive_rate_pct
  // (surfaced on System Health) is computed from.
  function act(idx: number, action: "confirm" | "reject") {
    setIndicators((prev) =>
      prev.map((ind, i) =>
        i === idx ? { ...ind, confirmed: action === "confirm", rejected: action === "reject" } : ind,
      ),
    );
    const ind = indicators[idx];
    void verifyIndicator(id, ind.type, ind.value, action, officer?.id ?? "unknown-officer");
  }

  // Writes the human-verification step to the real backend audit log and
  // confirmation store -- closes a real gap found this session: this page
  // (the literal human-in-the-loop verification the spec requires) only
  // ever updated local React state and never called the backend at all,
  // so "confirming" an indicator here previously left no trace anywhere
  // once the page was left. See persistence.py/DECISIONS.md.
  async function handleSignOff() {
    setSigningOff(true);
    const r = await confirmIndicator(id, officer?.id ?? "unknown-officer");
    setSignOffDegraded(r.degraded);
    setSigningOff(false);
    navigate(`/certificates/${id}`);
  }

  return (
    <Layout>
      <PageTransition>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg font-mono tabular-nums">{id}</h1>
            <Badge variant="escalate" icon="priority_high">High Priority · {PRIMARY_CASE.riskScore}/100</Badge>
          </div>
          <Badge variant={remaining === 0 ? "officer-confirmed" : "warning"} icon="pending_actions">
            {remaining === 0 ? "IO Sign-Off Complete" : `IO Sign-Off Pending · ${confirmedCount} / ${indicators.length} confirmed`}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-gutter-md">
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant">Reported Loss</span><span className="font-mono text-headline-md tabular-nums">{PRIMARY_CASE.reportedLoss}</span></Card>
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant">Jurisdiction</span><span className="font-label text-title-md">{PRIMARY_CASE.district} CCPS</span></Card>
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant">1930 Intake</span><span className="font-mono text-title-md tabular-nums">{PRIMARY_CASE.filedAt}</span></Card>
          <Card className="flex flex-col"><span className="text-body-sm text-on-surface-variant">1930 Freeze Window</span><Badge variant="officer-confirmed">Active · Tier-1 Bank Hold</Badge></Card>
        </div>

        <Card className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm text-on-surface-variant">
            <span className="material-symbols-outlined" aria-hidden="true">description</span>
            <span className="font-label text-label-lg">NCRP Complaint Narrative & Chain-of-Custody</span>
            <Badge variant="officer-confirmed" icon="verified">Verified NCRP Intake</Badge>
          </div>
          <p className="text-body-md">{PRIMARY_CASE.narrative}</p>
          <div className="flex flex-wrap gap-gutter-lg text-body-sm text-on-surface-variant font-mono">
            <span>SHA-256 {PRIMARY_CASE.sourceHash.slice(0, 16)}...{PRIMARY_CASE.sourceHash.slice(-8)}</span>
            <span>Attached: 4 UPI receipts · 2 chat exports</span>
          </div>
        </Card>

        <Card className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-lg flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              Extracted Fraud Indicators — Human Sign-Off Required
            </span>
          </div>
          <div className="overflow-x-auto rounded border border-outline-variant">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-label-sm uppercase text-on-surface-variant">
                  <th className="px-gutter-md py-gutter-sm">Indicator Type</th>
                  <th className="px-gutter-md py-gutter-sm">Extracted Value</th>
                  <th className="px-gutter-md py-gutter-sm">AI Conf.</th>
                  <th className="px-gutter-md py-gutter-sm">Verification State</th>
                  <th className="px-gutter-md py-gutter-sm">IO Action</th>
                </tr>
              </thead>
              <tbody>
                {indicators.map((ind, i) => (
                  <motion.tr
                    key={ind.type}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b border-outline-variant last:border-0"
                  >
                    <td className="px-gutter-md py-gutter-sm text-body-sm font-label">{ind.type}</td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md">{ind.value}</td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums">{ind.confidence}%</td>
                    <td className="px-gutter-md py-gutter-sm">
                      {ind.confirmed ? (
                        <Badge variant="officer-confirmed" icon="verified">Officer-Confirmed</Badge>
                      ) : ind.rejected ? (
                        <Badge variant="warning" icon="block">Rejected</Badge>
                      ) : (
                        <Badge variant="ai-suggested" icon="auto_awesome">{t.triage_aiSuggested}</Badge>
                      )}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      {ind.confirmed ? (
                        <span className="text-body-sm text-on-surface-variant font-mono">{ind.confirmedBy ?? `${officer?.id ?? "IO"} · now`}</span>
                      ) : (
                        <div className="flex gap-gutter-xs">
                          <Button variant="secondary" className="!px-gutter-sm !py-[2px] text-label-sm" onClick={() => act(i, "confirm")}>Confirm</Button>
                          <Button variant="ghost" className="!px-gutter-sm !py-[2px] text-label-sm" onClick={() => act(i, "reject")}>Reject</Button>
                        </div>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card dashed className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-lg">AI Risk Score</span>
            <Badge variant="ai-suggested" icon="auto_awesome">{PRIMARY_CASE.riskScore} / 100</Badge>
          </div>
          <span className="text-body-sm text-on-surface-variant">Escalation Threshold (&gt;80)</span>
          <div className="flex flex-col gap-gutter-xs">
            {RISK_FLAGS_RING.map((f) => (
              <div key={f.label} className="flex items-center justify-between text-body-sm">
                <span>{f.label}</span>
                <span className="font-mono tabular-nums text-gold-text">+{f.points} pts</span>
              </div>
            ))}
          </div>
        </Card>

        {signOffDegraded && (
          <p className="text-body-sm text-warning-text text-right -mt-gutter-sm">
            Backend unreachable — sign-off recorded locally only, not written to the audit log.
          </p>
        )}
        <div className="flex justify-end">
          <Button
            icon="done_all"
            disabled={remaining > 0 || signingOff}
            onClick={handleSignOff}
          >
            {remaining > 0 ? `Confirm Remaining (${remaining})` : signingOff ? "Recording sign-off…" : "Sign Off & Unlock Certificates"}
          </Button>
        </div>
      </PageTransition>
    </Layout>
  );
}
