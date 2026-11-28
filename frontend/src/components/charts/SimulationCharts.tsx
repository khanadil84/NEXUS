import type { MetricSummary, SensitivityItem } from '../../types/api';
import { formatCurrency, formatSignedCurrency, humanizeParameterName } from '../../utils/formatters';

interface RangeMetricRow {
  label: string;
  baseline: MetricSummary;
  alternative: MetricSummary;
  baselineName: string;
  alternativeName: string;
}

export function ComparisonRangeChart({ rows }: { rows: RangeMetricRow[] }) {
  const allValues = rows.flatMap((r) => [
    r.baseline.p05,
    r.baseline.p95,
    r.alternative.p05,
    r.alternative.p95,
  ]);
  const maxVal = Math.max(1, ...allValues);
  const minVal = Math.min(0, ...allValues);
  const span = Math.max(1, maxVal - minVal);

  const pct = (v: number) => ((v - minVal) / span) * 100;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-400" />
          {rows[0]?.baselineName ?? 'Baseline'} (P05–P95 band &amp; median marker)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" />
          {rows[0]?.alternativeName ?? 'Alternative'} (P05–P95 band &amp; median marker)
        </span>
      </div>

      <div className="space-y-3.5">
        {rows.map((row) => {
          const bLeft = pct(row.baseline.p05);
          const bWidth = Math.max(1.5, pct(row.baseline.p95) - bLeft);
          const bMed = pct(row.baseline.median);

          const aLeft = pct(row.alternative.p05);
          const aWidth = Math.max(1.5, pct(row.alternative.p95) - aLeft);
          const aMed = pct(row.alternative.median);

          return (
            <div
              key={row.label}
              className="rounded-xl border border-slate-800/80 bg-[#080d18] p-3.5"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200">{row.label}</span>
                <div className="flex flex-wrap gap-3 font-mono text-[11px] tabular-nums">
                  <span className="text-blue-300">
                    Base med: {formatCurrency(row.baseline.median)}
                  </span>
                  <span className="text-violet-300">
                    Alt med: {formatCurrency(row.alternative.median)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="relative h-4 w-full rounded-full bg-slate-900">
                  <div
                    className="absolute top-1 h-2 rounded-full bg-blue-500/45"
                    style={{ left: `${bLeft}%`, width: `${bWidth}%` }}
                  />
                  <div
                    className="absolute top-0.5 h-3 w-1 rounded-full bg-blue-300"
                    style={{ left: `${bMed}%` }}
                  />
                </div>
                <div className="relative h-4 w-full rounded-full bg-slate-900">
                  <div
                    className="absolute top-1 h-2 rounded-full bg-violet-500/45"
                    style={{ left: `${aLeft}%`, width: `${aWidth}%` }}
                  />
                  <div
                    className="absolute top-0.5 h-3 w-1 rounded-full bg-violet-300"
                    style={{ left: `${aMed}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Parametric density approximation rendered from backend P05, median, and P95 summaries.
 */
export function ProfitDistributionChart({
  baseline,
  alternative,
  baselineLabel,
  alternativeLabel,
}: {
  baseline: MetricSummary;
  alternative: MetricSummary;
  baselineLabel: string;
  alternativeLabel: string;
}) {
  const minX = Math.min(baseline.p05, alternative.p05) * 0.94;
  const maxX = Math.max(baseline.p95, alternative.p95) * 1.06;
  const width = 640;
  const height = 220;
  const padX = 40;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const toX = (val: number) =>
    padX + ((val - minX) / Math.max(1, maxX - minX)) * plotW;

  const buildCurve = (summary: MetricSummary) => {
    const sigma = Math.max(1, (summary.p95 - summary.p05) / 3.29);
    const mu = summary.mean;
    const points: Array<{ x: number; y: number }> = [];
    const steps = 60;
    let maxDensity = 0;

    const raw: Array<{ x: number; d: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const val = minX + (i / steps) * (maxX - minX);
      const z = (val - mu) / sigma;
      const d = Math.exp(-0.5 * z * z);
      maxDensity = Math.max(maxDensity, d);
      raw.push({ x: val, d });
    }

    for (const pt of raw) {
      points.push({
        x: toX(pt.x),
        y: padY + plotH - (pt.d / Math.max(0.0001, maxDensity)) * (plotH - 16),
      });
    }

    const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const area = `${line} L ${points[points.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;
    return { line, area };
  };

  const baseCurve = buildCurve(baseline);
  const altCurve = buildCurve(alternative);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-blue-300">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
            {baselineLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 text-violet-300">
            <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
            {alternativeLabel}
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          Fitted from backend mean &amp; P05–P95 quantiles (SIMULATED)
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full rounded-xl bg-[#070b14] p-2">
        <line
          x1={padX}
          y1={padY + plotH}
          x2={width - padX}
          y2={padY + plotH}
          stroke="#1e293b"
          strokeWidth="1"
        />

        <path d={baseCurve.area} fill="#3b82f6" fillOpacity="0.14" />
        <path d={baseCurve.line} fill="none" stroke="#60a5fa" strokeWidth="2.2" />

        <path d={altCurve.area} fill="#8b5cf6" fillOpacity="0.14" />
        <path d={altCurve.line} fill="none" stroke="#a78bfa" strokeWidth="2.2" />

        {/* Mean vertical lines */}
        <line
          x1={toX(baseline.mean)}
          y1={padY}
          x2={toX(baseline.mean)}
          y2={padY + plotH}
          stroke="#60a5fa"
          strokeDasharray="4 3"
          strokeWidth="1.2"
        />
        <line
          x1={toX(alternative.mean)}
          y1={padY}
          x2={toX(alternative.mean)}
          y2={padY + plotH}
          stroke="#a78bfa"
          strokeDasharray="4 3"
          strokeWidth="1.2"
        />

        {/* Axis labels */}
        <text x={padX} y={height - 4} fill="#64748b" fontSize="10" fontFamily="monospace">
          {formatCurrency(minX, true)}
        </text>
        <text
          x={width / 2}
          y={height - 4}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          fontFamily="monospace"
        >
          Operating Profit Distribution (USD)
        </text>
        <text
          x={width - padX}
          y={height - 4}
          textAnchor="end"
          fill="#64748b"
          fontSize="10"
          fontFamily="monospace"
        >
          {formatCurrency(maxX, true)}
        </text>
      </svg>
    </div>
  );
}

export function SensitivityTornadoChart({
  baselineDiff,
  items,
}: {
  baselineDiff: number;
  items: SensitivityItem[];
}) {
  const allVals = [
    baselineDiff,
    ...items.flatMap((i) => [i.profit_difference_at_low, i.profit_difference_at_high]),
  ];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const pad = Math.max(250, (maxVal - minVal) * 0.12);
  const domainMin = minVal - pad;
  const domainMax = maxVal + pad;
  const span = Math.max(1, domainMax - domainMin);

  const toPct = (v: number) => ((v - domainMin) / span) * 100;
  const basePct = toPct(baselineDiff);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          Center line: Baseline Profit Difference ({formatSignedCurrency(baselineDiff)})
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-sky-300">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-500/80" /> Low parameter value
          </span>
          <span className="inline-flex items-center gap-1.5 text-violet-300">
            <span className="h-2.5 w-2.5 rounded-xs bg-violet-500/80" /> High parameter value
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => {
          const lowPct = toPct(item.profit_difference_at_low);
          const highPct = toPct(item.profit_difference_at_high);
          const left = Math.min(lowPct, highPct);
          const barW = Math.max(1.5, Math.abs(highPct - lowPct));

          return (
            <div
              key={item.parameter}
              className="rounded-xl border border-slate-800/80 bg-[#080d18] p-3"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-200">
                  {humanizeParameterName(item.parameter)}
                </span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  Spread: {formatCurrency(item.impact_range)}
                </span>
              </div>

              <div className="relative h-5 w-full rounded-md bg-slate-900">
                <div
                  className="absolute top-1 h-3 rounded bg-gradient-to-r from-sky-500/80 to-violet-500/80"
                  style={{ left: `${left}%`, width: `${barW}%` }}
                />
                <div
                  className="absolute top-0 h-5 w-0.5 bg-slate-200"
                  style={{ left: `${basePct}%` }}
                />
              </div>

              <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                <span>Low ({item.low_value.toFixed(3)}): {formatSignedCurrency(item.profit_difference_at_low)}</span>
                <span>High ({item.high_value.toFixed(3)}): {formatSignedCurrency(item.profit_difference_at_high)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
