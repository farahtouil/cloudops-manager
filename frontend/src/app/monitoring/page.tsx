'use client';

import { useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import MetricChart from '@/components/MetricChart';
import { apiFetch, Metric, Server } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function MonitoringPage() {
  const { user, isDevOpsOrAdmin } = useAuth();
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string>('');
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [simulating, setSimulating] = useState(false);

  const loadData = useCallback(async () => {
    const srvList = await apiFetch<Server[]>('/servers');
    setServers(srvList);

    const targetId =
      selectedServerId || (srvList[0]?.id ? String(srvList[0].id) : '');
    if (!selectedServerId && targetId) setSelectedServerId(targetId);

    if (targetId) {
      const data = await apiFetch<Metric[]>(
        `/monitoring/metrics?serverId=${targetId}&limit=30`,
      );
      setMetrics(data);
    }
  }, [selectedServerId]);

  useEffect(() => {
    if (!user) return;
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, [user, loadData]);

  const handleSimulateNow = async () => {
    setSimulating(true);
    try {
      await apiFetch('/monitoring/simulate', { method: 'POST' });
      await loadData();
    } finally {
      setSimulating(false);
    }
  };

  const latest = metrics[metrics.length - 1];
  const uptimePercent = metrics.length
    ? Math.round(
        (metrics.filter((m) => m.isUp).length / metrics.length) * 100,
      )
    : 100;

  return (
    <AppShell
      title="Monitoring & Telemetry"
      subtitle="15-second simulated CPU, RAM and host availability stream"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-slate-400">Server</label>
            <select
              value={selectedServerId}
              onChange={(e) => setSelectedServerId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-900/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
            >
              {servers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.provider} · {s.status})
                </option>
              ))}
            </select>
          </div>

          {isDevOpsOrAdmin && (
            <button
              onClick={handleSimulateNow}
              disabled={simulating}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-50 text-xs font-medium text-white shadow-lg shadow-indigo-500/20 transition"
            >
              {simulating ? 'Generating...' : 'Simulate Metric Sample Now'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5">
            <div className="text-xs text-slate-400">Latest CPU</div>
            <div className="text-3xl font-bold text-cyan-300 mt-1.5 tabular-nums">
              {latest ? `${latest.cpuUsage}%` : '--'}
            </div>
          </div>
          <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5">
            <div className="text-xs text-slate-400">Latest RAM</div>
            <div className="text-3xl font-bold text-violet-300 mt-1.5 tabular-nums">
              {latest ? `${latest.ramUsage}%` : '--'}
            </div>
          </div>
          <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5">
            <div className="text-xs text-slate-400">Availability (Window)</div>
            <div className="text-3xl font-bold text-emerald-400 mt-1.5 tabular-nums">
              {uptimePercent}%
            </div>
          </div>
        </div>

        <MetricChart metrics={metrics} title="CPU & RAM History (15s interval)" />

        <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold text-white mb-4">
            Recent Measurements
          </h3>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 border-b border-white/[0.07]">
              <tr>
                <th className="pb-3">Timestamp</th>
                <th className="pb-3">CPU Usage</th>
                <th className="pb-3">RAM Usage</th>
                <th className="pb-3">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {[...metrics].reverse().map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 text-slate-300 tabular-nums">
                    {new Date(m.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 text-cyan-300 tabular-nums">
                    {m.cpuUsage}%
                  </td>
                  <td className="py-2.5 text-violet-300 tabular-nums">
                    {m.ramUsage}%
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        m.isUp
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                      }`}
                    >
                      {m.isUp ? 'UP' : 'DOWN'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
