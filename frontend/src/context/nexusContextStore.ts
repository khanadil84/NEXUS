import { createContext, useContext } from 'react';
import type {
  ApiTelemetryEntry,
  CausalGraphResponse,
  CausalValidation,
  CounterfactualReplayResponse,
  DecisionOutcomeResponse,
  DecisionReportResponse,
  EvidenceMetadata,
  FlagsmithStatusResponse,
  HealthLiveResponse,
  HealthReadyResponse,
  RootInfoResponse,
  SensitivityResponse,
  SimulationAssumptions,
  SimulationResponse,
  StressTestResponse,
  UncertaintyMapResponse,
  VariantAssignment,
} from '../types/api';

export type NavSectionId =
  | 'overview'
  | 'causal-graph'
  | 'simulation'
  | 'counterfactual'
  | 'stress-testing'
  | 'uncertainty'
  | 'reports'
  | 'experiment-lab'
  | 'system-status';

export const NAV_PATHS: Record<NavSectionId, string> = {
  overview: '/overview',
  'causal-graph': '/causal-graph',
  simulation: '/simulation',
  counterfactual: '/counterfactual',
  'stress-testing': '/stress-testing',
  uncertainty: '/uncertainty',
  reports: '/reports',
  'experiment-lab': '/experiment-lab',
  'system-status': '/system-status',
};

export interface RecentDecisionReportEntry {
  id: string;
  generatedAt: string;
  report: DecisionReportResponse;
}

export interface EndpointErrors {
  health?: string | null;
  causal?: string | null;
  simulation?: string | null;
  sensitivity?: string | null;
  counterfactual?: string | null;
  stress?: string | null;
  uncertainty?: string | null;
  reports?: string | null;
  flagsmith?: string | null;
}

export interface NexusContextValue {
  activeSection: NavSectionId;
  navigate: (section: NavSectionId) => void;
  selectedDomain: string;
  setSelectedDomain: (domain: string) => void;

  assumptions: SimulationAssumptions;
  setAssumptions: (next: SimulationAssumptions) => void;
  runs: number;
  setRuns: (runs: number) => void;
  seed: number;
  setSeed: (seed: number) => void;
  baselinePolicyName: string;
  setBaselinePolicyName: (name: string) => void;
  alternativePolicyName: string;
  setAlternativePolicyName: (name: string) => void;
  evidenceOverrides: Record<string, EvidenceMetadata>;
  setEvidenceOverrides: (next: Record<string, EvidenceMetadata>) => void;

  rootInfo: RootInfoResponse | null;
  healthLive: HealthLiveResponse | null;
  healthReady: HealthReadyResponse | null;
  flagsmithStatus: FlagsmithStatusResponse | null;
  participantId: string;
  assignment: VariantAssignment | null;
  lastOutcomeResponse: DecisionOutcomeResponse | null;
  setLastOutcomeResponse: (res: DecisionOutcomeResponse | null) => void;

  causalGraph: CausalGraphResponse | null;
  causalValidation: CausalValidation | null;
  simulationResult: SimulationResponse | null;
  sensitivityResult: SensitivityResponse | null;
  counterfactualResult: CounterfactualReplayResponse | null;
  stressTestResult: StressTestResponse | null;
  uncertaintyResult: UncertaintyMapResponse | null;
  latestReport: DecisionReportResponse | null;
  recentReports: RecentDecisionReportEntry[];

  initializing: boolean;
  loadingMap: Record<string, boolean>;
  errors: EndpointErrors;
  telemetry: ApiTelemetryEntry[];
  lastSuccessAt: string | null;

  refreshSystemStatus: () => Promise<void>;
  refreshCausal: () => Promise<void>;
  executeSimulation: (custom?: {
    assumptions?: SimulationAssumptions;
    runs?: number;
    seed?: number;
  }) => Promise<void>;
  executeCounterfactual: (custom?: {
    assumptions?: SimulationAssumptions;
    runs?: number;
    seed?: number;
    baselinePolicyName?: string;
    alternativePolicyName?: string;
  }) => Promise<void>;
  executeStressTest: (custom?: {
    assumptions?: SimulationAssumptions;
    runs?: number;
    seed?: number;
  }) => Promise<void>;
  executeUncertaintyMap: (custom?: {
    assumptions?: SimulationAssumptions;
    evidence?: Record<string, EvidenceMetadata>;
  }) => Promise<void>;
  executeDecisionReport: (custom?: {
    assumptions?: SimulationAssumptions;
    runs?: number;
    seed?: number;
    baselinePolicyName?: string;
    alternativePolicyName?: string;
    evidence?: Record<string, EvidenceMetadata>;
  }) => Promise<DecisionReportResponse | null>;
  evaluateParticipant: () => Promise<VariantAssignment | null>;
  clearTelemetryErrors: () => void;
}

export const NexusContext = createContext<NexusContextValue | null>(null);

export function useNexus(): NexusContextValue {
  const ctx = useContext(NexusContext);
  if (!ctx) {
    throw new Error('useNexus must be used within a NexusProvider');
  }
  return ctx;
}
