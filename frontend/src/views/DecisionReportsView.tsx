import { AlertTriangle, CheckCircle2, FileText, Play } from 'lucide-react';
import { useMemo } from 'react';
import { EvidenceBadge, ReviewRequiredBanner, SimulatedBadge, StatusPill } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';
import { useNexus } from '../context/nexusContextStore';
import { formatCurrency, formatPercent, formatSignedCurrency } from '../utils/formatters';
import { validateSimulationInputs } from '../utils/validation';

export function DecisionReportsView() {
  const {
    assumptions,
    runs,
    setRuns,
    seed,
    setSeed,
    baselinePolicyName,
    setBaselinePolicyName,
    alternativePolicyName,
    setAlternativePolicyName,
    latestReport,
    loadingMap,
    errors,
    executeDecisionReport,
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
  const hasErrors = Object.keys(validationErrors).length > 0;

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeader
          title="Decision Report Generator"
          subtitle="Consolidates causal validation, simulation, counterfactual replay, stress testing, and uncertainty into one executive review brief."
          actions={
            <button
              type="button"
              disabled={Boolean(loadingMap.reports) || hasErrors}
              onClick={() => void executeDecisionReport()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {loadingMap.reports ? 'Generating Report...' : 'Generate Decision Report'}
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-[#080d18] p-3.5 sm:grid-cols-4">
          <div>
            <label className="block text-[11px] text-slate-400">Baseline Policy</label>
            <input
              type="text"
              value={baselinePolicyName}
              onChange={(e) => setBaselinePolicyName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070b14] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Alternative Policy</label>
            <input
              type="text"
              value={alternativePolicyName}
              onChange={(e) => setAlternativePolicyName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070b14] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Runs (100–50,000)</label>
            <input
              type="number"
              min={100}
              max={50000}
              step={100}
              value={Number.isFinite(runs) ? runs : ''}
              onChange={(e) =>
                setRuns(e.target.value === '' ? Number.NaN : Number(e.target.value))
              }
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070b14] px-2.5 py-1.5 text-xs text-slate-100 tabular-nums outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Seed (&ge; 0)</label>
            <input
              type="number"
              min={0}
              step={1}
              value={Number.isFinite(seed) ? seed : ''}
              onChange={(e) =>
                setSeed(e.target.value === '' ? Number.NaN : Number(e.target.value))
              }
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070b14] px-2.5 py-1.5 text-xs text-slate-100 tabular-nums outline-none"
            />
          </div>
        </div>
        {hasErrors && (
          <p className="mt-2 text-xs text-rose-400">
            {Object.values(validationErrors)[0]}
          </p>
        )}
      </Panel>

      {errors.reports && (
        <ErrorBanner
          title="Decision Report Error"
          message={errors.reports}
          onRetry={() => void executeDecisionReport()}
        />
      )}

      {loadingMap.reports && !latestReport ? (
        <LoadingState label="Synthesizing full decision intelligence report..." />
      ) : latestReport ? (
        <>
          <ReviewRequiredBanner
            status={latestReport.decision_summary.decision_status}
            humanReviewRequired={latestReport.decision_summary.human_review_required}
          />

          {/* Report Summary Header */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Recommendation Status"
              value={latestReport.decision_summary.decision_status}
              hint={`Human review required: ${String(latestReport.decision_summary.human_review_required)}`}
              accent="amber"
              badge={<StatusPill tone="amber" label="review_required" />}
            />
            <KpiCard
              label="Model Signal"
              value={latestReport.decision_summary.model_signal.replace(/_/g, ' ')}
              hint="Conditional on configured assumptions"
              accent="violet"
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="Alternative Win Probability"
              value={formatPercent(latestReport.decision_summary.alternative_win_probability)}
              hint={`${latestReport.runs.toLocaleString()} runs • Seed ${latestReport.seed}`}
              accent="blue"
              badge={<SimulatedBadge />}
            />
            <KpiCard
              label="Unverified Inputs"
              value={`${latestReport.uncertainty.unverified_inputs.length} / ${latestReport.uncertainty.total_inputs}`}
              hint={`Causal DAG valid: ${String(latestReport.causal_analysis.validation.valid)}`}
              accent="amber"
              badge={<EvidenceBadge status="assumption" />}
            />
          </div>

          {/* Decision Summary & Limitations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel>
              <SectionHeader
                title="Key Model Findings"
                subtitle={latestReport.report_name}
                badge={<SimulatedBadge />}
              />
              <ul className="space-y-2.5 text-xs text-slate-200">
                {latestReport.decision_summary.key_findings.map((finding, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#080d18] p-3"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                    <span className="leading-relaxed">{finding}</span>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel>
              <SectionHeader
                title="Required Caveats & Limitations"
                subtitle="Why automated output must not be treated as a guaranteed decision"
              />
              <ul className="space-y-2.5 text-xs text-amber-100/90">
                {latestReport.decision_summary.limitations.map((limitation, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span className="leading-relaxed">{limitation}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          {/* Baseline vs Alternative + Section Findings */}
          <Panel>
            <SectionHeader
              title="Baseline vs Alternative Breakdown"
              subtitle="SIMULATED — Paired and Monte Carlo comparisons from report payload"
              badge={<SimulatedBadge />}
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-blue-500/25 bg-[#080d18] p-4 text-xs">
                <div className="font-semibold text-blue-300">
                  Baseline: {latestReport.counterfactual.baseline.policy}
                </div>
                <div className="mt-3 space-y-2 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mean Net Revenue</span>
                    <span className="font-mono text-slate-100">
                      {formatCurrency(latestReport.counterfactual.baseline.net_revenue.mean)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mean Refund Amount</span>
                    <span className="font-mono text-slate-100">
                      {formatCurrency(latestReport.counterfactual.baseline.refund_amount.mean)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mean Operating Profit</span>
                    <span className="font-mono font-semibold text-blue-300">
                      {formatCurrency(latestReport.counterfactual.baseline.operating_profit.mean)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-violet-500/25 bg-[#080d18] p-4 text-xs">
                <div className="font-semibold text-violet-300">
                  Alternative: {latestReport.counterfactual.alternative.policy}
                </div>
                <div className="mt-3 space-y-2 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mean Net Revenue</span>
                    <span className="font-mono text-slate-100">
                      {formatCurrency(latestReport.counterfactual.alternative.net_revenue.mean)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mean Refund Amount</span>
                    <span className="font-mono text-slate-100">
                      {formatCurrency(latestReport.counterfactual.alternative.refund_amount.mean)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mean Operating Profit</span>
                    <span className="font-mono font-semibold text-violet-300">
                      {formatCurrency(
                        latestReport.counterfactual.alternative.operating_profit.mean,
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4 text-xs">
                <h4 className="font-semibold text-slate-200">Simulation &amp; Counterfactual Findings</h4>
                <p className="mt-2 text-slate-300">{latestReport.simulation.interpretation}</p>
                <p className="mt-2 font-mono text-slate-400">
                  Counterfactual Profit Δ (Med):{' '}
                  {formatSignedCurrency(
                    latestReport.counterfactual.operating_profit_difference.median,
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4 text-xs">
                <h4 className="font-semibold text-slate-200">Stress Test &amp; Uncertainty Findings</h4>
                <p className="mt-2 text-slate-300">
                  {latestReport.stress_testing.overall_interpretation}
                </p>
                <p className="mt-2 text-slate-400">{latestReport.uncertainty.interpretation}</p>
              </div>
            </div>
          </Panel>
        </>
      ) : (
        <EmptyState
          title="No decision report generated yet"
          description="Click Generate Decision Report above to compile causal, simulation, counterfactual, stress-test, and uncertainty findings."
          action={
            <button
              type="button"
              disabled={Boolean(loadingMap.reports) || hasErrors}
              onClick={() => void executeDecisionReport()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <FileText className="h-4 w-4" />
              Generate Report Now
            </button>
          }
        />
      )}
    </div>
  );
}
