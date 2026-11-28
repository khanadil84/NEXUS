import { Play, RotateCcw } from 'lucide-react';
import type { SimulationAssumptions } from '../../types/api';
import {
  ASSUMPTION_FIELDS,
  type AssumptionValidationErrors,
  DEFAULT_ASSUMPTIONS,
} from '../../utils/validation';

interface AssumptionsFormProps {
  assumptions: SimulationAssumptions;
  onAssumptionsChange: (next: SimulationAssumptions) => void;
  runs?: number;
  onRunsChange?: (runs: number) => void;
  seed?: number;
  onSeedChange?: (seed: number) => void;
  baselinePolicyName?: string;
  onBaselinePolicyNameChange?: (name: string) => void;
  alternativePolicyName?: string;
  onAlternativePolicyNameChange?: (name: string) => void;
  showPolicyNames?: boolean;
  showRunControls?: boolean;
  errors: AssumptionValidationErrors;
  loading: boolean;
  submitLabel: string;
  onSubmit: () => void;
}

export function AssumptionsForm({
  assumptions,
  onAssumptionsChange,
  runs,
  onRunsChange,
  seed,
  onSeedChange,
  baselinePolicyName,
  onBaselinePolicyNameChange,
  alternativePolicyName,
  onAlternativePolicyNameChange,
  showPolicyNames = false,
  showRunControls = true,
  errors,
  loading,
  submitLabel,
  onSubmit,
}: AssumptionsFormProps) {
  const handleNumberChange = (key: keyof SimulationAssumptions, raw: string) => {
    const parsed = raw === '' ? Number.NaN : Number(raw);
    onAssumptionsChange({
      ...assumptions,
      [key]: parsed,
    });
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!loading) onSubmit();
      }}
      className="space-y-5"
    >
      {showPolicyNames &&
        baselinePolicyName !== undefined &&
        alternativePolicyName !== undefined &&
        onBaselinePolicyNameChange &&
        onAlternativePolicyNameChange && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Baseline Policy Window
              </label>
              <input
                type="text"
                value={baselinePolicyName}
                onChange={(e) => onBaselinePolicyNameChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b14] px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
                placeholder="7-day refund policy"
              />
              {errors.baseline_policy_name && (
                <p className="mt-1 text-xs text-rose-400">{errors.baseline_policy_name}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Alternative Policy Window
              </label>
              <input
                type="text"
                value={alternativePolicyName}
                onChange={(e) => onAlternativePolicyNameChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b14] px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-500"
                placeholder="30-day refund policy"
              />
              {errors.alternative_policy_name && (
                <p className="mt-1 text-xs text-rose-400">{errors.alternative_policy_name}</p>
              )}
            </div>
          </div>
        )}

      {showRunControls && runs !== undefined && seed !== undefined && onRunsChange && onSeedChange && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-[#080d18] p-3.5 sm:grid-cols-2">
          <div>
            <label className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Simulation Runs</span>
              <span className="font-mono text-[11px] text-slate-500">100 – 50,000</span>
            </label>
            <input
              type="number"
              min={100}
              max={50000}
              step={100}
              value={Number.isFinite(runs) ? runs : ''}
              onChange={(e) => onRunsChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-[#070b14] px-3 py-1.5 text-sm text-slate-100 tabular-nums outline-none focus:border-blue-500"
            />
            {errors.runs && <p className="mt-1 text-xs text-rose-400">{errors.runs}</p>}
          </div>
          <div>
            <label className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Random Seed</span>
              <span className="font-mono text-[11px] text-slate-500">integer &ge; 0</span>
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={Number.isFinite(seed) ? seed : ''}
              onChange={(e) => onSeedChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-[#070b14] px-3 py-1.5 text-sm text-slate-100 tabular-nums outline-none focus:border-blue-500"
            />
            {errors.seed && <p className="mt-1 text-xs text-rose-400">{errors.seed}</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {ASSUMPTION_FIELDS.map((field) => {
          const val = assumptions[field.key];
          const error = errors[field.key];
          return (
            <div
              key={field.key}
              className={`rounded-xl border p-3 transition ${
                error
                  ? 'border-rose-500/50 bg-rose-500/5'
                  : 'border-slate-800/90 bg-[#080d18] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`assumption-${field.key}`}
                  className="text-xs font-medium text-slate-200"
                >
                  {field.label}
                </label>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {field.unit}
                </span>
              </div>
              <input
                id={`assumption-${field.key}`}
                type="number"
                step={field.step}
                min={field.min}
                max={field.max}
                value={Number.isFinite(val) ? val : ''}
                onChange={(e) => handleNumberChange(field.key, e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-700/80 bg-[#070b14] px-2.5 py-1.5 text-sm text-slate-100 tabular-nums outline-none focus:border-violet-500"
              />
              <p className="mt-1.5 text-[11px] leading-snug text-slate-400">{field.description}</p>
              {error && <p className="mt-1 text-[11px] font-medium text-rose-400">{error}</p>}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            onAssumptionsChange({ ...DEFAULT_ASSUMPTIONS });
            if (onRunsChange) onRunsChange(5000);
            if (onSeedChange) onSeedChange(42);
            if (onBaselinePolicyNameChange) onBaselinePolicyNameChange('7-day refund policy');
            if (onAlternativePolicyNameChange) onAlternativePolicyNameChange('30-day refund policy');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Illustrative Defaults
        </button>

        <button
          type="submit"
          disabled={loading || hasErrors}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-950/50 transition hover:from-blue-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          {loading ? 'Running...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
