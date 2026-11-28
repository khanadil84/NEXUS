import { CheckCircle2, RefreshCw, Server, Trash2, XCircle } from 'lucide-react';
import { API_BASE_URL } from '../api/client';
import { useNexus } from '../context/nexusContextStore';
import { formatDateTime } from '../utils/formatters';
import { StatusPill } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner } from '../components/ui/States';

export function SystemStatusView() {
  const {
    rootInfo,
    healthLive,
    healthReady,
    flagsmithStatus,
    assignment,
    participantId,
    telemetry,
    lastSuccessAt,
    errors,
    loadingMap,
    refreshSystemStatus,
    clearTelemetryErrors,
  } = useNexus();

  const liveOk = healthLive?.status === 'alive';
  const readyOk = healthReady?.status === 'ready';
  const errorEntries = telemetry.filter((t) => !t.ok);

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeader
          title="System Health & Telemetry"
          subtitle="Live connectivity across FastAPI endpoints, Flagsmith integration, and API request diagnostics."
          actions={
            <button
              type="button"
              disabled={Boolean(loadingMap.health)}
              onClick={() => void refreshSystemStatus()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-600 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingMap.health ? 'animate-spin' : ''}`} />
              Refresh Health Checks
            </button>
          }
        />

        {errors.health && (
          <div className="mb-4">
            <ErrorBanner
              title="Health Check Warning"
              message={errors.health}
              onRetry={() => void refreshSystemStatus()}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Backend Liveness"
            value={liveOk ? 'Alive' : 'Unreachable'}
            hint={`Service: ${healthLive?.service ?? 'NEXUS'} • Version: ${rootInfo?.version ?? '0.1.0'}`}
            accent={liveOk ? 'emerald' : 'rose'}
            badge={<StatusPill ok={liveOk} label={healthLive?.status ?? 'unknown'} />}
          />

          <KpiCard
            label="API Readiness"
            value={readyOk ? 'Ready' : 'Degraded'}
            hint={
              healthReady?.checks
                ? Object.entries(healthReady.checks)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(', ')
                : 'No readiness checks available'
            }
            accent={readyOk ? 'emerald' : 'amber'}
            badge={<StatusPill ok={readyOk} label={healthReady?.status ?? 'unknown'} />}
          />

          <KpiCard
            label="Flagsmith Status"
            value={flagsmithStatus ? flagsmithStatus.mode.toUpperCase() : 'Unknown'}
            hint={
              flagsmithStatus
                ? `Enabled: ${String(flagsmithStatus.enabled)} • Tracking ready: ${String(
                    flagsmithStatus.conversion_tracking_ready,
                  )}`
                : errors.flagsmith ?? 'Checking Flagsmith'
            }
            accent={flagsmithStatus?.enabled ? 'blue' : 'amber'}
            badge={
              <StatusPill
                tone={flagsmithStatus?.mode === 'live' ? 'blue' : 'amber'}
                label={flagsmithStatus?.feature_name ?? 'nexus_decision_experience'}
              />
            }
          />

          <KpiCard
            label="Last Successful Retrieval"
            value={lastSuccessAt ? formatDateTime(lastSuccessAt) : 'None yet'}
            hint={`API Base: ${API_BASE_URL || 'Vite proxy -> http://127.0.0.1:8010'}`}
            accent="violet"
            badge={
              <StatusPill
                tone={errorEntries.length === 0 ? 'emerald' : 'amber'}
                label={`${errorEntries.length} error(s)`}
              />
            }
          />
        </div>
      </Panel>

      {/* Experiment & Backend Config Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <SectionHeader
            title="Experiment Session Status"
            subtitle="Read-only metadata without exposing any Flagsmith management tokens"
          />
          <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
              <dt className="text-slate-400">Participant ID</dt>
              <dd className="mt-1 truncate font-mono text-slate-100">{participantId}</dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
              <dt className="text-slate-400">Assigned Experience</dt>
              <dd className="mt-1 font-semibold text-violet-300">
                {assignment?.experience ?? 'Not evaluated'}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
              <dt className="text-slate-400">Enrollment</dt>
              <dd className="mt-1 text-slate-200">
                {assignment ? (assignment.enrolled ? 'Enrolled in experiment' : 'Fallback / not enrolled') : '—'}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#080d18] p-3">
              <dt className="text-slate-400">Feature Flag</dt>
              <dd className="mt-1 font-mono text-slate-200">
                {flagsmithStatus?.feature_name ?? 'nexus_decision_experience'}
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel>
          <SectionHeader
            title="API Request Errors"
            subtitle="Recorded client errors from live FastAPI interactions"
            actions={
              errorEntries.length > 0 ? (
                <button
                  type="button"
                  onClick={clearTelemetryErrors}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear Errors
                </button>
              ) : null
            }
          />
          {errorEntries.length === 0 ? (
            <EmptyState
              title="No API request errors recorded"
              description="All recent requests to the NEXUS FastAPI backend succeeded cleanly."
            />
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {errorEntries.map((err) => (
                <div
                  key={err.id}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/8 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-rose-200">
                    <span>
                      {err.method} {err.endpoint}
                    </span>
                    <span>{err.status ?? 'NETWORK'}</span>
                  </div>
                  <p className="mt-1 text-rose-300/90">{err.errorMessage}</p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Request Telemetry Log */}
      <Panel>
        <SectionHeader
          title="Recent API Request Telemetry"
          subtitle="Live audit log of frontend requests to the FastAPI backend"
          badge={
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-300">
              <Server className="h-3 w-3 text-blue-400" />
              {telemetry.length} logged
            </span>
          }
        />
        {telemetry.length === 0 ? (
          <EmptyState
            title="No telemetry yet"
            description="Interact with any NEXUS module to inspect API calls and latency."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Time</th>
                  <th className="py-2.5 pr-4 font-medium">Method</th>
                  <th className="py-2.5 pr-4 font-medium">Endpoint</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Latency</th>
                  <th className="py-2.5 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {telemetry.slice(0, 20).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-900/40">
                    <td className="py-2.5 pr-4 font-mono text-slate-400">
                      {formatDateTime(item.timestamp)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-blue-300">
                      {item.method}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-200">{item.endpoint}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-300">
                      {item.status ?? 'ERR'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-400 tabular-nums">
                      {item.durationMs} ms
                    </td>
                    <td className="py-2.5">
                      {item.ok ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" /> OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-300">
                          <XCircle className="h-3.5 w-3.5" /> {item.errorMessage}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
