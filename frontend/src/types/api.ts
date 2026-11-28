// TypeScript types derived strictly from http://127.0.0.1:8010/openapi.json
// and observed FastAPI endpoint payloads.

export type EvidenceStatus = 'observed' | 'assumption' | 'estimated' | 'unknown';

export type ExperimentExperience = 'control' | 'interactive';

export interface RootInfoResponse {
  name: string;
  description: string;
  version: string;
  status: string;
}

export interface HealthLiveResponse {
  status: string;
  service: string;
}

export interface HealthReadyResponse {
  status: string;
  service: string;
  checks: Record<string, string>;
}

export interface CausalNode {
  id: string;
  label: string;
  unit: string;
  description: string;
  evidence_status: EvidenceStatus | string;
}

export interface CausalEdge {
  source: string;
  target: string;
  relationship: 'positive' | 'negative' | string;
  mechanism: string;
  evidence_status: EvidenceStatus | string;
}

export interface CausalGraph {
  name: string;
  description: string;
  nodes: CausalNode[];
  edges: CausalEdge[];
}

export interface CausalValidation {
  valid: boolean;
  is_acyclic: boolean;
  node_count: number;
  edge_count: number;
  topological_order: string[];
  cycles: string[][];
}

export interface CausalGraphResponse {
  graph: CausalGraph;
  validation: CausalValidation;
}

export interface SimulationAssumptions {
  baseline_orders: number;
  average_order_value: number;
  gross_margin: number;
  baseline_refund_rate: number;
  extended_refund_rate_delta: number;
  extended_order_volume_uplift: number;
  baseline_support_ticket_rate: number;
  refund_related_tickets_per_refund: number;
  support_cost_per_ticket: number;
  refund_handling_cost: number;
  fraud_loss_rate: number;
}

export interface MetricSummary {
  mean: number;
  median: number;
  p05: number;
  p95: number;
}

export interface ScenarioSummary {
  policy: string;
  orders: MetricSummary;
  refund_rate: MetricSummary;
  gross_sales: MetricSummary;
  refund_amount: MetricSummary;
  net_revenue: MetricSummary;
  refund_handling_cost: MetricSummary;
  support_cost: MetricSummary;
  fraud_loss: MetricSummary;
  operating_profit: MetricSummary;
}

export interface SimulationRequest {
  runs?: number;
  seed?: number;
  assumptions?: Partial<SimulationAssumptions>;
}

export interface SimulationResponse {
  runs: number;
  seed: number;
  assumptions: SimulationAssumptions;
  baseline: ScenarioSummary;
  extended: ScenarioSummary;
  probability_extended_more_profitable: number;
  median_profit_difference: number;
  interpretation: string;
}

export interface SensitivityRequest {
  assumptions: Partial<SimulationAssumptions>;
}

export interface SensitivityItem {
  parameter: string;
  baseline_value: number;
  low_value: number;
  high_value: number;
  profit_difference_at_low: number;
  profit_difference_at_high: number;
  impact_range: number;
}

export interface SensitivityResponse {
  methodology: string;
  baseline_profit_difference: number;
  results: SensitivityItem[];
  interpretation: string;
}

export interface CounterfactualRequest {
  runs?: number;
  seed?: number;
  baseline_policy_name?: string;
  alternative_policy_name?: string;
  assumptions?: Partial<SimulationAssumptions>;
}

export interface CounterfactualMetric {
  mean: number;
  median: number;
  p05: number;
  p95: number;
}

export interface CounterfactualReplayResponse {
  analysis_type: string;
  runs: number;
  seed: number;
  baseline: ScenarioSummary;
  alternative: ScenarioSummary;
  net_revenue_difference: CounterfactualMetric;
  operating_profit_difference: CounterfactualMetric;
  probability_alternative_more_profitable: number;
  assumptions: SimulationAssumptions;
  interpretation: string;
}

export interface StressTestRequest {
  runs?: number;
  seed?: number;
  assumptions?: Partial<SimulationAssumptions>;
}

export interface StressScenarioResult {
  scenario_id: string;
  scenario_name: string;
  description: string;
  changed_assumptions: Record<string, number>;
  baseline_mean_profit: number;
  alternative_mean_profit: number;
  mean_profit_difference: number;
  probability_alternative_more_profitable: number;
  interpretation: string;
}

export interface StressTestResponse {
  analysis_type: string;
  runs_per_scenario: number;
  seed: number;
  scenario_count: number;
  results: StressScenarioResult[];
  overall_interpretation: string;
}

export interface EvidenceMetadata {
  status: EvidenceStatus;
  source?: string | null;
  confidence?: number | null;
  note?: string | null;
}

export interface UncertaintyMapRequest {
  assumptions?: Partial<SimulationAssumptions>;
  evidence?: Record<string, EvidenceMetadata>;
}

export interface UncertaintyItem {
  field_name: string;
  label: string;
  configured_value: number;
  unit: string;
  status: EvidenceStatus;
  source: string | null;
  confidence: number | null;
  note: string | null;
}

export interface UncertaintyMapResponse {
  analysis_type: string;
  total_inputs: number;
  counts: Record<string, number>;
  items: UncertaintyItem[];
  unverified_inputs: string[];
  interpretation: string;
}

export interface DecisionReportRequest {
  runs?: number;
  seed?: number;
  baseline_policy_name?: string;
  alternative_policy_name?: string;
  assumptions?: Partial<SimulationAssumptions>;
  evidence?: Record<string, EvidenceMetadata>;
}

export interface DecisionSummary {
  decision_status: 'review_required' | string;
  model_signal: string;
  alternative_win_probability: number;
  key_findings: string[];
  limitations: string[];
  human_review_required: boolean;
}

export interface DecisionReportResponse {
  report_name: string;
  runs: number;
  seed: number;
  causal_analysis: CausalGraphResponse;
  simulation: SimulationResponse;
  counterfactual: CounterfactualReplayResponse;
  uncertainty: UncertaintyMapResponse;
  stress_testing: StressTestResponse;
  decision_summary: DecisionSummary;
}

export interface FlagsmithStatusResponse {
  enabled: boolean;
  mode: 'live' | 'local_fallback';
  feature_name: string;
  conversion_tracking_ready: boolean;
}

export interface VariantEvaluationRequest {
  participant_id: string;
}

export interface VariantAssignment {
  participant_id: string;
  feature_name: string;
  experience: ExperimentExperience;
  assigned_variant: string | null;
  enrolled: boolean;
  flag_enabled: boolean;
  is_default: boolean;
  experiment_name: string | null;
  reason: string | null;
}

export interface DecisionOutcomeRequest {
  participant_id: string;
  decision_id: string;
  correct: boolean;
}

export interface DecisionOutcomeResponse {
  recorded: boolean;
  duplicate: boolean;
  event_eligible: boolean;
  event_status: string;
  reason: string;
}

export interface ValidationErrorDetail {
  loc: Array<string | number>;
  msg: string;
  type: string;
}

export interface ApiTelemetryEntry {
  id: string;
  method: 'GET' | 'POST';
  endpoint: string;
  status: number | null;
  ok: boolean;
  durationMs: number;
  timestamp: string;
  errorMessage: string | null;
}
