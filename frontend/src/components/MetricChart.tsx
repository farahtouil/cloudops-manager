'use client';

import { Metric } from '@/lib/api';

export default function MetricChart({
  metrics,
  title = 'CPU & RAM Usage (%)',
}: {
  metrics: Metric[];
  title?: string;
}) {
  const width = 700;
  const height = 230;
  const pad = 34;

  if (!metrics.length) {
    return (
      <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-6 text-sm text-gray-600">
        No metrics recorded yet for this selection.
      </div>
    );
  }

  const points = metrics.slice(-25);
  const stepX =
    points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0;

  const toY = (val: number) =>
    height -
    pad -
    (Math.max(0, Math.min(100, val)) / 100) * (height - pad * 2);

  const cpuCoords = points.map((m, i) => ({
    x: pad + i * stepX,
    y: toY(m.cpuUsage),
  }));
  const ramCoords = points.map((m, i) => ({
    x: pad + i * stepX,
    y: toY(m.ramUsage),
  }));

  const cpuPath = cpuCoords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');
  const ramPath = ramCoords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  const baseLineY = height - pad;
  const cpuArea =
    cpuCoords.length > 1
      ? `${cpuPath} L ${cpuCoords[cpuCoords.length - 1].x} ${baseLineY} L ${cpuCoords[0].x} ${baseLineY} Z`
      : '';
  const ramArea =
    ramCoords.length > 1
      ? `${ramPath} L ${ramCoords[ramCoords.length - 1].x} ${baseLineY} L ${ramCoords[0].x} ${baseLineY} Z`
      : '';

  return (
    <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-blue-700">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500/60" />
            CPU %
          </span>
          <span className="flex items-center gap-1.5 text-purple-700">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow-sm shadow-purple-500/60" />
            RAM %
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 overflow-visible"
      >
        <defs>
          <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={pad}
                y1={y}
                x2={width - pad}
                y2={y}
                stroke="rgba(0,0,0,0.1)"
                strokeDasharray="4 4"
              />
              <text
                x={pad - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-500 text-[10px] tabular-nums"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {cpuArea && <path d={cpuArea} fill="url(#cpuGrad)" />}
        {ramArea && <path d={ramArea} fill="url(#ramGrad)" />}

        <path
          d={cpuPath}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={ramPath}
          fill="none"
          stroke="#a855f7"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {cpuCoords.map((p, i) => (
          <circle
            key={`cpu-${points[i].id}`}
            cx={p.x}
            cy={p.y}
            r="3"
            fill="#60a5fa"
          />
        ))}
        {ramCoords.map((p, i) => (
          <circle
            key={`ram-${points[i].id}`}
            cx={p.x}
            cy={p.y}
            r="3"
            fill="#c084fc"
          />
        ))}
      </svg>

      <div className="flex justify-between text-[11px] text-gray-500 mt-1 px-7 tabular-nums">
        <span>{new Date(points[0].timestamp).toLocaleTimeString()}</span>
        <span>
          {new Date(points[points.length - 1].timestamp).toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
}
