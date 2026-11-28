import { AlertTriangle, CheckCircle2, FlaskConical, ShieldAlert } from 'lucide-react';
import type { EvidenceStatus } from '../../types/api';

export function SimulatedBadge({ label = 'SIMULATED' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/35 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
      <FlaskConical className="h-3 w-3" />
      {label}
    </span>
  );
}

const EVIDENCE_STYLES: Record<EvidenceStatus | string, string> = {
  observed: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  estimated: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
  assumption: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  unknown: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
};

export function EvidenceBadge({ status }: { status: EvidenceStatus | string }) {
  const style = EVIDENCE_STYLES[status] ?? 'border-slate-600 bg-slate-800 text-slate-300';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide capitalize ${style}`}
    >
      {status}
    </span>
  );
}

export function StatusPill({
  ok,
  label,
  tone,
}: {
  ok?: boolean;
  label: string;
  tone?: 'emerald' | 'amber' | 'rose' | 'blue' | 'violet' | 'slate';
}) {
  const resolvedTone = tone ?? (ok ? 'emerald' : 'rose');
  const toneClasses: Record<string, string> = {
    emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    amber: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    rose: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    blue: 'border-blue-500/35 bg-blue-500/10 text-blue-300',
    violet: 'border-violet-500/35 bg-violet-500/10 text-violet-300',
    slate: 'border-slate-600/50 bg-slate-800/80 text-slate-300',
  };

  const dotClasses: Record<string, string> = {
    emerald: 'bg-emerald-400',
    amber: 'bg-amber-400',
    rose: 'bg-rose-400',
    blue: 'bg-blue-400',
    violet: 'bg-violet-400',
    slate: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneClasses[resolvedTone]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[resolvedTone]}`} />
      {label}
    </span>
  );
}

export function ReviewRequiredBanner({
  status = 'review_required',
  humanReviewRequired = true,
  note,
}: {
  status?: string;
  humanReviewRequired?: boolean;
  note?: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-amber-500/8 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-amber-200">
              Human Decision Review Required
            </span>
            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300">
              decision_status: {status}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-amber-100/80">
            {note ??
              'Outputs are conditional on model assumptions and simulated scenarios. Never treat an automated model signal as a guaranteed real-world outcome.'}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-amber-300">
        {humanReviewRequired ? (
          <>
            <AlertTriangle className="h-4 w-4" />
            <span>human_review_required: true</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4" />
            <span>Reviewed</span>
          </>
        )}
      </div>
    </div>
  );
}
