'use client';

import { Metric } from '@/lib/api';

export default function MetricChart({
  metrics,
  title = 'CPU & RAM Usage (%)',
}: {
  metrics: Metric[];
  title?: string;
}) {
  const width = 680;
  const height = 220;
  const pad = 32;

  if (!metrics.length) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-sm text-slate-400">
        No metrics recorded yet for this selection.
      </div>
    );
  }

  const points = metrics.slice(-25);
  const stepX =
    points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0;

  const toY = (val: number) =>
    height - pad - (Math.max(0, Math.min(100, val)) / 100) * (height - pad * 2);

  const cpuPath = points
    .map((m, i) => `${i === 0 ? 'M' : 'L'} ${pad + i * stepX} ${toY(m.cpuUsage)}`)
    .join(' ');

  const ramPath = points
    .map((m, i) => `${i === 0 ? 'M' : 'L'} ${pad + i * stepX} ${toY(m.ramUsage)}`)
    .join(' ');

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-indigo-400">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> CPU %
          </span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> RAM %
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 overflow-visible"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={pad}
                y1={y}
                x2={width - pad}
                y2={y}
                stroke="#1e293b"
                strokeDasharray="4 4"
              />
              <text
                x={pad - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        <path
          d={cpuPath}
          fill="none"
          stroke="#6366f1"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d={ramPath}
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {points.map((m, i) => (
          <g key={m.id}>
            <circle
              cx={pad + i * stepX}
              cy={toY(m.cpuUsage)}
              r="3"
              fill="#818cf8"
            />
            <circle
              cx={pad + i * stepX}
              cy={toY(m.ramUsage)}
              r="3"
              fill="#34d399"
            />
          </g>
        ))}
      </svg>

      <div className="flex justify-between text-[11px] text-slate-500 mt-1 px-6">
        <span>
          {new Date(points[0].timestamp).toLocaleTimeString()}
        </span>
        <span>
          {new Date(points[points.length - 1].timestamp).toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
}
