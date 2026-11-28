import { ArrowRight, FileCheck2, PlayCircle, RefreshCw } from 'lucide-react';
import { useNexus } from '../context/nexusContextStore';
import { formatCurrency, formatDateTime, formatPercent, formatSignedCurrency } from '../utils/formatters';
import {
  EvidenceBadge,
  ReviewRequiredBanner,
  SimulatedBadge,
  StatusPill,
} from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';

export function OverviewView() {
  const {
    navigate,
    selectedDomain,
    rootInfo,
    healthLive,
    healthReady,
    flagsmithStatus,
    assignment,
    simulationResult,
    counterfactualResult,
    uncertaintyResult,
    recentReports,
    loadingMap,
    errors,
    refreshSystemStatus,
    executeSimulation,
    executeCounterfactual,
    executeUncertaintyMap,
    executeDecisionReport,
  } = useNexus();

  const isHealthy = healthLive?.status === 'alive' && healthReady?.status === 'ready';
  const simProfitDiff =
    simulationResult
      ? simulationResult.extended.operating_profit.mean -
        simulationResult.baseline.operating_profit.mean
      : null;

  return (
    <div className="space-y-6">
      {/* Top Executive Banner */}
      <Panel className="border-slate-800 bg-gradient-to-br from-[#0e1628] via-[#0d1322] to-[#12132a]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                Active Decision Domain
              </span>
              <span className="text-xs text-slate-400">
                {rootInfo?.name ?? 'NEXUS'} v{rootInfo?.version ?? '0.1.0'}
              </span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-white">
              {selectedDomain} Decision Laboratory
            </h2>
            <p className="max-w-2xl text-sm text-slate-400">
              Model causal assumptions, test counterfactual policy trajectories, stress-test
              downside risks, and document unverified evidence before human decision sign-off.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={Boolean(loadingMap.simulation || loadingMap.counterfactual)}
              onClick={() => {
                void refreshSystemStatus();
                void executeSimulation();
                void executeCounterfactual();
                void executeUncertaintyMap();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Live Signals
            </button>
            <button
              type="button"
              disabled={Boolean(loadingMap.reports)}
              onClick={async () => {
                await executeDecisionReport();
                navigate('reports');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-950/50 transition hover:from-blue-500 hover:to-violet-500 disabled:opacity-50"
            >
              <PlayCircle className="h-4 w-4" />
              {loadingMap.reports ? 'Generating...' : 'Generate Decision Report'}
            </button>
          </div>
        </div>
      </Panel>

      {/* Primary Status Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Backend Status"
          value={isHealthy ? 'Operational' : errors.health ? 'Unavailable' : 'Checking...'}
          hint={
            healthReady
              ? `Readiness: ${healthReady.status} • Liveness: ${healthLive?.status ?? '—'}`
              : errors.health ?? 'Awaiting /api/v1/health/ready'
          }
          accent={isHealthy ? 'emerald' : 'rose'}
          badge={<StatusPill ok={isHealthy} label={isHealthy ? 'Live' : 'Alert'} />}
        />

        <KpiCard
          label="Flagsmith Connection"
          value={flagsmithStatus ? (flagsmithStatus.enabled ? 'Connected' : 'Fallback') : '—'}
          hint={
            flagsmithStatus
              ? `Mode: ${flagsmithStatus.mode} • Feature: ${flagsmithStatus.feature_name}`
              : errors.flagsmith ?? 'Fetching Flagsmith status'
          }
          accent={flagsmithStatus?.mode === 'live' ? 'blue' : 'amber'}
          badge={
            <StatusPill
              tone={flagsmithStatus?.mode === 'live' ? 'blue' : 'amber'}
              label={flagsmithStatus?.mode ?? 'pending'}
            />
          }
        />

        <KpiCard
          label="Experiment Status"
          value={assignment ? assignment.experience.toUpperCase() : 'Pending'}
          hint={
            assignment
              ? `${assignment.enrolled ? 'Enrolled' : 'Not enrolled'} • Variant: ${
                  assignment.assigned_variant ?? 'default'
                }`
              : 'Evaluating participant assignment'
          }
          accent="violet"
          badge={
            assignment && (
              <StatusPill
                tone={assignment.enrolled ? 'violet' : 'slate'}
                label={assignment.enrolled ? 'Enrolled' : 'Fallback'}
              />
            )
          }
        />

        <KpiCard
          label="Uncertainty Status"
          value={
            uncertaintyResult
              ? `${uncertaintyResult.unverified_inputs.length} / ${uncertaintyResult.total_inputs} Unverified`
              : '—'
          }
          hint={
            uncertaintyResult
              ? `Observed: ${uncertaintyResult.counts.observed ?? 0} • Assumption: ${
                  uncertaintyResult.counts.assumption ?? 0
                }`
              : 'Awaiting uncertainty audit'
          }
          accent="amber"
          badge={<EvidenceBadge status="assumption" />}
        />
      </div>

      {/* Latest Simulation & Counterfactual Results */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <SectionHeader
            title="Latest Multiverse Simulation"
            subtitle="Baseline vs Extended policy across Monte Carlo draws"
            badge={<SimulatedBadge />}
            actions={
              <button
                type="button"
                onClick={() => navigate('simulation')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Open Simulator <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />
          {errors.simulation && (
            <ErrorBanner message={errors.simulation} onRetry={() => void executeSimulation()} />
          )}
          {loadingMap.simulation && !simulationResult ? (
            <LoadingState label="Running simulation..." />
          ) : simulationResult ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
                  <div className="text-[11px] text-slate-400">Baseline Mean Profit</div>
                  <div className="mt-1 text-base font-semibold text-blue-300 tabular-nums">
                    {formatCurrency(simulationResult.baseline.operating_profit.mean)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
                  <div className="text-[11px] text-slate-400">Extended Mean Profit</div>
                  <div className="mt-1 text-base font-semibold text-violet-300 tabular-nums">
                    {formatCurrency(simulationResult.extended.operating_profit.mean)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
                  <div className="text-[11px] text-slate-400">Alt Win Probability</div>
                  <div className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                    {formatPercent(simulationResult.probability_extended_more_profitable)}
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-[#080d18]/80 p-3 text-xs leading-relaxed text-slate-300">
                <span className="font-semibold text-violet-300">SIMULATED:</span>{' '}
                {simulationResult.interpretation} Median profit delta:{' '}
                <span className="font-mono text-slate-100">
                  {formatSignedCurrency(simulationResult.median_profit_difference)}
                </span>{' '}
                (mean delta: {simProfitDiff !== null ? formatSignedCurrency(simProfitDiff) : '—'}) across{' '}
                {simulationResult.runs.toLocaleString()} runs (seed {simulationResult.seed}).
              </div>
            </div>
          ) : (
            <EmptyState
              title="No simulation run yet"
              description="Run a Monte Carlo simulation to compare baseline and alternative policies."
            />
          )}
        </Panel>

        <Panel>
          <SectionHeader
            title="Latest Counterfactual Replay"
            subtitle="Paired outcomes under shared simulated market draws"
            badge={<SimulatedBadge label="SIMULATED COUNTERFACTUAL" />}
            actions={
              <button
                type="button"
                onClick={() => navigate('counterfactual')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Open Replay <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />
          {errors.counterfactual && (
            <ErrorBanner
              message={errors.counterfactual}
              onRetry={() => void executeCounterfactual()}
            />
          )}
          {loadingMap.counterfactual && !counterfactualResult ? (
            <LoadingState label="Replaying counterfactual..." />
          ) : counterfactualResult ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
                  <div className="text-[11px] text-slate-400">Net Revenue Delta (Med)</div>
                  <div className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                    {formatSignedCurrency(counterfactualResult.net_revenue_difference.median)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
                  <div className="text-[11px] text-slate-400">Profit Delta (Med)</div>
                  <div className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                    {formatSignedCurrency(counterfactualResult.operating_profit_difference.median)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
                  <div className="text-[11px] text-slate-400">P(Alt &gt; Baseline)</div>
                  <div className="mt-1 text-base font-semibold text-violet-300 tabular-nums">
                    {formatPercent(counterfactualResult.probability_alternative_more_profitable)}
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-[#080d18]/80 p-3 text-xs leading-relaxed text-slate-300">
                <span className="font-semibold text-violet-300">SIMULATED:</span>{' '}
                {counterfactualResult.interpretation} P05–P95 profit difference:{' '}
                <span className="font-mono text-slate-100">
                  {formatSignedCurrency(counterfactualResult.operating_profit_difference.p05)} to{' '}
                  {formatSignedCurrency(counterfactualResult.operating_profit_difference.p95)}
                </span>
                . Modeled counterfactual only — not proof of real-world causality.
              </div>
            </div>
          ) : (
            <EmptyState
              title="No counterfactual replay yet"
              description="Compare paired policy outcomes under identical simulated market conditions."
            />
          )}
        </Panel>
      </div>

      {/* Uncertainty Summary & Recent Decision Reports */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-2">
          <SectionHeader
            title="Evidence & Uncertainty"
            subtitle="Breakdown of model input grounding"
            actions={
              <button
                type="button"
                onClick={() => navigate('uncertainty')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Inspect <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />
          {errors.uncertainty && (
            <ErrorBanner
              message={errors.uncertainty}
              onRetry={() => void executeUncertaintyMap()}
            />
          )}
          {uncertaintyResult ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                {(['observed', 'assumption', 'estimated', 'unknown'] as const).map((cat) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080d18] px-3 py-2.5"
                  >
                    <EvidenceBadge status={cat} />
                    <span className="text-lg font-semibold text-slate-100 tabular-nums">
                      {uncertaintyResult.counts[cat] ?? 0}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                {uncertaintyResult.interpretation}
              </p>
            </div>
          ) : (
            <LoadingState label="Auditing evidence map..." />
          )}
        </Panel>

        <Panel className="lg:col-span-3">
          <SectionHeader
            title="Recent Decision Reports"
            subtitle="Session reports generated from live backend assessments"
            actions={
              <button
                type="button"
                onClick={() => navigate('reports')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Reports Center <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />
          {recentReports.length === 0 ? (
            <EmptyState
              title="No decision reports generated in this session"
              description="Generate a unified decision report combining causal validation, simulation, counterfactual replay, stress testing, and uncertainty checks."
              action={
                <button
                  type="button"
                  disabled={Boolean(loadingMap.reports)}
                  onClick={() => void executeDecisionReport()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <FileCheck2 className="h-4 w-4" />
                  Generate First Report
                </button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {recentReports.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-[#080d18] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-100">
                        {entry.report.report_name}
                      </span>
                      <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                        {entry.report.decision_summary.decision_status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Signal: {entry.report.decision_summary.model_signal} • Alt Win Prob:{' '}
                      {formatPercent(entry.report.decision_summary.alternative_win_probability)} •{' '}
                      Generated {formatDateTime(entry.generatedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('reports')}
                    className="shrink-0 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
                  >
                    View Report
                  </button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <ReviewRequiredBanner />
    </div>
  );
}
