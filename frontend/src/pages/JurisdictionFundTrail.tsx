import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { OfflineBanner } from "../components/OfflineBanner";
import { LoadingState } from "../components/LoadingState";
import { useLocale } from "../i18n/LocaleContext";
import { getComplaints } from "../lib/api";
import type { Complaint } from "../types/domain";

// Surfaces jurisdiction.py's output: NOT a re-assignment of which station
// investigates (NCRP already does that from the complainant's address) --
// this page is specifically about the *fund trail* crossing state lines
// (mule accounts in other states), flagging whether that needs the home
// station to just notify another state's cyber cell or formally initiate
// inter-state coordination.
//
// This page used to render JURISDICTION_FLAGS, three fixed entries from
// lib/scenario.ts, regardless of which complaints actually existed in the
// current batch -- it never called the backend at all. jurisdiction.py
// already computes a real per-complaint flag (surfaced on every complaint
// via /api/complaints); this page now fetches that batch and lists every
// complaint whose fund trail crosses a state line for real, plus how many
// stayed within-state, instead of a fixed demo list. See DECISIONS.md's
// 2026-12-26 entry.
export function JurisdictionFundTrail() {
  const { t } = useLocale();
  const [complaints, setComplaints] = useState<Complaint[] | null>(null);
  const [degraded, setDegraded] = useState(false);

  useEffect(() => {
    getComplaints().then((r) => {
      setComplaints(r.data);
      setDegraded(r.degraded);
    });
  }, []);

  if (!complaints) {
    return (
      <Layout>
        <PageTransition>
          <LoadingState label="Loading jurisdiction flags..." />
        </PageTransition>
      </Layout>
    );
  }

  const crossing = complaints.filter((c) => c.jurisdiction.crosses_state_line);
  const withinState = complaints.length - crossing.length;

  return (
    <Layout>
      <PageTransition>
        <OfflineBanner show={degraded} message="Backend unreachable — showing a locally cached batch, not this shift's live complaints." />
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined" aria-hidden="true">map</span>
            {t.jurisdiction_title}
          </h1>
          <Badge variant="gold" icon="new_releases">Judge Spotlight</Badge>
        </div>
        <p className="text-body-md text-on-surface-variant max-w-3xl">{t.jurisdiction_subtitle}</p>

        <Card dashed className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined" aria-hidden="true">info</span>
            Why this page exists
          </span>
          <p className="text-body-sm">
            NCRP already auto-assigns investigating jurisdiction from the complainant's address — that part is solved. The real,
            documented gap is what happens <em>after</em>: when the mule-account fund trail crosses state lines, coordination between
            states stalls. A 2024 Rajya Sabha reply cited "multi-jurisdictional issues" as a cause of failed victim fund relief, and
            field reports put the cost of a multi-state cyber-fraud investigation at roughly ₹75,000–80,000 per officer. This page
            doesn't reassign jurisdiction — it flags, early, exactly where a case's fund trail is about to cross a state boundary, so an
            officer can route the inter-state request before the trail goes cold.
          </p>
          <div className="flex items-center gap-gutter-md text-body-sm pt-gutter-xs">
            <span><b className="text-gold-text font-mono">{crossing.length}</b> crossing a state line</span>
            <span className="text-on-surface-variant">·</span>
            <span><b className="font-mono">{withinState}</b> resolved within state</span>
            <span className="text-on-surface-variant">·</span>
            <span>{complaints.length} complaints in this batch</span>
          </div>
        </Card>

        {crossing.length === 0 ? (
          <Card dashed className="flex flex-col gap-gutter-sm items-center text-center py-gutter-lg">
            <span className="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">map</span>
            <span className="font-label text-label-lg">No cross-state fund trails in this batch.</span>
            <p className="text-body-sm text-on-surface-variant max-w-md">
              jurisdiction.py checks every complaint's extracted bank IFSC codes against the complainant's own state. None of
              today's complaints have a fund trail resolving to another state yet — that's the real result, not a loading state.
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {crossing.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <Card className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between flex-wrap gap-gutter-sm">
                    <span className="font-mono text-title-md tabular-nums">{c.id}</span>
                    <Badge variant="escalate" icon="warning">{t.jurisdiction_crossesLine}</Badge>
                  </div>
                  <div className="flex items-center gap-gutter-md flex-wrap">
                    <div className="flex items-center gap-gutter-xs">
                      <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">home_pin</span>
                      <span className="text-body-sm">Complainant: <b>{c.jurisdiction.complainant_state}</b></span>
                    </div>
                    <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">trending_flat</span>
                    <div className="flex items-center gap-gutter-xs flex-wrap">
                      <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">account_balance</span>
                      <span className="text-body-sm">Fund trail: <b>{c.jurisdiction.fund_trail_states.join(" → ")}</b></span>
                    </div>
                  </div>
                  <p className="text-body-sm text-on-surface-variant">{c.jurisdiction.reasoning}</p>
                  <div className="flex items-center justify-between flex-wrap gap-gutter-sm">
                    <Badge variant="ai-suggested" icon="auto_awesome">{t.jurisdiction_recommendedAction}: {c.jurisdiction.recommended_action}</Badge>
                    <Button variant="secondary" icon="send">{t.jurisdiction_routeRequest}</Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        <Card className="flex items-start gap-gutter-sm bg-surface-container-low">
          <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">gavel</span>
          <p className="text-body-sm text-on-surface-variant">
            This tool only flags and drafts an inter-state coordination request for officer review — it never auto-contacts another
            state's cyber cell or any external system. All routing is officer-initiated.
          </p>
        </Card>
      </PageTransition>
    </Layout>
  );
}
