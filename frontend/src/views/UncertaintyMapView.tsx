import { AlertCircle, HelpCircle, RefreshCw } from 'lucide-react';
import { EvidenceBadge } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';
import { useNexus } from '../context/nexusContextStore';
import type { EvidenceStatus } from '../types/api';

const CATEGORIES: Array<{
  key: EvidenceStatus;
  title: string;
  description: string;
  accent: 'emerald' | 'amber' | 'blue' | 'rose';
}> = [
  {
    key: 'observed',
    title: 'Observed',
    description: 'Directly measured historical telemetry or verified operational records.',
    accent: 'emerald',
  },
  {
    key: 'assumption',
    title: 'Assumption',
    description: 'Illustrative or judgmental inputs lacking empirical measurement.',
    accent: 'amber',
  },
  {
    key: 'estimated',
    title: 'Estimated',
    description: 'Statistically inferred parameters derived from incomplete sample data.',
    accent: 'blue',
  },
  {
    key: 'unknown',
    title: 'Unknown',
    description: 'Unbounded or missing parameters requiring data collection.',
    accent: 'rose',
  },
];

export function UncertaintyMapView() {
  const {
    uncertaintyResult,
    evidenceOverrides,
    setEvidenceOverrides,
    loadingMap,
    errors,
    executeUncertaintyMap,
  } = useNexus();

  const handleStatusChange = (fieldName: string, status: EvidenceStatus) => {
    const current = evidenceOverrides[fieldName];
    const next = {
      ...evidenceOverrides,
      [fieldName]: {
        status,
        source:
          status === 'observed'
            ? current?.source ?? 'User-marked observed evidence'
            : current?.source ?? null,
        confidence: current?.confidence ?? null,
        note: current?.note ?? null,
      },
    };
    setEvidenceOverrides(next);
    void executeUncertaintyMap({ evidence: next });
  };

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeader
          title="Uncertainty & Evidence Audit Map"
          subtitle="Tracks which model inputs are empirically grounded vs illustrative assumptions. Confidence values are shown only when supplied by the backend."
          actions={
            <div className="flex flex-wrap gap-2">
              {Object.keys(evidenceOverrides).length > 0 && (
                <button
                  type="button"
                  disabled={Boolean(loadingMap.uncertainty)}
                  onClick={() => {
                    setEvidenceOverrides({});
                    void executeUncertaintyMap({ evidence: {} });
                  }}
                  className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 disabled:opacity-50"
                >
                  Clear Evidence Tags
                </button>
              )}
              <button
                type="button"
                disabled={Boolean(loadingMap.uncertainty)}
                onClick={() => void executeUncertaintyMap()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-600 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingMap.uncertainty ? 'animate-spin' : ''}`}
                />
                Refresh Uncertainty Map
              </button>
            </div>
          }
        />

        {errors.uncertainty && (
          <div className="mb-4">
            <ErrorBanner
              title="Uncertainty Map Error"
              message={errors.uncertainty}
              onRetry={() => void executeUncertaintyMap()}
            />
          </div>
        )}

        {loadingMap.uncertainty && !uncertaintyResult ? (
          <LoadingState label="Auditing input evidence..." />
        ) : uncertaintyResult ? (
          <div className="space-y-6">
            {/* 4 Category Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {CATEGORIES.map((cat) => (
                <KpiCard
                  key={cat.key}
                  label={cat.title}
                  value={String(uncertaintyResult.counts[cat.key] ?? 0)}
                  hint={cat.description}
                  accent={cat.accent}
                  badge={<EvidenceBadge status={cat.key} />}
                />
              ))}
            </div>

            {/* Missing Evidence Explanation */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-4 text-xs leading-relaxed text-amber-100/90">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold text-amber-200">
                    Evidence Gap Summary ({uncertaintyResult.unverified_inputs.length} of{' '}
                    {uncertaintyResult.total_inputs} inputs unverified)
                  </p>
                  <p className="mt-1 text-amber-100/85">{uncertaintyResult.interpretation}</p>
                  {uncertaintyResult.unverified_inputs.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {uncertaintyResult.unverified_inputs.map((field) => (
                        <span
                          key={field}
                          className="rounded border border-amber-500/30 bg-amber-950/50 px-2 py-0.5 font-mono text-[11px] text-amber-200"
                        >
                          {field}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Detailed Input Evidence Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Input Parameter</th>
                    <th className="py-2.5 pr-4 font-medium">Configured Value</th>
                    <th className="py-2.5 pr-4 font-medium">Evidence Status</th>
                    <th className="py-2.5 pr-4 font-medium">Confidence (Backend)</th>
                    <th className="py-2.5 pr-4 font-medium">Source &amp; Note</th>
                    <th className="py-2.5 font-medium">Reclassify Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {uncertaintyResult.items.map((item) => (
                    <tr key={item.field_name} className="align-top hover:bg-slate-900/40">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-100">{item.label}</div>
                        <div className="font-mono text-[11px] text-slate-500">{item.field_name}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-200 tabular-nums">
                        {item.configured_value}{' '}
                        <span className="text-slate-500">{item.unit}</span>
                      </td>
                      <td className="py-3 pr-4">
                        <EvidenceBadge status={item.status} />
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-300">
                        {item.confidence !== null && item.confidence !== undefined ? (
                          `${(item.confidence * 100).toFixed(0)}%`
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <HelpCircle className="h-3.5 w-3.5" />
                            Not supplied
                          </span>
                        )}
                      </td>
                      <td className="max-w-sm py-3 pr-4 text-slate-300">
                        <div>{item.source ?? 'No source supplied'}</div>
                        {item.note && <div className="mt-0.5 text-slate-400">{item.note}</div>}
                      </td>
                      <td className="py-3">
                        <select
                          aria-label={`Evidence status for ${item.label}`}
                          value={item.status}
                          disabled={Boolean(loadingMap.uncertainty)}
                          onChange={(e) =>
                            handleStatusChange(item.field_name, e.target.value as EvidenceStatus)
                          }
                          className="rounded-lg border border-slate-700 bg-[#070b14] px-2 py-1 text-xs text-slate-200 outline-none focus:border-blue-500"
                        >
                          <option value="observed">observed</option>
                          <option value="estimated">estimated</option>
                          <option value="assumption">assumption</option>
                          <option value="unknown">unknown</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <EmptyState
            title="No uncertainty map loaded"
            description="Click Refresh Uncertainty Map to audit evidence categories."
          />
        )}
      </Panel>
    </div>
  );
}
