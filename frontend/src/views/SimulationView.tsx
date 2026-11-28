import { Info } from 'lucide-react';
import { useMemo } from 'react';
import {
  ComparisonRangeChart,
  ProfitDistributionChart,
  SensitivityTornadoChart,
} from '../components/charts/SimulationCharts';
import { AssumptionsForm } from '../components/ui/AssumptionsForm';
import { SimulatedBadge } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';
import { useNexus } from '../context/nexusContextStore';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatSignedCurrency,
  humanizeParameterName,
} from '../utils/formatters';
import { validateSimulationInputs } from '../utils/validation';

export function SimulationView() {
  const {
    assumptions,
    setAssumptions,
    runs,
    setRuns,
    seed,
    setSeed,
    simulationResult,
    sensitivityResult,
    loadingMap,
    errors,
    executeSimulation,
  } = useNexus();

  const validationErrors = useMemo(
    () => validateSimulationInputs({ assumptions, runs, seed }),
    [assumptions, runs, seed],
  );

  const profitMeanDelta = simulationResult
    ? simulationResult.extended.operating_profit.mean -
      simulationResult.baseline.operating_profit.mean
    : null;

  return (
    <div className="space-y-6">
      {/* Assumption Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-violet-500/30 bg-violet-500/8 p-4 text-xs leading-relaxed text-violet-100/90">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
        <div>
          <span className="font-semibold text-violet-200">
            SIMULATED — Conditional on Configured Assumptions:
          </span>{' '}
          All Multiverse Simulation and Sensitivity outputs below are model simulations generated
          from the parameters you configure (comparing the baseline 7-day refund window against the
          extended 30-day refund window). They are not empirical forecasts.
        </div>
      </div>

      {/* Decision Control Panel */}
      <Panel>
        <SectionHeader
          title="Simulation Decision Control Panel"
          subtitle="Configure refund policy window parameters (7-day baseline vs 30-day extended uplift & refund delta), commerce metrics, support costs, runs, and seed."
          badge={<SimulatedBadge label="MODEL PARAMETERS" />}
        />

        <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-[#080d18] p-3.5 sm:grid-cols-2">
          <div>
            <div className="text-[11px] font-semibold tracking-wide text-blue-300 uppercase">
              Baseline Refund Policy Window
            </div>
            <p className="mt-0.5 text-sm font-medium text-slate-100">
              {simulationResult?.baseline.policy ?? '7-day refund policy'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Uses baseline orders and baseline refund rate.
            </p>
          </div>
          <div>
            <div className="text-[11px] font-semibold tracking-wide text-violet-300 uppercase">
              Alternative Refund Policy Window
            </div>
            <p className="mt-0.5 text-sm font-medium text-slate-100">
              {simulationResult?.extended.policy ?? '30-day refund policy'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Applies order volume uplift and refund rate change parameters below.
            </p>
          </div>
        </div>

        <AssumptionsForm
          assumptions={assumptions}
          onAssumptionsChange={setAssumptions}
          runs={runs}
          onRunsChange={setRuns}
          seed={seed}
          onSeedChange={setSeed}
          errors={validationErrors}
          loading={Boolean(loadingMap.simulation)}
          submitLabel="Run Multiverse Simulation & Sensitivity"
          onSubmit={() => void executeSimulation()}
        />
      </Panel>

      {errors.simulation && (
        <ErrorBanner
          title="Simulation Endpoint Error"
          message={errors.simulation}
          onRetry={() => void executeSimulation()}
        />
      )}

      {loadingMap.simulation && !simulationResult ? (
        <LoadingState label="Executing Monte Carlo multiverse simulation..." />
      ) : simulationResult ? (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Baseline Profit (Mean)"
              value={formatCurrency(simulationResult.baseline.operating_profit.mean)}
              hint={`Median: ${formatCurrency(simulationResult.baseline.operating_profit.median)} • P05–P95: ${formatCurrency(simulationResult.baseline.operating_profit.p05, true)}–${formatCurrency(simulationResult.baseline.operating_profit.p95, true)}`}
              accent="blue"
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="Alternative Profit (Mean)"
              value={formatCurrency(simulationResult.extended.operating_profit.mean)}
              hint={`Median: ${formatCurrency(simulationResult.extended.operating_profit.median)} • P05–P95: ${formatCurrency(simulationResult.extended.operating_profit.p05, true)}–${formatCurrency(simulationResult.extended.operating_profit.p95, true)}`}
              accent="violet"
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="Profit Comparison (Median Δ)"
              value={formatSignedCurrency(simulationResult.median_profit_difference)}
              hint={`Mean Δ: ${profitMeanDelta !== null ? formatSignedCurrency(profitMeanDelta) : '—'}`}
              accent={simulationResult.median_profit_difference >= 0 ? 'emerald' : 'amber'}
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="P(Alternative > Baseline)"
              value={formatPercent(simulationResult.probability_extended_more_profitable)}
              hint={`${simulationResult.runs.toLocaleString()} simulated runs • Seed ${simulationResult.seed}`}
              accent="violet"
              badge={<SimulatedBadge />}
            />
          </div>

          <Panel>
            <p className="text-sm text-slate-200">
              <span className="mr-2 rounded bg-violet-500/20 px-2 py-0.5 text-xs font-semibold text-violet-300">
                SIMULATED INTERPRETATION
              </span>
              {simulationResult.interpretation}
            </p>
          </Panel>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Panel>
              <SectionHeader
                title="Operating Profit Distribution"
                subtitle="Simulated uncertainty profile across baseline and extended policies"
                badge={<SimulatedBadge />}
              />
              <ProfitDistributionChart
                baseline={simulationResult.baseline.operating_profit}
                alternative={simulationResult.extended.operating_profit}
                baselineLabel={simulationResult.baseline.policy}
                alternativeLabel={simulationResult.extended.policy}
              />
            </Panel>

            <Panel>
              <SectionHeader
                title="P05–P95 Financial Component Ranges"
                subtitle="Median marker inside 5th–95th percentile bands"
                badge={<SimulatedBadge />}
              />
              <ComparisonRangeChart
                rows={[
                  {
                    label: 'Operating Profit',
                    baseline: simulationResult.baseline.operating_profit,
                    alternative: simulationResult.extended.operating_profit,
                    baselineName: simulationResult.baseline.policy,
                    alternativeName: simulationResult.extended.policy,
                  },
                  {
                    label: 'Net Revenue',
                    baseline: simulationResult.baseline.net_revenue,
                    alternative: simulationResult.extended.net_revenue,
                    baselineName: simulationResult.baseline.policy,
                    alternativeName: simulationResult.extended.policy,
                  },
                  {
                    label: 'Refund Amount',
                    baseline: simulationResult.baseline.refund_amount,
                    alternative: simulationResult.extended.refund_amount,
                    baselineName: simulationResult.baseline.policy,
                    alternativeName: simulationResult.extended.policy,
                  },
                  {
                    label: 'Support & Handling Costs',
                    baseline: simulationResult.baseline.support_cost,
                    alternative: simulationResult.extended.support_cost,
                    baselineName: simulationResult.baseline.policy,
                    alternativeName: simulationResult.extended.policy,
                  },
                ]}
              />
            </Panel>
          </div>

          {/* Full Scenario Comparison Table */}
          <Panel>
            <SectionHeader
              title="Detailed Policy Metric Comparison"
              subtitle="All figures are SIMULATED and conditional on configured assumptions"
              badge={<SimulatedBadge />}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Metric</th>
                    <th className="py-2.5 pr-4 font-medium">{simulationResult.baseline.policy} (Mean)</th>
                    <th className="py-2.5 pr-4 font-medium">{simulationResult.baseline.policy} (P05–P95)</th>
                    <th className="py-2.5 pr-4 font-medium">{simulationResult.extended.policy} (Mean)</th>
                    <th className="py-2.5 font-medium">{simulationResult.extended.policy} (P05–P95)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 tabular-nums">
                  {[
                    { key: 'orders', label: 'Orders', fmt: (v: number) => formatNumber(v, 0) },
                    { key: 'refund_rate', label: 'Refund Rate', fmt: (v: number) => formatPercent(v, 2) },
                    { key: 'gross_sales', label: 'Gross Sales', fmt: (v: number) => formatCurrency(v) },
                    { key: 'refund_amount', label: 'Refund Amount', fmt: (v: number) => formatCurrency(v) },
                    { key: 'net_revenue', label: 'Net Revenue', fmt: (v: number) => formatCurrency(v) },
                    {
                      key: 'refund_handling_cost',
                      label: 'Refund Handling Cost',
                      fmt: (v: number) => formatCurrency(v),
                    },
                    { key: 'support_cost', label: 'Support Cost', fmt: (v: number) => formatCurrency(v) },
                    { key: 'fraud_loss', label: 'Fraud Loss', fmt: (v: number) => formatCurrency(v) },
                    {
                      key: 'operating_profit',
                      label: 'Operating Profit',
                      fmt: (v: number) => formatCurrency(v),
                    },
                  ].map((row) => {
                    const b = simulationResult.baseline[
                      row.key as keyof typeof simulationResult.baseline
                    ] as { mean: number; p05: number; p95: number };
                    const a = simulationResult.extended[
                      row.key as keyof typeof simulationResult.extended
                    ] as { mean: number; p05: number; p95: number };
                    return (
                      <tr key={row.key} className="hover:bg-slate-900/40">
                        <td className="py-2.5 pr-4 font-medium text-slate-200">{row.label}</td>
                        <td className="py-2.5 pr-4 font-mono text-blue-300">{row.fmt(b.mean)}</td>
                        <td className="py-2.5 pr-4 font-mono text-slate-400">
                          {row.fmt(b.p05)} – {row.fmt(b.p95)}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-violet-300">{row.fmt(a.mean)}</td>
                        <td className="py-2.5 font-mono text-slate-400">
                          {row.fmt(a.p05)} – {row.fmt(a.p95)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <EmptyState
          title="No simulation results available"
          description="Submit the simulation parameters above to run Monte Carlo scenarios."
        />
      )}

      {/* Sensitivity Ranking */}
      <Panel>
        <SectionHeader
          title="Parameter Sensitivity Ranking"
          subtitle="One-at-a-time deterministic sensitivity from POST /api/v1/simulation/sensitivity"
          badge={<SimulatedBadge label="SENSITIVITY" />}
        />
        {errors.sensitivity && (
          <ErrorBanner message={errors.sensitivity} onRetry={() => void executeSimulation()} />
        )}
        {sensitivityResult ? (
          <div className="space-y-5">
            <p className="text-xs leading-relaxed text-slate-400">{sensitivityResult.methodology}</p>
            <SensitivityTornadoChart
              baselineDiff={sensitivityResult.baseline_profit_difference}
              items={sensitivityResult.results}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Rank</th>
                    <th className="py-2 pr-4 font-medium">Parameter</th>
                    <th className="py-2 pr-4 font-medium">Base</th>
                    <th className="py-2 pr-4 font-medium">Low &rarr; High</th>
                    <th className="py-2 pr-4 font-medium">Profit Δ Range</th>
                    <th className="py-2 font-medium">Impact Spread</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 tabular-nums">
                  {sensitivityResult.results.map((item, idx) => (
                    <tr key={item.parameter}>
                      <td className="py-2 pr-4 font-mono text-slate-400">#{idx + 1}</td>
                      <td className="py-2 pr-4 font-medium text-slate-100">
                        {humanizeParameterName(item.parameter)}
                      </td>
                      <td className="py-2 pr-4 font-mono text-slate-300">
                        {item.baseline_value.toFixed(4)}
                      </td>
                      <td className="py-2 pr-4 font-mono text-slate-400">
                        {item.low_value.toFixed(4)} &rarr; {item.high_value.toFixed(4)}
                      </td>
                      <td className="py-2 pr-4 font-mono text-slate-300">
                        {formatSignedCurrency(item.profit_difference_at_low)} to{' '}
                        {formatSignedCurrency(item.profit_difference_at_high)}
                      </td>
                      <td className="py-2 font-mono font-semibold text-violet-300">
                        {formatCurrency(item.impact_range)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-300">{sensitivityResult.interpretation}</p>
          </div>
        ) : (
          <EmptyState
            title="No sensitivity ranking yet"
            description="Run simulation & sensitivity to rank parameter impact."
          />
        )}
      </Panel>
    </div>
  );
}
