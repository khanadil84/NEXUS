import { CheckCircle2, FlaskConical, Lock, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { apiClient, ApiClientError } from '../api/client';
import { CausalGraphCanvas } from '../components/charts/CausalGraphCanvas';
import { SensitivityTornadoChart } from '../components/charts/SimulationCharts';
import { EvidenceBadge, ReviewRequiredBanner, SimulatedBadge, StatusPill } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';
import { useNexus } from '../context/nexusContextStore';
import type { CausalEdge, CausalNode } from '../types/api';
import {
  causalEdgeKey,
  formatCurrency,
  formatPercent,
  formatSignedCurrency,
  humanizeParameterName,
} from '../utils/formatters';
import { isValidNexusIdentifier } from '../utils/validation';

interface AssessmentEvaluation {
  submittedAt: string;
  decisionId: string;
  correct: boolean;
  details: {
    signalMatch: boolean;
    sensitivityMatch: boolean;
    stressMatch: boolean;
    expectedSignal: string;
    expectedTopDriver: string;
    expectedWorstStress: string;
  };
}

export function ExperimentLabView() {
  const {
    flagsmithStatus,
    participantId,
    assignment,
    lastOutcomeResponse,
    setLastOutcomeResponse,
    latestReport,
    causalGraph,
    causalValidation,
    sensitivityResult,
    stressTestResult,
    loadingMap,
    errors,
    evaluateParticipant,
    executeDecisionReport,
    executeSimulation,
    executeStressTest,
    refreshSystemStatus,
  } = useNexus();

  const [selectedSignal, setSelectedSignal] = useState<string>('');
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  const [selectedWorstStress, setSelectedWorstStress] = useState<string>('');
  const [submittingOutcome, setSubmittingOutcome] = useState(false);
  const [outcomeError, setOutcomeError] = useState<string | null>(null);
  const [assessmentResult, setAssessmentResult] = useState<AssessmentEvaluation | null>(null);

  // Interactive explorer state (used only when assigned experience === 'interactive')
  const [explorerNode, setExplorerNode] = useState<CausalNode | null>(null);
  const [explorerEdge, setExplorerEdge] = useState<CausalEdge | null>(null);
  const [interactiveTab, setInteractiveTab] = useState<'causal' | 'sensitivity' | 'stress'>('causal');

  // Ensure analytical artifacts needed for the decision task are loaded (never calling /outcome automatically)
  useEffect(() => {
    if (!latestReport && !loadingMap.reports) {
      void executeDecisionReport();
    }
    if (!sensitivityResult && !loadingMap.simulation) {
      void executeSimulation();
    }
    if (!stressTestResult && !loadingMap.stress) {
      void executeStressTest();
    }
  }, [
    executeDecisionReport,
    executeSimulation,
    executeStressTest,
    latestReport,
    loadingMap.reports,
    loadingMap.simulation,
    loadingMap.stress,
    sensitivityResult,
    stressTestResult,
  ]);

  const groundTruth = useMemo(() => {
    const reportSignal = latestReport?.decision_summary.model_signal ?? null;
    const topDriver =
      sensitivityResult && sensitivityResult.results.length > 0
        ? [...sensitivityResult.results].sort((a, b) => b.impact_range - a.impact_range)[0]
            .parameter
        : null;
    const stressSource = latestReport?.stress_testing ?? stressTestResult;
    const worstStress =
      stressSource && stressSource.results.length > 0
        ? [...stressSource.results].sort(
            (a, b) => a.mean_profit_difference - b.mean_profit_difference,
          )[0].scenario_id
        : null;
    return { reportSignal, topDriver, worstStress };
  }, [latestReport, sensitivityResult, stressTestResult]);

  const canSubmitAssessment =
    Boolean(assignment) &&
    Boolean(groundTruth.reportSignal && groundTruth.topDriver && groundTruth.worstStress) &&
    Boolean(selectedSignal && selectedDriver && selectedWorstStress) &&
    !submittingOutcome;

  const handleSubmitDecision = async () => {
    if (!canSubmitAssessment || !groundTruth.reportSignal || !groundTruth.topDriver || !groundTruth.worstStress) {
      return;
    }

    setSubmittingOutcome(true);
    setOutcomeError(null);

    const signalMatch = selectedSignal === groundTruth.reportSignal;
    const sensitivityMatch = selectedDriver === groundTruth.topDriver;
    const stressMatch = selectedWorstStress === groundTruth.worstStress;
    const correct = signalMatch && sensitivityMatch && stressMatch;

    const decisionId = `nx_dec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    if (!isValidNexusIdentifier(participantId) || !isValidNexusIdentifier(decisionId)) {
      setOutcomeError('Generated participant or decision identifier failed format validation.');
      setSubmittingOutcome(false);
      return;
    }

    try {
      const response = await apiClient.recordFlagsmithOutcome({
        participant_id: participantId,
        decision_id: decisionId,
        correct,
      });
      setLastOutcomeResponse(response);
      setAssessmentResult({
        submittedAt: new Date().toISOString(),
        decisionId,
        correct,
        details: {
          signalMatch,
          sensitivityMatch,
          stressMatch,
          expectedSignal: groundTruth.reportSignal,
          expectedTopDriver: groundTruth.topDriver,
          expectedWorstStress: groundTruth.worstStress,
        },
      });
    } catch (err) {
      setOutcomeError(
        err instanceof ApiClientError ? err.message : 'Failed to record decision outcome.',
      );
    } finally {
      setSubmittingOutcome(false);
    }
  };

  const experience = assignment?.experience ?? 'control';

  return (
    <div className="space-y-6">
      {/* Experiment Status Header */}
      <Panel>
        <SectionHeader
          title="Experiment Lab — Flagsmith Integration"
          subtitle="Evaluates participant variant assignment for feature nexus_decision_experience and renders the assigned decision experience consistently."
          badge={
            <StatusPill
              tone={flagsmithStatus?.mode === 'live' ? 'blue' : 'amber'}
              label={`Flagsmith: ${flagsmithStatus?.mode ?? 'checking'}`}
            />
          }
          actions={
            <button
              type="button"
              disabled={Boolean(loadingMap.evaluate || loadingMap.health)}
              onClick={() => {
                void refreshSystemStatus();
                void evaluateParticipant();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-600 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingMap.evaluate ? 'animate-spin' : ''}`} />
              Refresh Assignment
            </button>
          }
        />

        {errors.flagsmith && (
          <div className="mb-4">
            <ErrorBanner
              title="Flagsmith Experiment Warning"
              message={errors.flagsmith}
              onRetry={() => void evaluateParticipant()}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Assigned Experience"
            value={assignment ? assignment.experience.toUpperCase() : 'Pending'}
            hint={
              experience === 'interactive'
                ? 'Interactive causal decision explorer'
                : 'Static decision report'
            }
            accent="violet"
            badge={
              <StatusPill
                tone={experience === 'interactive' ? 'violet' : 'blue'}
                label={experience}
              />
            }
          />
          <KpiCard
            label="Experiment Enrollment"
            value={assignment ? (assignment.enrolled ? 'Enrolled' : 'Fallback') : '—'}
            hint={`Variant: ${assignment?.assigned_variant ?? 'default'} • Flag enabled: ${String(
              assignment?.flag_enabled ?? false,
            )}`}
            accent={assignment?.enrolled ? 'emerald' : 'amber'}
          />
          <KpiCard
            label="Experiment Status"
            value={flagsmithStatus?.enabled ? 'Active' : 'Local Fallback'}
            hint={`Feature: ${flagsmithStatus?.feature_name ?? 'nexus_decision_experience'}`}
            accent="blue"
          />
          <KpiCard
            label="Outcome Recording"
            value={
              lastOutcomeResponse
                ? lastOutcomeResponse.recorded
                  ? 'Recorded'
                  : 'Duplicate / Skipped'
                : 'Awaiting Real Decision'
            }
            hint={
              lastOutcomeResponse
                ? `Status: ${lastOutcomeResponse.event_status}`
                : 'Submit completed evaluation below'
            }
            accent={lastOutcomeResponse?.recorded ? 'emerald' : 'amber'}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080d18] px-4 py-3 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-slate-400" />
            <span>Opaque Participant ID:</span>
            <code className="rounded bg-slate-900 px-2 py-0.5 font-mono text-slate-100">
              {participantId}
            </code>
          </div>
          <span className="text-slate-400">
            {assignment?.reason ?? 'Persisted consistently across session & refresh.'}
          </span>
        </div>
      </Panel>

      {/* Assigned Experience Workspace */}
      {loadingMap.evaluate && !assignment ? (
        <LoadingState label="Evaluating Flagsmith experiment assignment..." />
      ) : experience === 'interactive' ? (
        /* INTERACTIVE EXPERIENCE */
        <Panel className="border-violet-500/35">
          <SectionHeader
            title="Interactive Causal Decision Explorer"
            subtitle="Assigned variant: interactive — inspect causal paths, sensitivity drivers, and stress scenarios interactively before submitting your decision."
            badge={<StatusPill tone="violet" label="Experience: interactive" />}
            actions={
              <div className="flex rounded-xl border border-slate-800 bg-[#080d18] p-1 text-xs">
                {(['causal', 'sensitivity', 'stress'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInteractiveTab(tab)}
                    className={`rounded-lg px-3 py-1.5 font-medium capitalize transition ${
                      interactiveTab === tab
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab === 'causal'
                      ? 'Causal Explorer'
                      : tab === 'sensitivity'
                        ? 'Sensitivity Tornado'
                        : 'Stress Scenarios'}
                  </button>
                ))}
              </div>
            }
          />

          {interactiveTab === 'causal' && causalGraph ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <CausalGraphCanvas
                  graph={causalGraph.graph}
                  validation={causalValidation}
                  selectedNodeId={explorerNode?.id ?? null}
                  selectedEdgeKey={explorerEdge ? causalEdgeKey(explorerEdge) : null}
                  onSelectNode={(n) => {
                    setExplorerNode(n);
                    setExplorerEdge(null);
                  }}
                  onSelectEdge={(e) => {
                    setExplorerEdge(e);
                    setExplorerNode(null);
                  }}
                />
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4 text-xs">
                <h4 className="font-semibold text-slate-100">Explorer Inspector</h4>
                {explorerNode ? (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{explorerNode.label}</span>
                      <EvidenceBadge status={explorerNode.evidence_status} />
                    </div>
                    <p className="text-slate-300">{explorerNode.description}</p>
                  </div>
                ) : explorerEdge ? (
                  <div className="mt-3 space-y-2">
                    <div className="font-mono text-violet-300">
                      {explorerEdge.source} &rarr; {explorerEdge.target}
                    </div>
                    <p className="text-slate-300">{explorerEdge.mechanism}</p>
                  </div>
                ) : (
                  <p className="mt-3 text-slate-400">
                    Click any node or edge in the interactive graph to inspect its assumed causal
                    mechanism.
                  </p>
                )}
              </div>
            </div>
          ) : interactiveTab === 'sensitivity' && sensitivityResult ? (
            <SensitivityTornadoChart
              baselineDiff={sensitivityResult.baseline_profit_difference}
              items={sensitivityResult.results}
            />
          ) : interactiveTab === 'stress' && stressTestResult ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {stressTestResult.results.map((s) => (
                <div
                  key={s.scenario_id}
                  className="rounded-xl border border-slate-800 bg-[#080d18] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{s.scenario_name}</span>
                    <span className="font-mono text-rose-300">
                      {formatSignedCurrency(s.mean_profit_difference)}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-400">{s.description}</p>
                  <p className="mt-1.5 font-mono text-slate-300">
                    Alt Win Prob: {formatPercent(s.probability_alternative_more_profitable, 2)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <LoadingState label="Loading interactive explorer data..." />
          )}
        </Panel>
      ) : (
        /* CONTROL EXPERIENCE */
        <Panel className="border-blue-500/30">
          <SectionHeader
            title="Static Decision Report (Control Experience)"
            subtitle="Assigned variant: control — review the static executive decision report before recording your assessment."
            badge={<StatusPill tone="blue" label="Experience: control" />}
          />

          {latestReport ? (
            <div className="space-y-4 text-xs">
              <ReviewRequiredBanner
                status={latestReport.decision_summary.decision_status}
                humanReviewRequired={latestReport.decision_summary.human_review_required}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3.5">
                  <span className="text-slate-400">Model Signal</span>
                  <div className="mt-1 font-mono font-semibold text-slate-100">
                    {latestReport.decision_summary.model_signal}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3.5">
                  <span className="text-slate-400">Alternative Win Probability</span>
                  <div className="mt-1 font-mono font-semibold text-blue-300">
                    {formatPercent(latestReport.decision_summary.alternative_win_probability)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3.5">
                  <span className="text-slate-400">Counterfactual Profit Δ (Mean)</span>
                  <div className="mt-1 font-mono font-semibold text-slate-100">
                    {formatSignedCurrency(
                      latestReport.counterfactual.operating_profit_difference.mean,
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4">
                  <h4 className="font-semibold text-slate-200">Static Report Findings</h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-300">
                    {latestReport.decision_summary.key_findings.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4">
                  <h4 className="font-semibold text-slate-200">Stress Test Summary (Static)</h4>
                  <div className="mt-2 space-y-1.5">
                    {latestReport.stress_testing.results.map((s) => (
                      <div key={s.scenario_id} className="flex justify-between font-mono">
                        <span className="text-slate-300">{s.scenario_name}</span>
                        <span className="text-rose-300">
                          {formatSignedCurrency(s.mean_profit_difference)} (Win:{' '}
                          {formatPercent(s.probability_alternative_more_profitable, 1)})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {sensitivityResult && (
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4">
                  <h4 className="font-semibold text-slate-200">
                    Sensitivity Ranking Table (Static)
                  </h4>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {sensitivityResult.results.map((item) => (
                      <div
                        key={item.parameter}
                        className="flex items-center justify-between rounded-lg border border-slate-800/80 px-3 py-2"
                      >
                        <span className="text-slate-300">
                          {humanizeParameterName(item.parameter)}
                        </span>
                        <span className="font-mono text-violet-300">
                          {formatCurrency(item.impact_range)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="Loading static decision report..."
              description="Generating the control experience report from the backend."
            />
          )}
        </Panel>
      )}

      {/* Real Decision Completion & Outcome Recording */}
      <Panel>
        <SectionHeader
          title="Decision Validation Task & Outcome Submission"
          subtitle="Complete all three objective checks based on the evidence above. Correctness is verified against live backend model criteria before submitting to /api/v1/flagsmith/outcome."
          badge={<SimulatedBadge label="OBJECTIVE CRITERION" />}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4">
            <label
              htmlFor="task-signal"
              className="block text-xs font-semibold text-slate-200"
            >
              1. Which policy does the model signal favor?
            </label>
            <select
              id="task-signal"
              value={selectedSignal}
              onChange={(e) => setSelectedSignal(e.target.value)}
              className="mt-2.5 w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="">Select model signal...</option>
              <option value="baseline_policy_favored_by_simulation">
                Baseline policy favored by simulation
              </option>
              <option value="alternative_policy_favored_by_simulation">
                Alternative policy favored by simulation
              </option>
              <option value="inconclusive_simulation_result">
                Inconclusive simulation result
              </option>
            </select>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4">
            <label
              htmlFor="task-driver"
              className="block text-xs font-semibold text-slate-200"
            >
              2. Which parameter has the largest sensitivity spread?
            </label>
            <select
              id="task-driver"
              value={selectedDriver}
              onChange={(e) => setSelectedDriver(e.target.value)}
              className="mt-2.5 w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="">Select top driver...</option>
              {(sensitivityResult?.results ?? []).map((item) => (
                <option key={item.parameter} value={item.parameter}>
                  {humanizeParameterName(item.parameter)}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4">
            <label
              htmlFor="task-stress"
              className="block text-xs font-semibold text-slate-200"
            >
              3. Which stress scenario causes the largest profit drop?
            </label>
            <select
              id="task-stress"
              value={selectedWorstStress}
              onChange={(e) => setSelectedWorstStress(e.target.value)}
              className="mt-2.5 w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="">Select severest stress scenario...</option>
              {(latestReport?.stress_testing.results ?? stressTestResult?.results ?? []).map(
                (s) => (
                  <option key={s.scenario_id} value={s.scenario_id}>
                    {s.scenario_name}
                  </option>
                ),
              )}
            </select>
          </div>
        </div>

        {outcomeError && (
          <div className="mt-4">
            <ErrorBanner title="Outcome Recording Error" message={outcomeError} />
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <FlaskConical className="h-4 w-4 text-violet-400" />
            <span>
              Outcomes are never auto-marked correct; evaluation runs strictly on submission.
            </span>
          </div>
          <button
            type="button"
            disabled={!canSubmitAssessment}
            onClick={() => void handleSubmitDecision()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {submittingOutcome ? 'Recording Outcome...' : 'Submit Decision & Record Outcome'}
          </button>
        </div>

        {assessmentResult && lastOutcomeResponse && (
          <div className="mt-5 rounded-xl border border-slate-700 bg-[#080d18] p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {assessmentResult.correct ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-amber-400" />
                )}
                <span className="font-semibold text-slate-100">
                  Evaluated Result:{' '}
                  {assessmentResult.correct
                    ? 'All 3 decision criteria matched'
                    : 'One or more criteria did not match'}
                </span>
              </div>
              <StatusPill
                tone={lastOutcomeResponse.recorded ? 'emerald' : 'amber'}
                label={`event_status: ${lastOutcomeResponse.event_status}`}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-800 p-2.5">
                <div className="text-slate-400">Decision ID</div>
                <div className="mt-0.5 font-mono text-slate-200">{assessmentResult.decisionId}</div>
              </div>
              <div className="rounded-lg border border-slate-800 p-2.5">
                <div className="text-slate-400">Recorded / Event Eligible</div>
                <div className="mt-0.5 font-mono text-slate-200">
                  {String(lastOutcomeResponse.recorded)} /{' '}
                  {String(lastOutcomeResponse.event_eligible)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 p-2.5">
                <div className="text-slate-400">Backend Reason</div>
                <div className="mt-0.5 text-slate-200">{lastOutcomeResponse.reason}</div>
              </div>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
