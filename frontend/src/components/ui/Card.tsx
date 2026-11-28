import type { ReactNode } from 'react';

export function Panel({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-800/90 bg-[#0d1322]/90 p-5 shadow-lg shadow-black/20 ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-semibold tracking-tight text-slate-100">{title}</h2>
          {badge}
        </div>
        {subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  badge,
  accent = 'blue',
}: {
  label: string;
  value: string;
  hint?: string;
  badge?: ReactNode;
  accent?: 'blue' | 'violet' | 'emerald' | 'amber' | 'rose';
}) {
  const accentBorder: Record<string, string> = {
    blue: 'border-t-blue-500/70',
    violet: 'border-t-violet-500/70',
    emerald: 'border-t-emerald-500/70',
    amber: 'border-t-amber-500/70',
    rose: 'border-t-rose-500/70',
  };

  return (
    <div
      className={`rounded-2xl border border-slate-800/90 border-t-2 ${accentBorder[accent]} bg-[#0d1322]/95 p-4 transition-colors hover:border-slate-700`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium tracking-wide text-slate-400 uppercase">{label}</span>
        {badge}
      </div>
      <div className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-50 tabular-nums">
        {value}
      </div>
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
