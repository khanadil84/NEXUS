import type {
  ApiTelemetryEntry,
  CausalGraphResponse,
  CausalValidation,
  CounterfactualReplayResponse,
  CounterfactualRequest,
  DecisionOutcomeRequest,
  DecisionOutcomeResponse,
  DecisionReportRequest,
  DecisionReportResponse,
  FlagsmithStatusResponse,
  HealthLiveResponse,
  HealthReadyResponse,
  RootInfoResponse,
  SensitivityRequest,
  SensitivityResponse,
  SimulationRequest,
  SimulationResponse,
  StressTestRequest,
  StressTestResponse,
  UncertaintyMapRequest,
  UncertaintyMapResponse,
  ValidationErrorDetail,
  VariantAssignment,
  VariantEvaluationRequest,
} from '../types/api';

export class ApiClientError extends Error {
  readonly status: number | null;
  readonly endpoint: string;
  readonly details?: ValidationErrorDetail[];

  constructor(
    message: string,
    endpoint: string,
    status: number | null = null,
    details?: ValidationErrorDetail[],
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.endpoint = endpoint;
    this.status = status;
    this.details = details;
  }
}

type TelemetryListener = (entry: ApiTelemetryEntry) => void;

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/$/, '');

class NexusApiClient {
  private listeners = new Set<TelemetryListener>();
  private requestCounter = 0;

  subscribeTelemetry(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitTelemetry(entry: ApiTelemetryEntry): void {
    for (const listener of this.listeners) {
      listener(entry);
    }
  }

  private resolveUrl(path: string): string {
    if (!API_BASE_URL) {
      return path;
    }
    return `${API_BASE_URL}${path}`;
  }

  private async request<TResponse>(
    method: 'GET' | 'POST',
    endpoint: string,
    body?: unknown,
    timeoutMs = 20000,
  ): Promise<TResponse> {
    const startedAt = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    const id = `req_${++this.requestCounter}_${Date.now()}`;

    try {
      const response = await fetch(this.resolveUrl(endpoint), {
        method,
        headers:
          body !== undefined
            ? { 'Content-Type': 'application/json', Accept: 'application/json' }
            : { Accept: 'application/json' },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const durationMs = Math.round(performance.now() - startedAt);
      const contentType = response.headers.get('content-type') ?? '';
      const isJson = contentType.includes('application/json');
      const payload = isJson ? await response.json() : await response.text();

      if (!response.ok) {
        let errorMessage = `Request failed with status ${response.status}`;
        let details: ValidationErrorDetail[] | undefined;

        if (payload && typeof payload === 'object' && 'detail' in payload) {
          const detail = (payload as { detail: unknown }).detail;
          if (typeof detail === 'string') {
            errorMessage = detail;
          } else if (Array.isArray(detail)) {
            details = detail as ValidationErrorDetail[];
            errorMessage = details
              .map((d) => `${d.loc.join('.')}: ${d.msg}`)
              .join('; ');
          }
        }

        this.emitTelemetry({
          id,
          method,
          endpoint,
          status: response.status,
          ok: false,
          durationMs,
          timestamp: new Date().toISOString(),
          errorMessage,
        });

        throw new ApiClientError(errorMessage, endpoint, response.status, details);
      }

      this.emitTelemetry({
        id,
        method,
        endpoint,
        status: response.status,
        ok: true,
        durationMs,
        timestamp: new Date().toISOString(),
        errorMessage: null,
      });

      return payload as TResponse;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }

      const durationMs = Math.round(performance.now() - startedAt);
      const isAbort = error instanceof DOMException && error.name === 'AbortError';
      const errorMessage = isAbort
        ? `Request timed out after ${Math.round(timeoutMs / 1000)}s`
        : error instanceof Error
          ? error.message
          : 'Network error while reaching NEXUS backend';

      this.emitTelemetry({
        id,
        method,
        endpoint,
        status: null,
        ok: false,
        durationMs,
        timestamp: new Date().toISOString(),
        errorMessage,
      });

      throw new ApiClientError(errorMessage, endpoint, null);
    } finally {
      window.clearTimeout(timer);
    }
  }

  // Health & Service Metadata
  getRootInfo(): Promise<RootInfoResponse> {
    const path = API_BASE_URL ? '/' : '/nexus-root';
    return this.request<RootInfoResponse>('GET', path);
  }

  getHealthLive(): Promise<HealthLiveResponse> {
    return this.request<HealthLiveResponse>('GET', '/api/v1/health/live');
  }

  getHealthReady(): Promise<HealthReadyResponse> {
    return this.request<HealthReadyResponse>('GET', '/api/v1/health/ready');
  }

  // Causal Core
  getCausalGraph(): Promise<CausalGraphResponse> {
    return this.request<CausalGraphResponse>('GET', '/api/v1/causal/graph');
  }

  getCausalValidation(): Promise<CausalValidation> {
    return this.request<CausalValidation>('GET', '/api/v1/causal/validate');
  }

  // Simulation & Sensitivity
  runSimulation(payload: SimulationRequest): Promise<SimulationResponse> {
    return this.request<SimulationResponse>('POST', '/api/v1/simulation/run', payload);
  }

  runSensitivity(payload: SensitivityRequest): Promise<SensitivityResponse> {
    return this.request<SensitivityResponse>('POST', '/api/v1/simulation/sensitivity', payload);
  }

  // Counterfactual Replay
  runCounterfactual(payload: CounterfactualRequest): Promise<CounterfactualReplayResponse> {
    return this.request<CounterfactualReplayResponse>('POST', '/api/v1/counterfactual/replay', payload);
  }

  // Stress Testing
  runStressTest(payload: StressTestRequest): Promise<StressTestResponse> {
    return this.request<StressTestResponse>('POST', '/api/v1/stress-testing/run', payload);
  }

  // Uncertainty Map
  getUncertaintyMap(payload: UncertaintyMapRequest): Promise<UncertaintyMapResponse> {
    return this.request<UncertaintyMapResponse>('POST', '/api/v1/uncertainty/map', payload);
  }

  // Decision Reports
  generateDecisionReport(payload: DecisionReportRequest): Promise<DecisionReportResponse> {
    return this.request<DecisionReportResponse>('POST', '/api/v1/decision-reports/generate', payload, 35000);
  }

  // Flagsmith Experiment
  getFlagsmithStatus(): Promise<FlagsmithStatusResponse> {
    return this.request<FlagsmithStatusResponse>('GET', '/api/v1/flagsmith/status');
  }

  evaluateFlagsmith(payload: VariantEvaluationRequest): Promise<VariantAssignment> {
    return this.request<VariantAssignment>('POST', '/api/v1/flagsmith/evaluate', payload);
  }

  recordFlagsmithOutcome(payload: DecisionOutcomeRequest): Promise<DecisionOutcomeResponse> {
    return this.request<DecisionOutcomeResponse>('POST', '/api/v1/flagsmith/outcome', payload);
  }
}

export const apiClient = new NexusApiClient();
