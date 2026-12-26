import type {
  AuditLogEntry,
  Complaint,
  LegalDocuments,
  PipelineConfig,
  StatsOverview,
  SystemHealth,
} from "../types/domain";
import { MOCK_COMPLAINTS, MOCK_AUDIT_LOG, MOCK_SYSTEM_HEALTH } from "./mockData";

// Demo-fallback values for the two new endpoints added this session
// (/api/config, /api/stats/overview) -- mirrors the real shape so the
// Admin Settings and Dashboard overview boxes render sensibly even when
// the Python backend isn't reachable, same "degraded, not blank" rule as
// every other safeFetch call in this file.
const MOCK_CONFIG: PipelineConfig = {
  red_flag_weights: {
    crypto_only_payment: 18,
    gift_card_request: 18,
    personal_account_for_business_claim: 13,
    anonymous_fund_transfer: 13,
    multiple_unrelated_payment_ids: 9,
    payment_domain_mismatch: 9,
    urgent_payment_demand: 9,
    remote_access_app_requested: 11,
  },
  red_flag_weight_total: 100,
  lookalike_similarity_threshold: 0.82,
  max_complaint_text_length: 8000,
};

export interface BlacklistEntry {
  domain: string;
  status: "trusted" | "reported" | "blacklisted";
  source: string;
  reason: string;
}

// Mirrors fixtures/blacklist_seed.csv, the same local intelligence table
// blacklist_check.py actually scores every complaint's domains against --
// not an invented fallback list, so even the degraded/offline view matches
// what the real pipeline uses.
const MOCK_BLACKLIST: BlacklistEntry[] = [
  { domain: "statebank-verify.net", status: "blacklisted", source: "internal_intel", reason: "phishing - bank impersonation" },
  { domain: "cryptoxgains.net", status: "blacklisted", source: "internal_intel", reason: "crypto investment scam" },
  { domain: "paypal-secure-verify.com", status: "reported", source: "ncrp_previous_complaint", reason: "phishing - payment service impersonation" },
  { domain: "incometax-refund-status.co.in", status: "blacklisted", source: "internal_intel", reason: "fake government portal" },
  { domain: "sbi.co.in", status: "trusted", source: "internal_intel", reason: "legitimate bank domain" },
  { domain: "paypal.com", status: "trusted", source: "internal_intel", reason: "legitimate payment service" },
];

const MOCK_STATS_OVERVIEW: StatsOverview = {
  total_complaints: MOCK_COMPLAINTS.length,
  escalated_count: MOCK_COMPLAINTS.filter((c) => c.triage_state === "escalate_now").length,
  in_fraud_ring_count: MOCK_COMPLAINTS.filter((c) => c.fraud_ring.length > 0).length,
  blacklisted_domain_count: MOCK_COMPLAINTS.filter((c) => c.blacklist_matches.some((m) => m.status === "blacklisted")).length,
  within_golden_hour_count: MOCK_COMPLAINTS.filter((c) => c.golden_hour.band === "critical_window" || c.golden_hour.band === "golden_hour").length,
  average_risk_score: Math.round(MOCK_COMPLAINTS.reduce((s, c) => s + c.risk.score, 0) / MOCK_COMPLAINTS.length),
  // Degraded-mode fallback has no real audit-log dispositions to compute
  // from, so it reports "not enough data yet" (null), not a fabricated 0%.
  ai_feedback: { indicator_confirmations: 0, indicator_rejections_false_positive: 0, false_positive_rate_pct: null },
};

// Base URL for the Python/FastAPI backend (api/main.py). Configurable so
// the built frontend can point at a deployed backend without a rebuild.
const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";

// Every call here degrades to local mock data on failure rather than
// throwing — this deliberately reuses the same "offline/degraded mode"
// pattern already designed for LLM-classification fallback (see
// PROTOTYPE_UNIQUES.md item 6), extended to cover "the Python backend
// itself isn't reachable" as the same kind of honestly-labeled degraded
// state, not a silent failure.
export interface ApiResult<T> {
  data: T;
  degraded: boolean;
}

async function safeFetch<T>(path: string, fallback: T): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as T;
    return { data, degraded: false };
  } catch {
    return { data: fallback, degraded: true };
  }
}

export function getComplaints() {
  return safeFetch<Complaint[]>("/api/complaints", MOCK_COMPLAINTS);
}

export async function getComplaint(id: string) {
  const fallback = MOCK_COMPLAINTS.find((c) => c.id === id) ?? MOCK_COMPLAINTS[0];
  return safeFetch<Complaint>(`/api/complaints/${id}`, fallback);
}

export function getSystemHealth() {
  return safeFetch<SystemHealth>("/api/system-health", MOCK_SYSTEM_HEALTH);
}

export function getAuditLog() {
  return safeFetch<AuditLogEntry[]>("/api/audit-log", MOCK_AUDIT_LOG);
}

export async function searchByIndicator(query: string) {
  const fallback = MOCK_COMPLAINTS.filter((c) =>
    JSON.stringify(c.indicators).toLowerCase().includes(query.toLowerCase()),
  );
  return safeFetch<Complaint[]>(`/api/search?q=${encodeURIComponent(query)}`, fallback);
}

export function getConfig() {
  return safeFetch<PipelineConfig>("/api/config", MOCK_CONFIG);
}

export function getBlacklist() {
  return safeFetch<BlacklistEntry[]>("/api/blacklist", MOCK_BLACKLIST);
}

export async function updateWeight(flag: string, weight: number, officerRole: string) {
  try {
    const res = await fetch(
      `${API_BASE}/api/config/weights?flag=${encodeURIComponent(flag)}&weight=${weight}&officer_role=${encodeURIComponent(officerRole)}`,
      { method: "POST", signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { data: (await res.json()) as { ok: boolean; red_flag_weights: Record<string, number> }, degraded: false };
  } catch {
    return { data: { ok: true, red_flag_weights: { ...MOCK_CONFIG.red_flag_weights, [flag]: weight } }, degraded: true };
  }
}

export function getAuditLogIntegrity() {
  return safeFetch<{ intact: boolean; total_entries: number; broken_at_index: number | null }>(
    "/api/audit-log/integrity",
    { intact: true, total_entries: MOCK_AUDIT_LOG.length, broken_at_index: null },
  );
}

export function getStatsOverview() {
  return safeFetch<StatsOverview>("/api/stats/overview", MOCK_STATS_OVERVIEW);
}

// Fallback mirrors the project's own original flagship demo narrative
// (Ramesh K's case) so the UI still looks coherent when the backend isn't
// reachable -- but when the backend IS reachable, every complaint now gets
// its OWN drafted documents from legal_documents.py instead of this fixed
// text. This closes a real gap: previously the Legal Document Preview page
// showed this exact same narrative for every complaint id, because
// nothing in the pipeline drafted these documents from real per-complaint
// data at all. See REVIEW_NOTES.md.
function fallbackLegalDocuments(id: string): LegalDocuments {
  const hash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
  return {
    certificate: {
      complaint_id: id,
      part_a: {
        role: "Part A -- Declarant (person responsible for the device/record)",
        declarant_placeholder: "Insp. K. Thirumalai (CCPS-CHN-04-118)",
        source_type: "Server/Cloud (NCRP portal record)",
        device_particulars: `NCRP intake record for complaint ${id}.`,
        statement: "I declare that the record relating to UPI handle ramesh.k89@okaxis and bank account 50100492817364 (HDFC0001842) was, to the best of my knowledge and belief, produced by a device under lawful control, regularly used for the activity in question, operating properly throughout.",
        hash_algorithm: "SHA-256",
        hash_value: hash,
        signature_block_placeholder: "[Declarant name / signature / date / time (IST) / place]",
      },
      part_b: {
        role: "Part B -- Cyber Forensics Expert",
        declarant_placeholder: "[Expert name, designation]",
        source_type: "Server/Cloud (NCRP portal record)",
        device_particulars: `NCRP intake record for complaint ${id}.`,
        statement: "I confirm, to the best of my professional knowledge, that the hash value below correctly identifies the electronic record associated with this complaint as produced for examination.",
        hash_algorithm: "SHA-256",
        hash_value: hash,
        signature_block_placeholder: "[Expert name / designation / signature / date / time (IST) / place]",
      },
      legal_citation: "Section 63(4) of the Bharatiya Sakshya Adhiniyam, 2023 -- Schedule two-part format (Part A + Part B).",
      status: "DRAFT -- PENDING TWO SIGNATURES (Part A declarant + Part B expert)",
      human_action_required: "Two separate signatures are required: the person responsible for the device/record must sign Part A, and a cyber-forensics expert must independently sign Part B. This system does not sign, file, or submit this document.",
    },
    takedown_notice: {
      complaint_id: id,
      can_draft_notice: true,
      notice_ref: "TN-CCW/79-3B/2026/48192",
      issued_at: "2026-12-25T14:20:00+05:30",
      recipient_placeholder: "The Nodal Grievance Officer, National Internet Exchange of India (NIXI) / Registrar",
      issuing_officer_rank_placeholder: "[Authorized officer of the rank specified under the 2025 Rule 3(1)(d) amendment]",
      stated_reason: "Domain tn-task-earn.in was named by the complainant as the instrument of a suspected cyber-fraud transaction assessed at Critical risk; continued access poses an ongoing risk of further victims.",
      compliance_window: "3 hours from actual knowledge (per the 2025 amendment to Rule 3(1)(d))",
      unlawful_domains: ["tn-task-earn.in"],
      associated_handles: ["@chennai_fx_signals", "+91 98407 21943"],
      legal_citation: "Section 79(3)(b) of the Information Technology Act, 2000 read with Rule 3(1)(d) of the Intermediary Guidelines, 2021, as amended in 2025.",
      body_text: "This is a reasoned intimation regarding complaint. You are accordingly intimated to disable access to tn-task-earn.in.",
      reason_if_not_draftable: "",
      status: "DRAFT -- PENDING AUTHORIZED OFFICER SIGNATURE",
      human_action_required: "A nodal/authorized officer of the specified rank must review this draft, confirm the recipient platform/registrar/ISP, and sign before it is dispatched. This system does not send or file this notice.",
    },
  };
}

export function getLegalDocuments(id: string) {
  return safeFetch<LegalDocuments>(`/api/complaints/${id}/legal-documents`, fallbackLegalDocuments(id));
}

export interface WebsiteEvidenceResult {
  can_capture: boolean;
  reason: string;
  evidence: {
    domain: string;
    capture_timestamp: string;
    dns_resolved: boolean;
    resolved_ips: string[];
    capture_attempted: boolean;
    capture_succeeded: boolean;
    http_status_code: number | null;
    server_header: string;
    redirect_chain: string[];
    tls_subject: string;
    tls_issuer: string;
    tls_not_after: string;
    response_headers_hash: string;
    error: string;
    scope_note: string;
  } | null;
}

export function getWebsiteEvidence(id: string) {
  return safeFetch<WebsiteEvidenceResult>(`/api/complaints/${id}/website-evidence`, {
    can_capture: false,
    reason: "Backend unreachable — automated metadata pre-check not available in degraded mode.",
    evidence: null,
  });
}

export async function confirmIndicator(complaintId: string, officerId: string) {
  try {
    const res = await fetch(
      `${API_BASE}/api/complaints/${complaintId}/confirm?officer_id=${encodeURIComponent(officerId)}`,
      { method: "POST", signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { data: (await res.json()) as { ok: boolean }, degraded: false };
  } catch {
    return { data: { ok: true }, degraded: true };
  }
}

// Logs ONE officer disposition (confirm or reject) of ONE AI-suggested
// indicator -- called on every individual confirm/reject click in Case
// Analysis & Sign-Off, not just on the final sign-off. This is what feeds
// the real, measured "AI false-positive rate" surfaced on System Health:
// the same confirm/reject-and-measure pattern fraud-ops teams use to track
// whether an AI alert layer is actually trustworthy, not a demo number.
export async function verifyIndicator(
  complaintId: string,
  indicatorType: string,
  indicatorValue: string,
  action: "confirm" | "reject",
  officerId: string,
) {
  try {
    const params = new URLSearchParams({
      indicator_type: indicatorType,
      indicator_value: indicatorValue,
      action,
      officer_id: officerId,
    });
    const res = await fetch(
      `${API_BASE}/api/complaints/${complaintId}/indicators/verify?${params.toString()}`,
      { method: "POST", signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { data: (await res.json()) as { ok: boolean }, degraded: false };
  } catch {
    // Degrades the same way every other write call in this file does: the
    // officer's own in-UI confirm/reject still works, it just isn't logged
    // to the backend's audit trail until the backend is reachable again.
    return { data: { ok: true }, degraded: true };
  }
}
