// Local fallback data used by lib/api.ts's safeFetch whenever the FastAPI
// backend can't be reached, so the UI always has something true-shaped to
// show (labeled "degraded", never silently passed off as live data) rather
// than breaking outright when the backend is down or unreachable.
import type { AuditLogEntry, Complaint, GoldenHourStatus, SystemHealth } from "../types/domain";

// Mirrors golden_hour.py's banding exactly (see DECISIONS.md) so mock
// fallback data shows the same computation the real backend would, rather
// than a hardcoded value that would silently go stale.
function computeGoldenHour(filedAtIso: string): GoldenHourStatus {
  const elapsedMinutes = (Date.now() - new Date(filedAtIso).getTime()) / 60000;
  const bands: [number, GoldenHourStatus["band"], string][] = [
    [15, "critical_window", "~70-80% fund-freeze success reported if frozen within this window"],
    [60, "golden_hour", "Still within the commonly-cited 'golden hour' -- high freeze likelihood"],
    [180, "extended_window", "Beyond the golden hour but within the 1-3 hour extended window some cyber cells cite"],
    [Infinity, "degraded_window", "~15-20% fund-freeze success reported beyond the golden-hour window"],
  ];
  const [, band, note] = bands.find(([threshold]) => elapsedMinutes <= threshold) ?? bands[bands.length - 1];
  return {
    elapsed_minutes: Math.round(elapsedMinutes * 10) / 10,
    band,
    likelihood_note: note,
    minutes_remaining_in_golden_hour: Math.max(0, Math.round((60 - elapsedMinutes) * 10) / 10),
  };
}

// Local fallback data, used only when the Python backend (api/main.py)
// isn't reachable. Seeded from the project's own fixtures
// (fixtures/sample_complaints.csv and fixtures/real_dataset_sample.csv —
// the latter pulled earlier this session from the real, Apache-2.0
// licensed HF dataset), not invented from scratch, so the demo stays
// consistent with what the Python pipeline actually produces.

export const MOCK_COMPLAINTS: Complaint[] = [
  {
    id: "NCRP-2026-0001",
    filed_at: "2026-12-24T09:12:00+05:30",
    complainant_state: "Tamil Nadu",
    category: "Online Financial Fraud",
    sub_category: "UPI Related Frauds",
    raw_text:
      "I received a message on WhatsApp +919876543210 asking me to invest in crypto at hxxps://investquick-returns.com they showed fake screenshots and asked me to pay via UPI id scammer123@okaxis",
    indicators: {
      urls: ["hxxps://investquick-returns.com"],
      domains: ["investquick-returns.com"],
      emails: [],
      upi_ids: ["scammer123@okaxis"],
      phone_numbers: ["9876543210"],
      bank_accounts: [],
      ifsc_codes: [],
      social_handles: ["whatsapp"],
      payment_modes_mentioned: ["upi", "crypto"],
      remote_access_apps_mentioned: [],
    },
    risk: {
      score: 78,
      level: "Critical",
      red_flags: [
        { flag: "crypto_only_payment", weight: 18, present: true },
        { flag: "urgent_payment_demand", weight: 9, present: true },
        { flag: "anonymous_fund_transfer", weight: 13, present: false },
      ],
      has_payment_mention: true,
      has_remote_access_mention: false,
    },
    blacklist_matches: [
      { domain: "investquick-returns.com", status: "unknown" },
    ],
    classification: {
      fraud_type: "Investment/Trading Scam",
      confidence: 0.82,
      method: "rule_based",
      explanation: "Matched crypto-investment keyword cluster and unsolicited WhatsApp contact pattern.",
    },
    self_critique: {
      concerns: ["Domain is not yet in the local blacklist — unknown status, not confirmed malicious."],
      confidence_adjustment: -0.05,
      note: "Classification is plausible but the domain has no prior reports; recommend manual verification before escalation.",
    },
    jurisdiction: {
      complainant_state: "Tamil Nadu",
      fund_trail_states: ["Tamil Nadu"],
      crosses_state_line: false,
      recommended_action: "none",
      reasoning: "UPI handle resolves to a payment app account with no bank-branch state data yet attached.",
    },
    triage_state: "escalate_now",
    fraud_ring: [
      { complaint_id: "NCRP-2026-0007", shared_indicator_type: "upi_id", shared_indicator_value: "scammer123@okaxis" },
    ],
    officer_confirmed: false,
    golden_hour: computeGoldenHour("2026-12-24T09:12:00+05:30"),
  },
  {
    id: "NCRP-2026-0002",
    filed_at: "2026-12-24T10:03:00+05:30",
    complainant_state: "Tamil Nadu",
    category: "Online Financial Fraud",
    sub_category: "Internet Banking Related Fraud",
    raw_text:
      "My bank account was debited after I clicked a link sent via SMS from State Bank of Indiaa fake site statebank-verify.net asking for netbanking login and OTP",
    indicators: {
      urls: ["statebank-verify.net"],
      domains: ["statebank-verify.net"],
      emails: [],
      upi_ids: [],
      phone_numbers: [],
      bank_accounts: [],
      ifsc_codes: [],
      social_handles: [],
      payment_modes_mentioned: ["netbanking"],
      remote_access_apps_mentioned: [],
    },
    risk: {
      score: 64,
      level: "High",
      red_flags: [{ flag: "payment_domain_mismatch", weight: 9, present: true }],
      has_payment_mention: true,
      has_remote_access_mention: false,
    },
    blacklist_matches: [
      { domain: "statebank-verify.net", status: "lookalike_of_trusted", matched_against: "sbi.co.in", similarity: 0.71 },
    ],
    classification: {
      fraud_type: "Fake banking/financial",
      confidence: 0.88,
      method: "rule_based",
      explanation: "Typosquat of a trusted banking domain plus netbanking/OTP phishing language.",
    },
    self_critique: {
      concerns: [],
      confidence_adjustment: 0,
      note: "High-confidence match against a known phishing pattern (trusted-domain typosquat). No material concerns.",
    },
    jurisdiction: {
      complainant_state: "Tamil Nadu",
      fund_trail_states: ["Tamil Nadu", "Uttar Pradesh"],
      crosses_state_line: true,
      recommended_action: "initiate_interstate_coordination",
      reasoning: "Victim's debited account is in Tamil Nadu; the seed admin table lists the destination mule-account bank branch as Uttar Pradesh.",
    },
    triage_state: "escalate_now",
    fraud_ring: [],
    officer_confirmed: false,
    golden_hour: computeGoldenHour("2026-12-24T10:03:00+05:30"),
  },
  {
    id: "NCRP-2026-0003",
    filed_at: "2026-12-24T11:40:00+05:30",
    complainant_state: "Tamil Nadu",
    category: "Online and Social Media Related Crime",
    sub_category: "Fake Profile",
    raw_text:
      "Someone created a fake Instagram profile @priya_official_support impersonating a company and asked me to send gift cards worth Rs 5000 to unlock my prize",
    indicators: {
      urls: [],
      domains: [],
      emails: [],
      upi_ids: [],
      phone_numbers: [],
      bank_accounts: [],
      ifsc_codes: [],
      social_handles: ["@priya_official_support"],
      payment_modes_mentioned: ["gift card"],
      remote_access_apps_mentioned: [],
    },
    risk: {
      score: 45,
      level: "High",
      red_flags: [{ flag: "gift_card_request", weight: 18, present: true }],
      has_payment_mention: true,
      has_remote_access_mention: false,
    },
    blacklist_matches: [],
    classification: {
      fraud_type: "Lottery/Prize scam",
      confidence: 0.69,
      method: "rule_based",
      explanation: "Gift-card-for-prize pattern on a social media impersonation account.",
    },
    self_critique: {
      concerns: ["No domain or payment-instrument indicator beyond the social handle; weaker evidence base than other complaints."],
      confidence_adjustment: -0.1,
      note: "Classification rests mostly on keyword pattern; recommend officer review before escalation.",
    },
    jurisdiction: {
      complainant_state: "Tamil Nadu",
      fund_trail_states: ["Tamil Nadu"],
      crosses_state_line: false,
      recommended_action: "none",
      reasoning: "No payment instrument with bank-branch data was extracted from this complaint.",
    },
    triage_state: "queue_for_review",
    fraud_ring: [],
    officer_confirmed: false,
    golden_hour: computeGoldenHour("2026-12-24T11:40:00+05:30"),
  },
  {
    id: "NCRP-2026-0004",
    filed_at: "2026-12-24T13:21:00+05:30",
    complainant_state: "Tamil Nadu",
    category: "Online and Social Media Related Crime",
    sub_category: "Cyber Bullying Stalking Sexting",
    raw_text: "I had continue received random calls and abusive messages in my whatsapp",
    indicators: {
      urls: [],
      domains: [],
      emails: [],
      upi_ids: [],
      phone_numbers: [],
      bank_accounts: [],
      ifsc_codes: [],
      social_handles: ["whatsapp"],
      payment_modes_mentioned: [],
      remote_access_apps_mentioned: [],
    },
    risk: {
      score: 8,
      level: "Low",
      red_flags: [],
      has_payment_mention: false,
      has_remote_access_mention: false,
    },
    blacklist_matches: [],
    classification: {
      fraud_type: "Benign/legitimate",
      confidence: 0.3,
      method: "rule_based",
      explanation: "No fraud-pattern keywords matched; no payment or domain indicators present.",
    },
    self_critique: {
      concerns: ["No financial-fraud indicators at all — this may be a harassment complaint outside this pipeline's intended scope, not a misclassification."],
      confidence_adjustment: 0,
      note: "Flagged as insufficient signal rather than auto-closed, consistent with the rule that keyword absence alone never yields a 'Benign' verdict.",
    },
    jurisdiction: {
      complainant_state: "Tamil Nadu",
      fund_trail_states: [],
      crosses_state_line: false,
      recommended_action: "none",
      reasoning: "No payment instrument present to trace a fund trail from.",
    },
    triage_state: "insufficient_signal",
    fraud_ring: [],
    officer_confirmed: false,
    golden_hour: computeGoldenHour("2026-12-24T13:21:00+05:30"),
  },
  {
    id: "NCRP-2026-0007",
    filed_at: "2026-12-24T15:05:00+05:30",
    complainant_state: "Karnataka",
    category: "Online Financial Fraud",
    sub_category: "UPI Related Frauds",
    raw_text:
      "A WhatsApp group added me and promoted the same crypto investment scheme, payments went to UPI id scammer123@okaxis as instructed by the group admin",
    indicators: {
      urls: [],
      domains: [],
      emails: [],
      upi_ids: ["scammer123@okaxis"],
      phone_numbers: [],
      bank_accounts: [],
      ifsc_codes: [],
      social_handles: ["whatsapp"],
      payment_modes_mentioned: ["upi", "crypto"],
      remote_access_apps_mentioned: [],
    },
    risk: {
      score: 73,
      level: "Critical",
      red_flags: [{ flag: "crypto_only_payment", weight: 18, present: true }],
      has_payment_mention: true,
      has_remote_access_mention: false,
    },
    blacklist_matches: [],
    classification: {
      fraud_type: "Investment/Trading Scam",
      confidence: 0.8,
      method: "llm",
      explanation: "Same UPI handle and scheme pattern as a linked complaint from another state.",
    },
    self_critique: {
      concerns: [],
      confidence_adjustment: 0,
      note: "Corroborated by fraud-ring correlation with NCRP-2026-0001 — same UPI handle across two states.",
    },
    jurisdiction: {
      complainant_state: "Karnataka",
      fund_trail_states: ["Karnataka", "Tamil Nadu"],
      crosses_state_line: true,
      recommended_action: "notify_nodal_officer_other_state",
      reasoning: "Shares a UPI handle with a Tamil Nadu complaint (NCRP-2026-0001) — same ring, two states.",
    },
    triage_state: "escalate_now",
    fraud_ring: [
      { complaint_id: "NCRP-2026-0001", shared_indicator_type: "upi_id", shared_indicator_value: "scammer123@okaxis" },
    ],
    officer_confirmed: false,
    golden_hour: computeGoldenHour("2026-12-24T15:05:00+05:30"),
  },
];

export const MOCK_SYSTEM_HEALTH: SystemHealth = {
  date: "2026-12-25",
  total_processed: 42,
  rule_based_count: 37,
  llm_count: 5,
  average_confidence: 0.71,
  llm_available: true,
  drift_warning: null,
};

export const MOCK_AUDIT_LOG: AuditLogEntry[] = [
  {
    timestamp: "2026-12-25T09:02:00+05:30",
    officer: { id: "CCPS-CHN-04-118", name: "R. Suresh Kumar", role: "investigating_officer" },
    action: "Confirmed AI classification for complaint NCRP-2026-0002",
    complaint_id: "NCRP-2026-0002",
  },
  {
    timestamp: "2026-12-25T09:18:00+05:30",
    officer: { id: "CCPS-CHN-01-002", name: "M. Lakshmi Priya", role: "nodal_officer" },
    action: "Approved Section 63 BSA certificate for complaint NCRP-2026-0002",
    complaint_id: "NCRP-2026-0002",
  },
  {
    timestamp: "2026-12-25T09:41:00+05:30",
    officer: { id: "CCPS-CHN-04-118", name: "R. Suresh Kumar", role: "investigating_officer" },
    action: "Added domain investquick-returns.com to local watchlist",
  },
];
