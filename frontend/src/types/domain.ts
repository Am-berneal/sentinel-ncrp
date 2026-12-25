// Shared domain types for SENTINEL-NCRP. Mirrors the shape produced by
// the Python backend (extractor.py / risk_scoring.py / blacklist_check.py
// / classification.py via api/main.py), so the frontend's types track the
// real pipeline's field names rather than an invented, parallel schema.

export type TriageState = "escalate_now" | "queue_for_review" | "insufficient_signal";

export type ClassificationMethod = "rule_based" | "llm";

export type OfficerRole = "investigating_officer" | "nodal_officer";

export interface Officer {
  id: string;
  name: string;
  role: OfficerRole;
}

export interface ExtractedIndicators {
  urls: string[];
  domains: string[];
  emails: string[];
  upi_ids: string[];
  phone_numbers: string[];
  bank_accounts: string[];
  ifsc_codes: string[];
  social_handles: string[];
  payment_modes_mentioned: string[];
  remote_access_apps_mentioned: string[];
}

export interface RedFlag {
  flag: string;
  weight: number;
  present: boolean;
}

export interface RiskAssessment {
  score: number;
  level: string;
  red_flags: RedFlag[];
  has_payment_mention: boolean;
  has_remote_access_mention: boolean;
}

export interface BlacklistMatch {
  domain: string;
  status: "trusted" | "reported" | "blacklisted" | "lookalike_of_trusted" | "unknown";
  matched_against?: string;
  similarity?: number;
}

export interface Classification {
  fraud_type: string;
  confidence: number;
  method: ClassificationMethod;
  explanation: string;
}

export interface SelfCritique {
  concerns: string[];
  confidence_adjustment: number;
  note: string;
}

export interface GoldenHourStatus {
  elapsed_minutes: number;
  band: "critical_window" | "golden_hour" | "extended_window" | "degraded_window";
  likelihood_note: string;
  minutes_remaining_in_golden_hour: number;
}

export interface PipelineConfig {
  red_flag_weights: Record<string, number>;
  red_flag_weight_total: number;
  lookalike_similarity_threshold: number;
  max_complaint_text_length: number;
}

export interface AIFeedbackStats {
  indicator_confirmations: number;
  indicator_rejections_false_positive: number;
  false_positive_rate_pct: number | null; // null = not enough dispositions logged yet, not "0%"
}

export interface StatsOverview {
  total_complaints: number;
  escalated_count: number;
  in_fraud_ring_count: number;
  blacklisted_domain_count: number;
  within_golden_hour_count: number;
  average_risk_score: number;
  ai_feedback: AIFeedbackStats;
}

export interface CertificatePart {
  role: string;
  declarant_placeholder: string;
  source_type: string;
  device_particulars: string;
  statement: string;
  hash_algorithm: string;
  hash_value: string;
  signature_block_placeholder: string;
}

export interface EvidenceCertificate {
  complaint_id: string;
  part_a: CertificatePart;
  part_b: CertificatePart;
  legal_citation: string;
  status: string;
  human_action_required: string;
}

export interface TakedownNotice {
  complaint_id: string;
  can_draft_notice: boolean;
  notice_ref: string;
  issued_at: string;
  recipient_placeholder: string;
  issuing_officer_rank_placeholder: string;
  stated_reason: string;
  compliance_window: string;
  unlawful_domains: string[];
  associated_handles: string[];
  legal_citation: string;
  body_text: string;
  reason_if_not_draftable: string;
  status: string;
  human_action_required: string;
}

export interface LegalDocuments {
  certificate: EvidenceCertificate;
  takedown_notice: TakedownNotice;
}

export interface JurisdictionFlag {
  complainant_state: string;
  fund_trail_states: string[];
  crosses_state_line: boolean;
  recommended_action: "none" | "notify_nodal_officer_other_state" | "initiate_interstate_coordination";
  reasoning: string;
}

export interface FraudRingMember {
  complaint_id: string;
  shared_indicator_type: "upi_id" | "phone_number" | "domain" | "bank_account";
  shared_indicator_value: string;
}

export interface Complaint {
  id: string;
  filed_at: string;
  complainant_state: string;
  category: string;
  sub_category: string;
  raw_text: string;
  indicators: ExtractedIndicators;
  risk: RiskAssessment;
  blacklist_matches: BlacklistMatch[];
  classification: Classification;
  self_critique: SelfCritique;
  jurisdiction: JurisdictionFlag;
  triage_state: TriageState;
  fraud_ring: FraudRingMember[];
  officer_confirmed: boolean;
  confirmed_by?: Officer;
  confirmed_at?: string;
  golden_hour: GoldenHourStatus;
}

export interface SystemHealth {
  date: string;
  total_processed: number;
  rule_based_count: number;
  llm_count: number;
  average_confidence: number;
  llm_available: boolean;
  drift_warning: string | null;
}

export interface AuditLogEntry {
  timestamp: string;
  officer: Officer;
  action: string;
  complaint_id?: string;
}
