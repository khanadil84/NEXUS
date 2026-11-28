import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiClient, ApiClientError } from '../api/client';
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
import { DEFAULT_ASSUMPTIONS, isValidNexusIdentifier } from '../utils/validation';
import {
  type EndpointErrors,
  NAV_PATHS,
  type NavSectionId,
  NexusContext,
  type NexusContextValue,
  type RecentDecisionReportEntry,
} from './nexusContextStore';

function resolveSectionFromPath(pathname: string): NavSectionId {
  const normalized = pathname.replace(/\/+$/, '') || '/overview';
  for (const [id, path] of Object.entries(NAV_PATHS)) {
    if (path === normalized) {
      return id as NavSectionId;
    }
  }
  return 'overview';
}

const PARTICIPANT_STORAGE_KEY = 'nexus_participant_id';

function getOrCreateParticipantId(): string {
  try {
    const existing = window.localStorage.getItem(PARTICIPANT_STORAGE_KEY);
    if (existing && isValidNexusIdentifier(existing)) {
      return existing;
    }
    const raw =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    const created = `nx_part_${raw.slice(0, 20)}`;
    window.localStorage.setItem(PARTICIPANT_STORAGE_KEY, created);
    return created;
  } catch {
    return `nx_part_${Date.now().toString(36)}`;
  }
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Unexpected API error';
}

export function NexusProvider({ children }: { children: ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSectionId>(() =>
    resolveSectionFromPath(window.location.pathname),
  );
  const [selectedDomain, setSelectedDomain] = useState<string>('E-commerce Refund Policy');

  const [assumptions, setAssumptions] = useState<SimulationAssumptions>(DEFAULT_ASSUMPTIONS);
  const [runs, setRuns] = useState<number>(5000);
  const [seed, setSeed] = useState<number>(42);
  const [baselinePolicyName, setBaselinePolicyName] = useState<string>('7-day refund policy');
  const [alternativePolicyName, setAlternativePolicyName] = useState<string>('30-day refund policy');
  const [evidenceOverrides, setEvidenceOverrides] = useState<Record<string, EvidenceMetadata>>({});

  const [rootInfo, setRootInfo] = useState<RootInfoResponse | null>(null);
  const [healthLive, setHealthLive] = useState<HealthLiveResponse | null>(null);
  const [healthReady, setHealthReady] = useState<HealthReadyResponse | null>(null);
  const [flagsmithStatus, setFlagsmithStatus] = useState<FlagsmithStatusResponse | null>(null);
  const [participantId] = useState<string>(() => getOrCreateParticipantId());
  const [assignment, setAssignment] = useState<VariantAssignment | null>(null);
  const [lastOutcomeResponse, setLastOutcomeResponse] = useState<DecisionOutcomeResponse | null>(null);

  const [causalGraph, setCausalGraph] = useState<CausalGraphResponse | null>(null);
  const [causalValidation, setCausalValidation] = useState<CausalValidation | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResponse | null>(null);
  const [sensitivityResult, setSensitivityResult] = useState<SensitivityResponse | null>(null);
  const [counterfactualResult, setCounterfactualResult] =
    useState<CounterfactualReplayResponse | null>(null);
  const [stressTestResult, setStressTestResult] = useState<StressTestResponse | null>(null);
  const [uncertaintyResult, setUncertaintyResult] = useState<UncertaintyMapResponse | null>(null);
  const [latestReport, setLatestReport] = useState<DecisionReportResponse | null>(null);
  const [recentReports, setRecentReports] = useState<RecentDecisionReportEntry[]>([]);

  const [initializing, setInitializing] = useState<boolean>(true);
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<EndpointErrors>({});
  const [telemetry, setTelemetry] = useState<ApiTelemetryEntry[]>([]);
  const [lastSuccessAt, setLastSuccessAt] = useState<string | null>(null);

  const inFlightRef = useRef<Record<string, boolean>>({});

  const setLoading = useCallback((key: string, value: boolean) => {
    inFlightRef.current[key] = value;
    setLoadingMap((prev) => ({ ...prev, [key]: value }));
  }, []);

  useEffect(() => {
    return apiClient.subscribeTelemetry((entry) => {
      setTelemetry((prev) => [entry, ...prev].slice(0, 60));
      if (entry.ok) {
        setLastSuccessAt(entry.timestamp);
      }
    });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveSection(resolveSectionFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((section: NavSectionId) => {
    setActiveSection(section);
    const nextPath = NAV_PATHS[section];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ section }, '', nextPath);
    }
  }, []);

  const refreshSystemStatus = useCallback(async () => {
    if (inFlightRef.current.health) return;
    setLoading('health', true);
    try {
      const [rootRes, liveRes, readyRes, flagRes] = await Promise.allSettled([
        apiClient.getRootInfo(),
        apiClient.getHealthLive(),
        apiClient.getHealthReady(),
        apiClient.getFlagsmithStatus(),
      ]);

      const healthErrors: string[] = [];
      if (rootRes.status === 'fulfilled') setRootInfo(rootRes.value);
      else healthErrors.push(extractErrorMessage(rootRes.reason));

      if (liveRes.status === 'fulfilled') setHealthLive(liveRes.value);
      else healthErrors.push(extractErrorMessage(liveRes.reason));

      if (readyRes.status === 'fulfilled') setHealthReady(readyRes.value);
      else healthErrors.push(extractErrorMessage(readyRes.reason));

      if (flagRes.status === 'fulfilled') {
        setFlagsmithStatus(flagRes.value);
        setErrors((prev) => ({ ...prev, flagsmith: null }));
      } else {
        setErrors((prev) => ({ ...prev, flagsmith: extractErrorMessage(flagRes.reason) }));
      }

      setErrors((prev) => ({
        ...prev,
        health: healthErrors.length > 0 ? healthErrors[0] : null,
      }));
    } finally {
      setLoading('health', false);
    }
  }, [setLoading]);

  const refreshCausal = useCallback(async () => {
    if (inFlightRef.current.causal) return;
    setLoading('causal', true);
    try {
      const [graphRes, validateRes] = await Promise.allSettled([
        apiClient.getCausalGraph(),
        apiClient.getCausalValidation(),
      ]);
      const causalErrors: string[] = [];
      if (graphRes.status === 'fulfilled') {
        setCausalGraph(graphRes.value);
        if (graphRes.value.graph.name) {
          setSelectedDomain(graphRes.value.graph.name);
        }
      } else {
        causalErrors.push(extractErrorMessage(graphRes.reason));
      }

      if (validateRes.status === 'fulfilled') {
        setCausalValidation(validateRes.value);
      } else {
        causalErrors.push(extractErrorMessage(validateRes.reason));
      }

      setErrors((prev) => ({
        ...prev,
        causal: causalErrors.length > 0 ? causalErrors.join(' | ') : null,
      }));
    } finally {
      setLoading('causal', false);
    }
  }, [setLoading]);

  const executeSimulation = useCallback(
    async (custom?: { assumptions?: SimulationAssumptions; runs?: number; seed?: number }) => {
      if (inFlightRef.current.simulation) return;
      const usedAssumptions = custom?.assumptions ?? assumptions;
      const usedRuns = custom?.runs ?? runs;
      const usedSeed = custom?.seed ?? seed;

      setLoading('simulation', true);
      try {
        const [simRes, sensRes] = await Promise.allSettled([
          apiClient.runSimulation({
            runs: usedRuns,
            seed: usedSeed,
            assumptions: usedAssumptions,
          }),
          apiClient.runSensitivity({ assumptions: usedAssumptions }),
        ]);

        if (simRes.status === 'fulfilled') {
          setSimulationResult(simRes.value);
          setErrors((prev) => ({ ...prev, simulation: null }));
        } else {
          setErrors((prev) => ({ ...prev, simulation: extractErrorMessage(simRes.reason) }));
        }

        if (sensRes.status === 'fulfilled') {
          setSensitivityResult(sensRes.value);
          setErrors((prev) => ({ ...prev, sensitivity: null }));
        } else {
          setErrors((prev) => ({ ...prev, sensitivity: extractErrorMessage(sensRes.reason) }));
        }
      } finally {
        setLoading('simulation', false);
      }
    },
    [assumptions, runs, seed, setLoading],
  );

  const executeCounterfactual = useCallback(
    async (custom?: {
      assumptions?: SimulationAssumptions;
      runs?: number;
      seed?: number;
      baselinePolicyName?: string;
      alternativePolicyName?: string;
    }) => {
      if (inFlightRef.current.counterfactual) return;
      setLoading('counterfactual', true);
      try {
        const result = await apiClient.runCounterfactual({
          runs: custom?.runs ?? runs,
          seed: custom?.seed ?? seed,
          baseline_policy_name: custom?.baselinePolicyName ?? baselinePolicyName,
          alternative_policy_name: custom?.alternativePolicyName ?? alternativePolicyName,
          assumptions: custom?.assumptions ?? assumptions,
        });
        setCounterfactualResult(result);
        setErrors((prev) => ({ ...prev, counterfactual: null }));
      } catch (err) {
        setErrors((prev) => ({ ...prev, counterfactual: extractErrorMessage(err) }));
      } finally {
        setLoading('counterfactual', false);
      }
    },
    [alternativePolicyName, assumptions, baselinePolicyName, runs, seed, setLoading],
  );

  const executeStressTest = useCallback(
    async (custom?: { assumptions?: SimulationAssumptions; runs?: number; seed?: number }) => {
      if (inFlightRef.current.stress) return;
      setLoading('stress', true);
      try {
        const result = await apiClient.runStressTest({
          runs: custom?.runs ?? runs,
          seed: custom?.seed ?? seed,
          assumptions: custom?.assumptions ?? assumptions,
        });
        setStressTestResult(result);
        setErrors((prev) => ({ ...prev, stress: null }));
      } catch (err) {
        setErrors((prev) => ({ ...prev, stress: extractErrorMessage(err) }));
      } finally {
        setLoading('stress', false);
      }
    },
    [assumptions, runs, seed, setLoading],
  );

  const executeUncertaintyMap = useCallback(
    async (custom?: {
      assumptions?: SimulationAssumptions;
      evidence?: Record<string, EvidenceMetadata>;
    }) => {
      if (inFlightRef.current.uncertainty) return;
      setLoading('uncertainty', true);
      try {
        const usedEvidence = custom?.evidence ?? evidenceOverrides;
        const result = await apiClient.getUncertaintyMap({
          assumptions: custom?.assumptions ?? assumptions,
          evidence: Object.keys(usedEvidence).length > 0 ? usedEvidence : undefined,
        });
        setUncertaintyResult(result);
        setErrors((prev) => ({ ...prev, uncertainty: null }));
      } catch (err) {
        setErrors((prev) => ({ ...prev, uncertainty: extractErrorMessage(err) }));
      } finally {
        setLoading('uncertainty', false);
      }
    },
    [assumptions, evidenceOverrides, setLoading],
  );

  const executeDecisionReport = useCallback(
    async (custom?: {
      assumptions?: SimulationAssumptions;
      runs?: number;
      seed?: number;
      baselinePolicyName?: string;
      alternativePolicyName?: string;
      evidence?: Record<string, EvidenceMetadata>;
    }) => {
      if (inFlightRef.current.reports) return null;
      setLoading('reports', true);
      try {
        const usedEvidence = custom?.evidence ?? evidenceOverrides;
        const result = await apiClient.generateDecisionReport({
          runs: custom?.runs ?? runs,
          seed: custom?.seed ?? seed,
          baseline_policy_name: custom?.baselinePolicyName ?? baselinePolicyName,
          alternative_policy_name: custom?.alternativePolicyName ?? alternativePolicyName,
          assumptions: custom?.assumptions ?? assumptions,
          evidence: Object.keys(usedEvidence).length > 0 ? usedEvidence : undefined,
        });
        setLatestReport(result);
        setRecentReports((prev) => [
          {
            id: `rep_${Date.now()}`,
            generatedAt: new Date().toISOString(),
            report: result,
          },
          ...prev,
        ].slice(0, 10));
        setErrors((prev) => ({ ...prev, reports: null }));
        return result;
      } catch (err) {
        setErrors((prev) => ({ ...prev, reports: extractErrorMessage(err) }));
        return null;
      } finally {
        setLoading('reports', false);
      }
    },
    [alternativePolicyName, assumptions, baselinePolicyName, evidenceOverrides, runs, seed, setLoading],
  );

  const evaluateParticipant = useCallback(async () => {
    if (inFlightRef.current.evaluate) return assignment;
    setLoading('evaluate', true);
    try {
      const result = await apiClient.evaluateFlagsmith({ participant_id: participantId });
      setAssignment(result);
      setErrors((prev) => ({ ...prev, flagsmith: null }));
      return result;
    } catch (err) {
      setErrors((prev) => ({ ...prev, flagsmith: extractErrorMessage(err) }));
      return null;
    } finally {
      setLoading('evaluate', false);
    }
  }, [assignment, participantId, setLoading]);

  const clearTelemetryErrors = useCallback(() => {
    setTelemetry((prev) => prev.filter((item) => item.ok));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      setInitializing(true);
      await Promise.allSettled([
        refreshSystemStatus(),
        refreshCausal(),
        evaluateParticipant(),
        executeSimulation(),
        executeCounterfactual(),
        executeUncertaintyMap(),
      ]);
      if (!cancelled) {
        setInitializing(false);
      }
    }
    void bootstrap();
    return () => {
      cancelled = true;
    };
    // Run once on initial app mount to hydrate live backend state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<NexusContextValue>(
    () => ({
      activeSection,
      navigate,
      selectedDomain,
      setSelectedDomain,
      assumptions,
      setAssumptions,
      runs,
      setRuns,
      seed,
      setSeed,
      baselinePolicyName,
      setBaselinePolicyName,
      alternativePolicyName,
      setAlternativePolicyName,
      evidenceOverrides,
      setEvidenceOverrides,
      rootInfo,
      healthLive,
      healthReady,
      flagsmithStatus,
      participantId,
      assignment,
      lastOutcomeResponse,
      setLastOutcomeResponse,
      causalGraph,
      causalValidation,
      simulationResult,
      sensitivityResult,
      counterfactualResult,
      stressTestResult,
      uncertaintyResult,
      latestReport,
      recentReports,
      initializing,
      loadingMap,
      errors,
      telemetry,
      lastSuccessAt,
      refreshSystemStatus,
      refreshCausal,
      executeSimulation,
      executeCounterfactual,
      executeStressTest,
      executeUncertaintyMap,
      executeDecisionReport,
      evaluateParticipant,
      clearTelemetryErrors,
    }),
    [
      activeSection,
      alternativePolicyName,
      assignment,
      assumptions,
      baselinePolicyName,
      causalGraph,
      causalValidation,
      clearTelemetryErrors,
      counterfactualResult,
      errors,
      evaluateParticipant,
      evidenceOverrides,
      executeCounterfactual,
      executeDecisionReport,
      executeSimulation,
      executeStressTest,
      executeUncertaintyMap,
      flagsmithStatus,
      healthLive,
      healthReady,
      initializing,
      lastOutcomeResponse,
      lastSuccessAt,
      latestReport,
      loadingMap,
      navigate,
      participantId,
      recentReports,
      refreshCausal,
      refreshSystemStatus,
      rootInfo,
      runs,
      seed,
      selectedDomain,
      sensitivityResult,
      simulationResult,
      stressTestResult,
      telemetry,
      uncertaintyResult,
    ],
  );

  return <NexusContext.Provider value={value}>{children}</NexusContext.Provider>;
}
