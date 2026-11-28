import { AlertTriangle, Play, ShieldAlert } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { SimulatedBadge, StatusPill } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';
import { useNexus } from '../context/nexusContextStore';
import {
  formatCurrency,
  formatPercent,
  formatSignedCurrency,
  humanizeParameterName,
} from '../utils/formatters';
import { validateSimulationInputs } from '../utils/validation';

export function StressTestingView() {
  const {
    assumptions,
    runs,
    setRuns,
    seed,
    setSeed,
    stressTestResult,
    loadingMap,
    errors,
    executeStressTest,
  } = useNexus();

  useEffect(() => {
    if (!stressTestResult && !loadingMap.stress && !errors.stress) {
      void executeStressTest();
    }
  }, [errors.stress, executeStressTest, loadingMap.stress, stressTestResult]);

  const validationErrors = useMemo(
    () => validateSimulationInputs({ assumptions, runs, seed }),
    [assumptions, runs, seed],
  );
  const hasErrors = Object.keys(validationErrors).length > 0;

  const severestScenario = useMemo(() => {
    if (!stressTestResult || stressTestResult.results.length === 0) return null;
    return [...stressTestResult.results].sort(
      (a, b) => a.mean_profit_difference - b.mean_profit_difference,
    )[0];
  }, [stressTestResult]);

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeader
          title="Adverse Scenario Stress Testing"
          subtitle="Evaluate baseline vs alternative refund policies under hypothetical adverse shocks (demand downturn, refund surge, support cost increase, fraud surge, margin compression)."
          badge={<SimulatedBadge label="HYPOTHETICAL STRESS TEST" />}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#080d18] px-3 py-1.5 text-xs">
                <label className="text-slate-400" htmlFor="stress-runs">
                  Runs
                </label>
                <input
                  id="stress-runs"
                  type="number"
                  min={100}
                  max={50000}
                  step={100}
                  value={Number.isFinite(runs) ? runs : ''}
                  onChange={(e) =>
                    setRuns(e.target.value === '' ? Number.NaN : Number(e.target.value))
                  }
                  className="w-20 bg-transparent font-mono text-slate-100 outline-none"
                />
                <span className="text-slate-700">|</span>
                <label className="text-slate-400" htmlFor="stress-seed">
                  Seed
                </label>
                <input
                  id="stress-seed"
                  type="number"
                  min={0}
                  step={1}
                  value={Number.isFinite(seed) ? seed : ''}
                  onChange={(e) =>
                    setSeed(e.target.value === '' ? Number.NaN : Number(e.target.value))
                  }
                  className="w-16 bg-transparent font-mono text-slate-100 outline-none"
                />
              </div>

              <button
                type="button"
                disabled={Boolean(loadingMap.stress) || hasErrors}
                onClick={() => void executeStressTest()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {loadingMap.stress ? 'Running Stress Suite...' : 'Run Stress Scenarios'}
              </button>
            </div>
          }
        />

        {(validationErrors.runs || validationErrors.seed) && (
          <p className="mb-3 text-xs text-rose-400">
            {validationErrors.runs ?? validationErrors.seed}
          </p>
        )}

        {errors.stress && (
          <ErrorBanner
            title="Stress Testing Error"
            message={errors.stress}
            onRetry={() => void executeStressTest()}
          />
        )}

        {loadingMap.stress && !stressTestResult ? (
          <LoadingState label="Running hypothetical stress scenarios..." />
        ) : stressTestResult ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <KpiCard
                label="Scenarios Evaluated"
                value={String(stressTestResult.scenario_count)}
                hint={`${stressTestResult.runs_per_scenario.toLocaleString()} runs/scenario • Seed ${stressTestResult.seed}`}
                accent="blue"
              />
              <KpiCard
                label="Highest Downside Risk"
                value={severestScenario ? severestScenario.scenario_name : '—'}
                hint={
                  severestScenario
                    ? `Mean Δ: ${formatSignedCurrency(severestScenario.mean_profit_difference)}`
                    : undefined
                }
                accent="rose"
                badge={<StatusPill tone="rose" label="Risk Focus" />}
              />
              <KpiCard
                label="Lowest Alt Win Probability"
                value={
                  severestScenario
                    ? formatPercent(severestScenario.probability_alternative_more_profitable)
                    : '—'
                }
                hint="Probability alternative beats baseline under worst shock"
                accent="amber"
                badge={<SimulatedBadge />}
              />
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3.5 text-xs leading-relaxed text-amber-100/90">
              <span className="font-semibold text-amber-200">Overall Stress Assessment:</span>{' '}
              {stressTestResult.overall_interpretation}
            </div>

            {/* Scenario Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {stressTestResult.results.map((scenario) => {
                const highRisk =
                  scenario.probability_alternative_more_profitable < 0.1 ||
                  scenario.mean_profit_difference < -5000;

                return (
                  <div
                    key={scenario.scenario_id}
                    className={`rounded-2xl border p-4 transition ${
                      highRisk
                        ? 'border-rose-500/40 bg-rose-950/15'
                        : 'border-slate-800 bg-[#080d18]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <ShieldAlert
                            className={`h-4 w-4 ${highRisk ? 'text-rose-400' : 'text-amber-400'}`}
                          />
                          <h3 className="text-sm font-semibold text-white">
                            {scenario.scenario_name}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{scenario.description}</p>
                      </div>
                      <StatusPill
                        tone={highRisk ? 'rose' : 'amber'}
                        label={highRisk ? 'High Downside Risk' : 'Moderate Risk'}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Object.entries(scenario.changed_assumptions).map(([param, val]) => (
                        <span
                          key={param}
                          className="rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                        >
                          {humanizeParameterName(param)}: {val}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-800/80 bg-[#070b14] p-3 text-xs sm:grid-cols-4">
                      <div>
                        <div className="text-slate-400">Baseline Mean</div>
                        <div className="mt-0.5 font-mono text-blue-300 tabular-nums">
                          {formatCurrency(scenario.baseline_mean_profit)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Alt Mean</div>
                        <div className="mt-0.5 font-mono text-violet-300 tabular-nums">
                          {formatCurrency(scenario.alternative_mean_profit)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Mean Δ</div>
                        <div
                          className={`mt-0.5 font-mono font-semibold tabular-nums ${
                            scenario.mean_profit_difference >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {formatSignedCurrency(scenario.mean_profit_difference)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Alt Win Prob</div>
                        <div className="mt-0.5 font-mono font-semibold text-slate-100 tabular-nums">
                          {formatPercent(scenario.probability_alternative_more_profitable, 2)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-start gap-2 text-xs text-slate-300">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{scenario.interpretation}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <EmptyState
            title="No stress test results yet"
            description="Run stress testing to inspect scenario resilience under hypothetical shocks."
          />
        )}
      </Panel>
    </div>
  );
}
