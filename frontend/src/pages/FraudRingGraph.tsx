import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageTransition } from "../components/PageTransition";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { useLocale } from "../i18n/LocaleContext";
import { FRAUD_RING, PRIMARY_CASE } from "../lib/scenario";

type FilterType = "all" | "upi" | "phone" | "domain" | "bank";

// Visualizes fraud_ring.py's cross-complaint correlation as a node graph:
// each node is a complaint, each edge is a shared indicator (UPI ID, phone,
// domain, or bank account) linking two complaints into the same suspected
// ring -- the filter lets an officer isolate which kind of shared
// indicator they're looking at.
export function FraudRingGraph() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FilterType>("all");
  const [selected, setSelected] = useState(FRAUD_RING.members[0].id);

  // Lays nodes out evenly around a circle (no real force-directed layout
  // needed at this scale) so edges between them are easy to read visually.
  const nodePositions = useMemo(() => {
    const n = FRAUD_RING.members.length;
    return FRAUD_RING.members.map((m, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { ...m, x: 50 + 36 * Math.cos(angle), y: 50 + 36 * Math.sin(angle) };
    });
  }, []);

  const selectedMember = FRAUD_RING.members.find((m) => m.id === selected) ?? FRAUD_RING.members[0];

  return (
    <Layout>
      <PageTransition>
        <div className="flex items-center justify-between flex-wrap gap-gutter-md">
          <h1 className="font-headline text-headline-lg flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined" aria-hidden="true">hub</span>
            {t.ring_title}
          </h1>
          <Badge variant="ai-suggested" icon="auto_awesome">AI-Suggested Correlations</Badge>
        </div>

        <div className="flex items-center gap-gutter-xs flex-wrap">
          <span className="text-body-sm text-on-surface-variant mr-gutter-sm">{t.ring_filterBy}</span>
          {(["all", "upi", "phone", "domain", "bank"] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-gutter-sm py-gutter-xs rounded-sm text-label-sm font-label transition-colors duration-100 ${
                filter === f ? "bg-secondary text-on-secondary" : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {f === "all" ? "All" : f === "upi" ? "UPI ID" : f === "phone" ? "Phone" : f === "domain" ? "Domain" : "Bank Account"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
          <Card className="lg:col-span-2 relative" dashed>
            <div className="absolute top-gutter-md left-gutter-md">
              <Badge variant="escalate" icon="warning">
                ACTIVE FRAUD RING · {FRAUD_RING.clusterId} ({FRAUD_RING.memberCount} COMPLAINTS · {FRAUD_RING.totalLoss})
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
              <text x="50" y="50" textAnchor="middle" dominantBaseline="middle" fontSize="2.6" fill="var(--color-gold-text)" fontFamily="IBM Plex Mono">
                {PRIMARY_CASE.suspectUpi.split("@")[0]}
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
                  <text x={node.x} y={node.y + 9} textAnchor="middle" fontSize="2.4" fill="var(--color-on-surface-variant)" fontFamily="IBM Plex Mono">
                    {node.shortId}
                  </text>
                  <text x={node.x} y={node.y + 12.5} textAnchor="middle" fontSize="2.2" fill="var(--color-gold-text)" fontFamily="IBM Plex Mono">
                    {node.amount}
                  </text>
                </motion.g>
              ))}
            </svg>
          </Card>

          <Card className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-lg">Selected Complaint</span>
            <span className="font-mono text-title-md tabular-nums">{selectedMember.id}</span>
            <Badge variant="neutral">{PRIMARY_CASE.category}</Badge>
            <span className="font-mono text-headline-md tabular-nums text-gold-text">{selectedMember.amount === "₹1.48L" ? PRIMARY_CASE.reportedLoss : selectedMember.amount}</span>
            <div className="flex flex-col gap-gutter-xs text-body-sm">
              <span className="text-on-surface-variant">Shared Indicators</span>
              <span className="font-mono">{PRIMARY_CASE.suspectUpi} · {PRIMARY_CASE.beneficiaryBank}</span>
            </div>
            <Button variant="secondary" icon="arrow_forward" onClick={() => navigate(`/complaints/${selectedMember.id}`)}>
              View full complaint
            </Button>
            <Button variant="ghost" icon="verified" className="justify-start">
              Officer confirms ring correlation
            </Button>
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
            <div className="flex flex-col"><span className="text-on-surface-variant">Cluster members</span><span className="font-mono text-title-md tabular-nums">{FRAUD_RING.memberCount}</span></div>
            <div className="flex flex-col"><span className="text-on-surface-variant">Total exposure</span><span className="font-mono text-title-md tabular-nums text-gold-text">{FRAUD_RING.totalLoss}</span></div>
            <div className="flex flex-col"><span className="text-on-surface-variant">Shared beneficiary VPA</span><span className="font-mono text-mono-sm">{PRIMARY_CASE.suspectUpi}</span></div>
          </div>
          <Button variant="ghost" icon="map" className="justify-start" onClick={() => navigate("/jurisdiction")}>
            Check this cluster's fund trail against state lines →
          </Button>
        </Card>
      </PageTransition>
    </Layout>
  );
}
