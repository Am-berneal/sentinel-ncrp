import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { useLocale } from "../i18n/LocaleContext";
import { searchByIndicator } from "../lib/api";
import type { Complaint } from "../types/domain";

// Free-text search across all complaints by any indicator (UPI ID, phone,
// domain, bank account, or plain keywords) -- `detectType` is a quick,
// cosmetic guess at what kind of indicator was typed (just to label it
// back to the officer), not something the actual search logic depends on;
// the real matching happens server-side via searchByIndicator.
function detectType(q: string): string | null {
  if (!q) return null;
  if (/@[a-z]+$/i.test(q)) return "UPI ID";
  if (/^\+?\d{10,12}$/.test(q.replace(/\s/g, ""))) return "Phone Number";
  if (/^\d{9,18}$/.test(q)) return "Bank Account";
  if (/\./.test(q)) return "Domain";
  return "Free Text";
}

export function IndicatorSearch() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Complaint[] | null>(null);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced so a search request fires once per pause in typing, not on
  // every keystroke -- previously every character typed triggered its own
  // fetch, which is wasted work against the backend (and, under real
  // network latency rather than this prototype's near-instant mock/local
  // responses, would visibly race and could show a stale result).
  function handleSearch(q: string) {
    setQuery(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!q.trim()) {
      setResults(null);
      setSearched(false);
      setSearching(false);
      return;
    }
    setSearching(true);
    debounceRef.current = setTimeout(async () => {
      const r = await searchByIndicator(q);
      setResults(r.data);
      setSearched(true);
      setSearching(false);
    }, 300);
  }

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const type = detectType(query);

  return (
    <Layout>
      <PageTransition>
        <h1 className="font-headline text-headline-lg">Indicator Search</h1>

        <Card className="flex flex-col gap-gutter-xs">
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-gutter-sm text-on-surface-variant" aria-hidden="true">search</span>
            <input
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={t.search_placeholder}
              className="w-full pl-10 pr-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface font-mono text-mono-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
          {searching && (
            <span className="text-body-sm text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] animate-spin" aria-hidden="true">progress_activity</span>
              Searching…
            </span>
          )}
          {type && (
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-body-sm text-gold-text flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">auto_awesome</span>
              {t.search_detectedAs(type)}
            </motion.span>
          )}
          {!query && (
            <p className="text-body-sm text-on-surface-variant">
              Sample leads: <span className="font-mono">ramesh.k89@okaxis</span>, <span className="font-mono">tn-task-earn.in</span>, <span className="font-mono">9876543210</span>
            </p>
          )}
        </Card>

        {searched && results && (
          results.length === 0 ? (
            <EmptyState icon="search_off" title={t.search_noResults} />
          ) : (
            <Card className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="text-body-sm text-on-surface-variant">{t.search_resultCount(results.length)}</span>
                <Button variant="ghost" icon="hub" onClick={() => navigate("/fraud-ring")}>{t.search_viewAsGraph}</Button>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                {results.map((c, i) => (
                  <motion.button
                    key={c.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => navigate(`/complaints/${c.id}`)}
                    className="flex items-center justify-between rounded border border-outline-variant px-gutter-md py-gutter-sm hover:bg-surface-container-low transition-colors duration-100 text-left"
                  >
                    <div className="flex flex-col">
                      <span className="font-mono text-mono-md tabular-nums">{c.id}</span>
                      <span className="text-body-sm text-on-surface-variant">{c.filed_at}</span>
                    </div>
                    <span className="text-body-sm">{c.classification.fraud_type}</span>
                    <Badge variant={c.triage_state === "escalate_now" ? "escalate" : "gold"}>
                      {c.triage_state === "escalate_now" ? t.triage_escalateNow : t.triage_queueForReview}
                    </Badge>
                    <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">chevron_right</span>
                  </motion.button>
                ))}
              </div>
            </Card>
          )
        )}
      </PageTransition>
    </Layout>
  );
}
