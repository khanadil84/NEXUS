import { Info, Scale } from 'lucide-react';
import { useMemo } from 'react';
import { ComparisonRangeChart } from '../components/charts/SimulationCharts';
import { AssumptionsForm } from '../components/ui/AssumptionsForm';
import { SimulatedBadge } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';
import { useNexus } from '../context/nexusContextStore';
import { formatCurrency, formatPercent, formatSignedCurrency } from '../utils/formatters';
import { validateSimulationInputs } from '../utils/validation';

export function CounterfactualView() {
  const {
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
    counterfactualResult,
    loadingMap,
    errors,
    executeCounterfactual,
  } = useNexus();

  const validationErrors = useMemo(
    () =>
      validateSimulationInputs({
        assumptions,
        runs,
        seed,
        baselinePolicyName,
        alternativePolicyName,
      }),
    [alternativePolicyName, assumptions, baselinePolicyName, runs, seed],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/8 p-4 text-xs leading-relaxed text-blue-100/90">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
        <div>
          <span className="font-semibold text-blue-200">
            Modeled Counterfactual (Not Real-World Proof):
          </span>{' '}
          Counterfactual replay evaluates baseline and alternative policies under identical random
          market conditions (paired Monte Carlo draws). Differences reflect the structural model and
          assumptions, not observed real-world causal proof.
        </div>
      </div>

      <Panel>
        <SectionHeader
          title="Counterfactual Policy & Shared Market Conditions"
          subtitle="Define the two competing policy regimes evaluated over identical simulated market conditions."
          badge={<SimulatedBadge label="PAIRED REPLAY" />}
        />
        <AssumptionsForm
          assumptions={assumptions}
          onAssumptionsChange={setAssumptions}
          runs={runs}
          onRunsChange={setRuns}
          seed={seed}
          onSeedChange={setSeed}
          baselinePolicyName={baselinePolicyName}
          onBaselinePolicyNameChange={setBaselinePolicyName}
          alternativePolicyName={alternativePolicyName}
          onAlternativePolicyNameChange={setAlternativePolicyName}
          showPolicyNames
          errors={validationErrors}
          loading={Boolean(loadingMap.counterfactual)}
          submitLabel="Run Paired Counterfactual Replay"
          onSubmit={() => void executeCounterfactual()}
        />
      </Panel>

      {errors.counterfactual && (
        <ErrorBanner
          title="Counterfactual Replay Error"
          message={errors.counterfactual}
          onRetry={() => void executeCounterfactual()}
        />
      )}

      {loadingMap.counterfactual && !counterfactualResult ? (
        <LoadingState label="Replaying paired counterfactual worlds..." />
      ) : counterfactualResult ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Paired Net Revenue Δ (Med)"
              value={formatSignedCurrency(counterfactualResult.net_revenue_difference.median)}
              hint={`Mean: ${formatSignedCurrency(counterfactualResult.net_revenue_difference.mean)}`}
              accent="blue"
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="Paired Operating Profit Δ (Med)"
              value={formatSignedCurrency(counterfactualResult.operating_profit_difference.median)}
              hint={`Mean: ${formatSignedCurrency(counterfactualResult.operating_profit_difference.mean)}`}
              accent={
                counterfactualResult.operating_profit_difference.median >= 0 ? 'emerald' : 'amber'
              }
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="Profit Δ Spread (P05–P95)"
              value={`${formatSignedCurrency(counterfactualResult.operating_profit_difference.p05)} to ${formatSignedCurrency(counterfactualResult.operating_profit_difference.p95)}`}
              hint="90% simulated paired difference interval"
              accent="violet"
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="P(Alt > Baseline)"
              value={formatPercent(counterfactualResult.probability_alternative_more_profitable)}
              hint={`${counterfactualResult.runs.toLocaleString()} paired worlds • Seed ${counterfactualResult.seed}`}
              accent="violet"
              badge={<SimulatedBadge />}
            />
          </div>

          <Panel>
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-200">
              <Scale className="h-4 w-4 text-blue-400" />
              <span className="font-semibold text-white">Counterfactual Interpretation:</span>
              <span>{counterfactualResult.interpretation}</span>
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Panel>
              <SectionHeader
                title="Policy Comparison Bands (P05–P95)"
                subtitle={`${counterfactualResult.baseline.policy} vs ${counterfactualResult.alternative.policy} under shared market draws`}
                badge={<SimulatedBadge />}
              />
              <ComparisonRangeChart
                rows={[
                  {
                    label: 'Operating Profit',
                    baseline: counterfactualResult.baseline.operating_profit,
                    alternative: counterfactualResult.alternative.operating_profit,
                    baselineName: counterfactualResult.baseline.policy,
                    alternativeName: counterfactualResult.alternative.policy,
                  },
                  {
                    label: 'Net Revenue',
                    baseline: counterfactualResult.baseline.net_revenue,
                    alternative: counterfactualResult.alternative.net_revenue,
                    baselineName: counterfactualResult.baseline.policy,
                    alternativeName: counterfactualResult.alternative.policy,
                  },
                  {
                    label: 'Refund Amount',
                    baseline: counterfactualResult.baseline.refund_amount,
                    alternative: counterfactualResult.alternative.refund_amount,
                    baselineName: counterfactualResult.baseline.policy,
                    alternativeName: counterfactualResult.alternative.policy,
                  },
                ]}
              />
            </Panel>

            <Panel>
              <SectionHeader
                title="Paired Outcome Differences"
                subtitle="Alternative minus Baseline across identical simulated worlds"
                badge={<SimulatedBadge />}
              />
              <div className="space-y-4">
                {[
                  {
                    title: 'Net Revenue Difference (Alt − Base)',
                    metric: counterfactualResult.net_revenue_difference,
                  },
                  {
                    title: 'Operating Profit Difference (Alt − Base)',
                    metric: counterfactualResult.operating_profit_difference,
                  },
                ].map((block) => (
                  <div
                    key={block.title}
                    className="rounded-xl border border-slate-800 bg-[#080d18] p-4"
                  >
                    <h4 className="text-xs font-semibold text-slate-200">{block.title}</h4>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-slate-400">Mean</span>
                        <div className="mt-0.5 font-mono font-semibold text-slate-100 tabular-nums">
                          {formatSignedCurrency(block.metric.mean)}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">Median</span>
                        <div className="mt-0.5 font-mono font-semibold text-slate-100 tabular-nums">
                          {formatSignedCurrency(block.metric.median)}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">P05</span>
                        <div className="mt-0.5 font-mono text-rose-300 tabular-nums">
                          {formatSignedCurrency(block.metric.p05)}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">P95</span>
                        <div className="mt-0.5 font-mono text-emerald-300 tabular-nums">
                          {formatSignedCurrency(block.metric.p95)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Baseline Mean Profit</span>
                    <span className="font-mono text-blue-300">
                      {formatCurrency(counterfactualResult.baseline.operating_profit.mean)}
                    </span>
                  </div>
                  <div className="mt-2 flex justify-between">
                    <span className="text-slate-400">Alternative Mean Profit</span>
                    <span className="font-mono text-violet-300">
                      {formatCurrency(counterfactualResult.alternative.operating_profit.mean)}
                    </span>
                  </div>
                </div>
              </div>
            </Panel>
          </div>
        </>
      ) : (
        <EmptyState
          title="No counterfactual replay yet"
          description="Run counterfactual replay above to compare paired policy outcomes."
        />
      )}
    </div>
  );
}
