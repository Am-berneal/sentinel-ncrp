// Centralized demo scenario constants, pulled from the original design
// mockups' own generated content (same case ID, officer names, amounts, and
// indicator values recur consistently across its 14 page exports), not
// invented fresh per page. Keeping them here once means every page
// tells the same coherent story instead of drifting.

export const OFFICERS = {
  io: { id: "CCPS-CHN-04-118", name: "Insp. K. Thirumalai", role: "investigating_officer" as const },
  nodal: { id: "TN-NOD-004", name: "SP R. Sundaram", role: "nodal_officer" as const },
  nodal2: { id: "CCPS-NODAL-TN-02", name: "DSP M. Aravind", role: "nodal_officer" as const },
  nodal3: { id: "CCPS-NODAL-TN-07", name: "DSP M. Kavitha", role: "nodal_officer" as const },
  io2: { id: "CCPS-CHN-02-055", name: "SI V. Aravind", role: "investigating_officer" as const },
};

export const PRIMARY_CASE = {
  id: "NCRP-31204260048192",
  shortId: "048192",
  filedAt: "25 Dec 2026 · 09:42:18 IST",
  district: "Chennai North",
  category: "UPI / Mule Account Task Fraud",
  reportedLoss: "₹1,48,500",
  riskScore: 84,
  sourceHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  suspectUpi: "ramesh.k89@okaxis",
  secondUpi: "taskpay.nodal@ybl",
  beneficiaryBank: "50100492817364 · HDFC0001842",
  phishingDomain: "tn-task-earn.in",
  suspectMobile: "+91 98407 21943",
  telegramHandle: "@chennai_fx_signals",
  narrative:
    "Victim received a WhatsApp message offering paid 'task' work, was asked to complete UPI payments through a fake portal (tn-task-earn.in) and onboard friends, then found the promised payout never arrived and further payments were demanded to 'unlock' it.",
};

export const FRAUD_RING = {
  clusterId: "CLUSTER-TN-09",
  memberCount: 5,
  totalLoss: "₹6,42,000",
  members: [
    { id: "NCRP-31204260048192", shortId: "048192", amount: "₹1.48L" },
    { id: "NCRP-31204260048241", shortId: "048241", amount: "₹2.10L" },
    { id: "NCRP-31204260048110", shortId: "048110", amount: "₹1.12L" },
    { id: "NCRP-31204260048095", shortId: "048095", amount: "₹0.94L" },
    { id: "NCRP-31204260048177", shortId: "048177", amount: "₹0.78L" },
  ],
};

export const RISK_FLAGS_DETAIL = [
  { label: "3-hop mule fund velocity", points: 34 },
  { label: "Urgent payment demand", points: 26 },
  { label: "Crypto-only payment demand", points: 14 },
  { label: "New phishing domain (<14d)", points: 10 },
];

export const RISK_FLAGS_RING = [
  { label: "3-hop mule fund velocity", points: 34 },
  { label: "Shared VPA across 4 NCRP cases", points: 30 },
  { label: "Active 1930 bank hold window", points: 20 },
];

export const INDICATORS = [
  { type: "Suspect UPI VPA", value: "ramesh.k89@okaxis", confidence: 96, verified: true, confirmedBy: "IO-04 · 14:10" },
  { type: "Beneficiary Bank A/C", value: "50100492817364 · HDFC0001842", confidence: 94, verified: true, confirmedBy: "IO-04 · 14:12" },
  { type: "Suspect Mobile", value: "+91 98407 21943", confidence: 88, verified: false },
  { type: "Phishing Domain", value: "tn-task-earn.in", confidence: 91, verified: false },
  { type: "Telegram Handle", value: "@chennai_fx_signals", confidence: 79, verified: false },
];

export const CLASSIFICATION = {
  assignedCategory: "UPI / Mule Account Task Fraud",
  confidence: 94,
  method: "llm" as const,
  options: [
    "Hybrid Crypto & UPI Investment Scam",
    "UPI / Mule Account Task Fraud",
    "Phishing & Fake Portal Fraud",
  ],
};

export const CASE_CLOSURE_EXAMPLE = {
  id: "NCRP-2026-04821",
  aiSuggestedState: "escalate_now" as const,
  aiFraudType: "Phishing",
  officerAction: "Escalated to Cyber Crime Cell, Chennai",
  dispositionOptions: [
    "Takedown notice issued",
    "Escalated to another agency/jurisdiction",
    "Insufficient evidence — closed",
    "Duplicate of complaint #____",
  ],
};

export const SYSTEM_HEALTH_SCENARIO = {
  reviewFloor: 75,
  sessionAverage: 86.4,
  peakConfidence: 92.1,
  dipTime: "14:02",
  dipValue: 76.2,
  flaggedCount: 6,
  timeline: [
    { t: "08:00", v: 88 },
    { t: "09:00", v: 90 },
    { t: "10:00", v: 89 },
    { t: "11:30", v: 92.1 },
    { t: "12:30", v: 85 },
    { t: "13:30", v: 80 },
    { t: "14:02", v: 76.2 },
    { t: "15:00", v: 84 },
    { t: "16:00", v: 86.4 },
  ],
  weeklyMix: [
    { day: "Mon", ruleBased: 58, llm: 42 },
    { day: "Tue", ruleBased: 60, llm: 40 },
    { day: "Wed", ruleBased: 55, llm: 45 },
    { day: "Thu", ruleBased: 59, llm: 41 },
    { day: "Fri", ruleBased: 68, llm: 32 },
  ],
  events: [
    { time: "14:02:18", event: "LLM API timeout spike (504 Gateway Timeout)", action: "Auto-switched to deterministic rule engine", scope: "6 complaints flagged" },
    { time: "14:11:04", event: "LLM API health probe passed (3 consecutive checks)", action: "Resumed hybrid Rule + LLM routing", scope: "148 ms latency" },
    { time: "11:30:00", event: "Hourly confidence calibration check", action: "Within nominal range (> 85%)", scope: "92.1% peak" },
  ],
};

// Research-grounded addition (not from the original design mockups): NCRP already
// auto-assigns investigating jurisdiction from the complainant's address,
// so this deliberately does NOT reassign jurisdiction. It flags the
// distinct, documented gap — inter-state coordination once a mule-account
// fund trail crosses a state line — cited in a 2024 Rajya Sabha reply and
// field reporting on multi-state cyber-fraud investigation costs.
export const JURISDICTION_FLAGS = [
  {
    complaintId: PRIMARY_CASE.id,
    complainantState: "Tamil Nadu",
    fundTrailStates: ["Tamil Nadu", "Karnataka", "Jharkhand"],
    crossesStateLine: true,
    recommendedAction: "Issue inter-state coordination request to Karnataka & Jharkhand Cyber Cells",
    reasoning:
      "Beneficiary account 50100492817364 (HDFC0001842, Chennai) layered funds within 40 minutes to a Karnataka mule account, then a Jharkhand-registered account before the 1930 freeze window closed — coordination must reach both states before the trail cools.",
  },
  {
    complaintId: "NCRP-31204260048241",
    complainantState: "Tamil Nadu",
    fundTrailStates: ["Tamil Nadu", "Telangana"],
    crossesStateLine: true,
    recommendedAction: "Issue inter-state coordination request to Telangana Cyber Cell",
    reasoning: "Shared VPA ramesh.k89@okaxis layered a second CLUSTER-TN-09 payment to a Hyderabad-based account within the same 48-hour window.",
  },
  {
    complaintId: "NCRP-31204260048110",
    complainantState: "Tamil Nadu",
    fundTrailStates: ["Tamil Nadu"],
    crossesStateLine: false,
    recommendedAction: "No inter-state action needed — fund trail resolved within state",
    reasoning: "Funds were frozen at the first-layer Chennai account before any inter-state transfer occurred.",
  },
];

export const LEGAL_DOC = {
  noticeRef: "TN-CCW/79-3B/2026/48192",
  issuedAt: "25 Dec 2026 · 14:20 IST",
  recipient: "The Nodal Grievance Officer, National Internet Exchange of India (NIXI) / Registrar",
  workstationId: "CCPS-CHN-04-WS-118",
};
