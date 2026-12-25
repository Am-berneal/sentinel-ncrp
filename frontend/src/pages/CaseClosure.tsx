import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { useLocale } from "../i18n/LocaleContext";
import { CASE_CLOSURE_EXAMPLE } from "../lib/scenario";

// Final step of a case's lifecycle in this workbench: records the outcome
// disposition and a closure summary. Deliberately simple/local-only (no
// write-back to NCRP) -- closing a complaint's record of record remains
// the officer's own action in the actual NCRP portal, outside this tool.
const DISPOSITIONS = [
  "Escalated to Cyber Crime Cell, Chennai",
  "Transferred to Economic Offences Wing",
  "Closed — Insufficient Evidence",
  "Closed — Amount Recovered via 1930 Freeze",
  "Under Further Investigation",
];

export function CaseClosure() {
  const { id = CASE_CLOSURE_EXAMPLE.id } = useParams();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [disposition, setDisposition] = useState(CASE_CLOSURE_EXAMPLE.officerAction);
  const [note, setNote] = useState("");
  const [closed, setClosed] = useState(false);

  return (
    <Layout>
      <PageTransition>
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg font-mono tabular-nums">{id}</h1>
          <Badge variant={closed ? "officer-confirmed" : "warning"} icon={closed ? "task_alt" : "pending"}>
            {closed ? t.closure_closed : "Awaiting Disposition"}
          </Badge>
        </div>

        <Card dashed className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
            {t.closure_aiSuggestion}
          </span>
          <div className="flex items-center gap-gutter-sm">
            <Badge variant="ai-suggested" icon="auto_awesome">{CASE_CLOSURE_EXAMPLE.aiSuggestedState}</Badge>
            <span className="text-body-sm text-on-surface-variant">{CASE_CLOSURE_EXAMPLE.aiFraudType}</span>
          </div>
        </Card>

        <Card className="flex flex-col gap-gutter-md">
          <span className="font-label text-label-lg">{t.closure_disposition}</span>
          <select value={disposition} onChange={(e) => setDisposition(e.target.value)} className="px-gutter-sm py-gutter-sm rounded border border-outline-variant text-body-md">
            {DISPOSITIONS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Closure notes / further action for the case file..."
            rows={4}
            className="px-gutter-sm py-gutter-sm rounded border border-outline-variant text-body-md resize-none"
          />
          <div className="flex gap-gutter-sm">
            <Button icon="task_alt" onClick={() => setClosed(true)}>{t.closure_confirmClose}</Button>
            <Button variant="ghost" onClick={() => navigate(`/complaints/${id}`)}>Back to complaint</Button>
          </div>
        </Card>
      </PageTransition>
    </Layout>
  );
}
