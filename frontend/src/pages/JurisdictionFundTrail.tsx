import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { useLocale } from "../i18n/LocaleContext";
import { JURISDICTION_FLAGS } from "../lib/scenario";

// Surfaces jurisdiction.py's output: NOT a re-assignment of which station
// investigates (NCRP already does that from the complainant's address) --
// this page is specifically about the *fund trail* crossing state lines
// (mule accounts in other states), flagging whether that needs the home
// station to just notify another state's cyber cell or formally initiate
// inter-state coordination.
export function JurisdictionFundTrail() {
  const { t } = useLocale();

  return (
    <Layout>
      <PageTransition>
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
        </Card>

        <div className="flex flex-col gap-gutter-md">
          {JURISDICTION_FLAGS.map((f, i) => (
            <motion.div key={f.complaintId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <Card className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between flex-wrap gap-gutter-sm">
                  <span className="font-mono text-title-md tabular-nums">{f.complaintId}</span>
                  {f.crossesStateLine ? (
                    <Badge variant="escalate" icon="warning">{t.jurisdiction_crossesLine}</Badge>
                  ) : (
                    <Badge variant="officer-confirmed" icon="check_circle">Within state</Badge>
                  )}
                </div>
                <div className="flex items-center gap-gutter-md flex-wrap">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">home_pin</span>
                    <span className="text-body-sm">Complainant: <b>{f.complainantState}</b></span>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">trending_flat</span>
                  <div className="flex items-center gap-gutter-xs flex-wrap">
                    <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">account_balance</span>
                    <span className="text-body-sm">Fund trail: <b>{f.fundTrailStates.join(" → ")}</b></span>
                  </div>
                </div>
                <p className="text-body-sm text-on-surface-variant">{f.reasoning}</p>
                <div className="flex items-center justify-between">
                  <Badge variant="ai-suggested" icon="auto_awesome">{t.jurisdiction_recommendedAction}: {f.recommendedAction}</Badge>
                  <Button variant="secondary" icon="send">{t.jurisdiction_routeRequest}</Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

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
