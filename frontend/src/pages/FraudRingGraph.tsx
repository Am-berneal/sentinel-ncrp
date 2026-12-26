import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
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

type FilterType = "all" | "upi_id" | "phone_number" | "domain" | "bank_account";

const FILTER_LABEL: Record<FilterType, string> = {
  all: "All",
  upi_id: "UPI ID",
  phone_number: "Phone",
  domain: "Domain",
  bank_account: "Bank Account",
};

interface Edge {
  a: string;
  b: string;
  type: string;
  value: string;
}

// This page used to render FRAUD_RING, a single hardcoded 5-member cluster
// from lib/scenario.ts, no matter what the real batch of complaints
// actually contained -- the graph never changed, because nothing here ever
// called the backend. fraud_ring.py already correlates every complaint's
// shared UPI/phone/domain/bank-account indicators for real (surfaced via
// each complaint's own `fraud_ring` field from /api/complaints); this page
// now builds the graph from that, so it reflects today's actual batch
// instead of a fixed demo cluster. See DECISIONS.md's 2026-12-26 entry.
export function FraudRingGraph() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<Complaint[] | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    getComplaints().then((r) => {
      setComplaints(r.data);
      setDegraded(r.degraded);
    });
  }, []);

  // Every complaint that's part of *some* ring, plus the deduplicated
  // edges between them (each complaint lists its partners from both
  // sides, so an A-B edge otherwise gets drawn twice).
  const { ringComplaints, edges } = useMemo(() => {
    if (!complaints) return { ringComplaints: [] as Complaint[], edges: [] as Edge[] };
    const inRing = complaints.filter((c) => c.fraud_ring.length > 0);
    const seen = new Set<string>();
    const edgeList: Edge[] = [];
    for (const c of inRing) {
      for (const m of c.fraud_ring) {
        const key = [c.id, m.complaint_id].sort().join("::") + "::" + m.shared_indicator_value;
        if (seen.has(key)) continue;
        seen.add(key);
        edgeList.push({ a: c.id, b: m.complaint_id, type: m.shared_indicator_type, value: m.shared_indicator_value });
      }
    }
    return { ringComplaints: inRing, edges: edgeList };
  }, [complaints]);

  const filteredEdges = useMemo(
    () => (filter === "all" ? edges : edges.filter((e) => e.type === filter)),
    [edges, filter],
  );
  const visibleIds = useMemo(() => {
    const ids = new Set<string>();
    for (const e of filteredEdges) {
      ids.add(e.a);
      ids.add(e.b);
    }
    return ids;
  }, [filteredEdges]);
  const visibleComplaints = useMemo(
    () => ringComplaints.filter((c) => visibleIds.has(c.id)),
    [ringComplaints, visibleIds],
  );

  const nodePositions = useMemo(() => {
    const n = visibleComplaints.length;
    return visibleComplaints.map((c, i) => {
      const angle = (i / Math.max(n, 1)) * Math.PI * 2 - Math.PI / 2;
      return { ...c, x: 50 + 36 * Math.cos(angle), y: 50 + 36 * Math.sin(angle) };
    });
  }, [visibleComplaints]);

  useEffect(() => {
    if (visibleComplaints.length > 0 && !visibleComplaints.some((c) => c.id === selected)) {
      setSelected(visibleComplaints[0].id);
    }
  }, [visibleComplaints, selected]);

  const selectedComplaint = visibleComplaints.find((c) => c.id === selected) ?? visibleComplaints[0];
  const selectedEdge = selectedComplaint
    ? filteredEdges.find((e) => e.a === selectedComplaint.id || e.b === selectedComplaint.id)
    : undefined;

  const totalRiskScore = visibleComplaints.reduce((sum, c) => sum + c.risk.score, 0);
  const sharedTypes = new Set(filteredEdges.map((e) => e.type));
  const clusterLabel =
    sharedTypes.size === 1 ? `shared ${FILTER_LABEL[[...sharedTypes][0] as FilterType].toLowerCase()}` : "shared indicators";

  if (!complaints) {
    return (
      <Layout>
        <PageTransition>
          <LoadingState label="Loading fraud-ring correlations..." />
        </PageTransition>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageTransition>
        <OfflineBanner show={degraded} message="Backend unreachable — showing a locally cached batch, not this shift's live complaints." />
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined" aria-hidden="true">hub</span>
            {t.ring_title}
          </h1>
          <Badge variant="ai-suggested" icon="auto_awesome">AI-Suggested Correlations</Badge>
        </div>

        <div className="flex items-center gap-gutter-xs flex-wrap">
          <span className="text-body-sm text-on-surface-variant mr-gutter-sm">{t.ring_filterBy}</span>
          {(["all", "upi_id", "phone_number", "domain", "bank_account"] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-gutter-sm py-gutter-xs rounded-sm text-label-sm font-label transition-colors duration-100 ${
                filter === f ? "bg-secondary text-on-secondary" : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {FILTER_LABEL[f]}
            </button>
          ))}
        </div>

        {visibleComplaints.length === 0 ? (
          <Card dashed className="flex flex-col gap-gutter-sm items-center text-center py-gutter-lg">
            <span className="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">hub</span>
            <span className="font-label text-label-lg">No shared-indicator rings in this batch{filter !== "all" ? ` for ${FILTER_LABEL[filter].toLowerCase()}` : ""}.</span>
            <p className="text-body-sm text-on-surface-variant max-w-md">
              fraud_ring.py correlates every complaint in this shift's batch by shared UPI IDs, phone numbers, domains, and bank
              accounts. None of today's complaints share an indicator{filter !== "all" ? " of this type" : ""} yet — that's the
              real result, not a loading state.
            </p>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
              <Card className="lg:col-span-2 relative" dashed>
                <div className="absolute top-gutter-md left-gutter-md">
                  <Badge variant="escalate" icon="warning">
                    ACTIVE FRAUD RING · {visibleComplaints.length} COMPLAINTS · {clusterLabel.toUpperCase()}
                  </Badge>
                </div>
                <svg viewBox="0 0 100 100" className="w-full h-[420px]">
                  {nodePositions.map((node) => (
                    <motion.line
                      key={`edge-${node.id}`}
                      x1="50"
                      y1="50"
                      x2={node.x}
                      y2={node.y}
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.6, delay: 0.1 }}
                      stroke="var(--color-outline-variant)"
                      strokeWidth="0.4"
                    />
                  ))}
                  <circle cx="50" cy="50" r="6" fill="var(--color-warm-gold)" opacity="0.25" />
                  <text x="50" y="50" textAnchor="middle" dominantBaseline="middle" fontSize="2.3" fill="var(--color-gold-text)" fontFamily="IBM Plex Mono">
                    {visibleComplaints.length} linked
                  </text>
                  {nodePositions.map((node, i) => (
                    <motion.g
                      key={node.id}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3, delay: 0.3 + i * 0.08 }}
                      onClick={() => setSelected(node.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={selected === node.id ? "5.5" : "4.5"}
                        fill={selected === node.id ? "var(--color-warm-gold)" : "var(--color-surface)"}
                        stroke="var(--color-primary)"
                        strokeWidth="0.6"
                      />
                      <text x={node.x} y={node.y + 9} textAnchor="middle" fontSize="2.2" fill="var(--color-on-surface-variant)" fontFamily="IBM Plex Mono">
                        {node.id.replace("NCRP-", "")}
                      </text>
                      <text x={node.x} y={node.y + 12.5} textAnchor="middle" fontSize="2.2" fill="var(--color-gold-text)" fontFamily="IBM Plex Mono">
                        risk {node.risk.score}
                      </text>
                    </motion.g>
                  ))}
                </svg>
              </Card>

              <Card className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-lg">Selected Complaint</span>
                {selectedComplaint && (
                  <>
                    <span className="font-mono text-title-md tabular-nums">{selectedComplaint.id}</span>
                    <Badge variant="neutral">{selectedComplaint.classification.fraud_type}</Badge>
                    <span className="font-mono text-headline-md tabular-nums text-gold-text">Risk {selectedComplaint.risk.score}/100</span>
                    <div className="flex flex-col gap-gutter-xs text-body-sm">
                      <span className="text-on-surface-variant">Shared Indicator</span>
                      <span className="font-mono">
                        {selectedEdge ? `${selectedEdge.type}: ${selectedEdge.value}` : "—"}
                      </span>
                    </div>
                    <Button variant="secondary" icon="arrow_forward" onClick={() => navigate(`/complaints/${selectedComplaint.id}`)}>
                      View full complaint
                    </Button>
                    <Button variant="ghost" icon="verified" className="justify-start">
                      Officer confirms ring correlation
                    </Button>
                  </>
                )}
              </Card>
            </div>

            <Card dashed className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-lg flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined" aria-hidden="true">speed</span>
                Fund-Layering Velocity (why this is time-critical)
              </span>
              <p className="text-body-sm text-on-surface-variant">
                Mule-account layering across this cluster moves faster than a single complaint's own 1930 golden-hour
                window — correlating the batch (this page) is what surfaces that a second, third, and fourth account are
                already involved before any one complaint's freeze request would have caught them alone.
              </p>
              <div className="grid grid-cols-3 gap-gutter-md text-body-sm">
                <div className="flex flex-col"><span className="text-on-surface-variant">Cluster members</span><span className="font-mono text-title-md tabular-nums">{visibleComplaints.length}</span></div>
                <div className="flex flex-col"><span className="text-on-surface-variant">Combined risk score</span><span className="font-mono text-title-md tabular-nums text-gold-text">{totalRiskScore}</span></div>
                <div className="flex flex-col"><span className="text-on-surface-variant">Linked via</span><span className="font-mono text-mono-sm">{clusterLabel}</span></div>
              </div>
              <Button variant="ghost" icon="map" className="justify-start" onClick={() => navigate("/jurisdiction")}>
                Check this cluster's fund trail against state lines →
              </Button>
            </Card>
          </>
        )}
      </PageTransition>
    </Layout>
  );
}
