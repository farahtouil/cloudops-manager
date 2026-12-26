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

    const targetId = selectedServerId || (srvList[0]?.id ? String(srvList[0].id) : '');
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
    <AppShell title="Monitoring & Telemetry">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-sm text-slate-400">Server:</label>
            <select
              value={selectedServerId}
              onChange={(e) => setSelectedServerId(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white"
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
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-medium text-white"
            >
              {simulating ? 'Generating...' : 'Simulate Metric Sample Now'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Latest CPU</div>
            <div className="text-2xl font-bold text-indigo-400 mt-1">
              {latest ? `${latest.cpuUsage}%` : '--'}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Latest RAM</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {latest ? `${latest.ramUsage}%` : '--'}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Availability (Window)</div>
            <div className="text-2xl font-bold text-sky-400 mt-1">
              {uptimePercent}%
            </div>
          </div>
        </div>

        <MetricChart metrics={metrics} title="CPU & RAM History (15s interval)" />

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold text-white mb-3">
            Recent Measurements
          </h3>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="pb-2">Timestamp</th>
                <th className="pb-2">CPU Usage</th>
                <th className="pb-2">RAM Usage</th>
                <th className="pb-2">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {[...metrics].reverse().map((m) => (
                <tr key={m.id}>
                  <td className="py-2 text-slate-300">
                    {new Date(m.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2 text-indigo-300">{m.cpuUsage}%</td>
                  <td className="py-2 text-emerald-300">{m.ramUsage}%</td>
                  <td className="py-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${
                        m.isUp
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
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
