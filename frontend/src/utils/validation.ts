import type { SimulationAssumptions } from '../types/api';

export const DEFAULT_ASSUMPTIONS: SimulationAssumptions = {
  baseline_orders: 10000,
  average_order_value: 75.0,
  gross_margin: 0.4,
  baseline_refund_rate: 0.08,
  extended_refund_rate_delta: 0.025,
  extended_order_volume_uplift: 0.02,
  baseline_support_ticket_rate: 0.04,
  refund_related_tickets_per_refund: 0.35,
  support_cost_per_ticket: 4.5,
  refund_handling_cost: 3.0,
  fraud_loss_rate: 0.008,
};

export interface AssumptionFieldMeta {
  key: keyof SimulationAssumptions;
  label: string;
  description: string;
  unit: 'orders' | 'USD' | 'ratio' | 'tickets/refund';
  step: number;
  min?: number;
  exclusiveMin?: number;
  max?: number;
  integer?: boolean;
  group: 'policy' | 'commerce' | 'operations';
}

export const ASSUMPTION_FIELDS: AssumptionFieldMeta[] = [
  {
    key: 'extended_order_volume_uplift',
    label: 'Extended Order Volume Uplift',
    description: 'Assumed relative order lift under the extended refund window (e.g. 0.02 = +2%).',
    unit: 'ratio',
    step: 0.005,
    min: -0.5,
    max: 2.0,
    group: 'policy',
  },
  {
    key: 'extended_refund_rate_delta',
    label: 'Extended Refund Rate Change',
    description: 'Absolute change in refund rate under the extended policy (e.g. 0.025 = +2.5 pp).',
    unit: 'ratio',
    step: 0.005,
    min: -1.0,
    max: 1.0,
    group: 'policy',
  },
  {
    key: 'baseline_orders',
    label: 'Baseline Orders',
    description: 'Expected baseline order count per evaluation period.',
    unit: 'orders',
    step: 250,
    exclusiveMin: 0,
    integer: true,
    group: 'commerce',
  },
  {
    key: 'average_order_value',
    label: 'Average Order Value',
    description: 'Average gross revenue per order in USD.',
    unit: 'USD',
    step: 1,
    exclusiveMin: 0,
    group: 'commerce',
  },
  {
    key: 'gross_margin',
    label: 'Gross Margin',
    description: 'Share of net sales retained after COGS (0 < margin <= 1).',
    unit: 'ratio',
    step: 0.01,
    exclusiveMin: 0,
    max: 1.0,
    group: 'commerce',
  },
  {
    key: 'baseline_refund_rate',
    label: 'Baseline Refund Rate',
    description: 'Baseline share of orders resulting in refunds (0 to 1).',
    unit: 'ratio',
    step: 0.005,
    min: 0,
    max: 1.0,
    group: 'commerce',
  },
  {
    key: 'baseline_support_ticket_rate',
    label: 'Baseline Support Ticket Rate',
    description: 'Non-refund support tickets generated per order.',
    unit: 'ratio',
    step: 0.005,
    min: 0,
    max: 1.0,
    group: 'operations',
  },
  {
    key: 'refund_related_tickets_per_refund',
    label: 'Tickets per Refund',
    description: 'Additional support tickets created per refunded order.',
    unit: 'tickets/refund',
    step: 0.05,
    min: 0,
    group: 'operations',
  },
  {
    key: 'support_cost_per_ticket',
    label: 'Support Cost per Ticket',
    description: 'Unit customer support handling cost in USD.',
    unit: 'USD',
    step: 0.25,
    min: 0,
    group: 'operations',
  },
  {
    key: 'refund_handling_cost',
    label: 'Refund Handling Cost',
    description: 'Operational processing and logistics cost per refund in USD.',
    unit: 'USD',
    step: 0.25,
    min: 0,
    group: 'operations',
  },
  {
    key: 'fraud_loss_rate',
    label: 'Fraud Loss Rate',
    description: 'Share of gross sales lost to refund/payment abuse (0 to 1).',
    unit: 'ratio',
    step: 0.001,
    min: 0,
    max: 1.0,
    group: 'operations',
  },
];

export type AssumptionValidationErrors = Partial<
  Record<keyof SimulationAssumptions | 'runs' | 'seed' | 'baseline_policy_name' | 'alternative_policy_name', string>
>;

export function validateSimulationInputs(params: {
  assumptions: SimulationAssumptions;
  runs?: number;
  seed?: number;
  baselinePolicyName?: string;
  alternativePolicyName?: string;
}): AssumptionValidationErrors {
  const errors: AssumptionValidationErrors = {};

  if (params.runs !== undefined) {
    if (!Number.isInteger(params.runs) || params.runs < 100 || params.runs > 50000) {
      errors.runs = 'Runs must be an integer between 100 and 50,000.';
    }
  }

  if (params.seed !== undefined) {
    if (!Number.isInteger(params.seed) || params.seed < 0) {
      errors.seed = 'Seed must be a non-negative integer.';
    }
  }

  if (params.baselinePolicyName !== undefined && !params.baselinePolicyName.trim()) {
    errors.baseline_policy_name = 'Baseline policy name is required.';
  }

  if (params.alternativePolicyName !== undefined && !params.alternativePolicyName.trim()) {
    errors.alternative_policy_name = 'Alternative policy name is required.';
  }

  for (const field of ASSUMPTION_FIELDS) {
    const value = params.assumptions[field.key];
    if (!Number.isFinite(value)) {
      errors[field.key] = `${field.label} must be a valid number.`;
      continue;
    }
    if (field.integer && !Number.isInteger(value)) {
      errors[field.key] = `${field.label} must be an integer.`;
      continue;
    }
    if (field.exclusiveMin !== undefined && value <= field.exclusiveMin) {
      errors[field.key] = `${field.label} must be greater than ${field.exclusiveMin}.`;
      continue;
    }
    if (field.min !== undefined && value < field.min) {
      errors[field.key] = `${field.label} must be at least ${field.min}.`;
      continue;
    }
    if (field.max !== undefined && value > field.max) {
      errors[field.key] = `${field.label} must be at most ${field.max}.`;
      continue;
    }
  }

  return errors;
}

const IDENTIFIER_REGEX = /^[A-Za-z0-9._:-]+$/;

export function isValidNexusIdentifier(id: string): boolean {
  return id.length >= 8 && id.length <= 128 && IDENTIFIER_REGEX.test(id);
}
