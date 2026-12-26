'use client';

import { useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import MetricChart from '@/components/MetricChart';
import { apiFetch, DashboardSummary, Metric, Project } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [selectedServerId, setSelectedServerId] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const qs = selectedProjectId ? `?projectId=${selectedProjectId}` : '';
      const [projList, dash] = await Promise.all([
        apiFetch<Project[]>('/projects'),
        apiFetch<DashboardSummary>(`/monitoring/summary${qs}`),
      ]);
      setProjects(projList);
      setSummary(dash);

      const activeServerId =
        selectedServerId &&
        dash.serverSnapshots.some((s) => s.serverId === selectedServerId)
          ? selectedServerId
          : (dash.serverSnapshots[0]?.serverId ?? null);

      setSelectedServerId(activeServerId);

      if (activeServerId) {
        const m = await apiFetch<Metric[]>(
          `/monitoring/metrics?serverId=${activeServerId}&limit=20`,
        );
        setMetrics(m);
      } else {
        setMetrics([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    }
  }, [selectedProjectId, selectedServerId]);

  useEffect(() => {
    if (!user) return;
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, [user, loadData]);

  return (
    <AppShell title="Dashboard">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-sm text-slate-400">Filter by Project:</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-slate-500">
            Auto-refreshes every 15s
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {summary && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <StatCard
                label="Projects"
                value={summary.counters.totalProjects}
              />
              <StatCard
                label="Servers Online"
                value={`${summary.counters.onlineServers}/${summary.counters.totalServers}`}
                accent="text-emerald-400"
              />
              <StatCard
                label="Apps Running"
                value={`${summary.counters.runningApplications}/${summary.counters.totalApplications}`}
                accent="text-sky-400"
              />
              <StatCard
                label="Open Alerts"
                value={summary.counters.openAlerts}
                accent={
                  summary.counters.openAlerts > 0
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }
              />
              <StatCard
                label="Avg CPU"
                value={`${summary.counters.avgCpu}%`}
                accent="text-indigo-400"
              />
              <StatCard
                label="Avg RAM"
                value={`${summary.counters.avgRam}%`}
                accent="text-emerald-400"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-300">
                    Server Load Telemetry
                  </h3>
                  {summary.serverSnapshots.length > 0 && (
                    <select
                      value={selectedServerId ?? ''}
                      onChange={(e) =>
                        setSelectedServerId(Number(e.target.value))
                      }
                      className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                    >
                      {summary.serverSnapshots.map((s) => (
                        <option key={s.serverId} value={s.serverId}>
                          {s.serverName} ({s.provider})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <MetricChart
                  metrics={metrics}
                  title={`Live Metrics — ${
                    summary.serverSnapshots.find(
                      (s) => s.serverId === selectedServerId,
                    )?.serverName ?? 'Server'
                  }`}
                />
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-200 mb-3">
                  Recent Alerts
                </h3>
                {summary.recentAlerts.length === 0 ? (
                  <p className="text-sm text-slate-400">No alerts triggered.</p>
                ) : (
                  <div className="space-y-3">
                    {summary.recentAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-semibold ${
                              alert.severity === 'CRITICAL'
                                ? 'text-rose-400'
                                : alert.severity === 'HIGH'
                                  ? 'text-amber-400'
                                  : 'text-sky-400'
                            }`}
                          >
                            {alert.severity}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            {alert.status}
                          </span>
                        </div>
                        <p className="text-slate-200">{alert.message}</p>
                        <p className="text-slate-500">
                          {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-200 mb-4">
                Servers Snapshot
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {summary.serverSnapshots.map((srv) => (
                  <div
                    key={srv.serverId}
                    onClick={() => setSelectedServerId(srv.serverId)}
                    className={`cursor-pointer p-4 rounded-xl border transition ${
                      selectedServerId === srv.serverId
                        ? 'bg-slate-800/80 border-indigo-500'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-white truncate">
                        {srv.serverName}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                          srv.status === 'ONLINE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : srv.status === 'MAINTENANCE'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {srv.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-3">
                      {srv.provider} · {srv.region} · {srv.projectName}
                    </p>
                    <UsageBar label="CPU" value={srv.cpuUsage} color="bg-indigo-500" />
                    <UsageBar label="RAM" value={srv.ramUsage} color="bg-emerald-500" />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  accent = 'text-white',
}: {
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${accent}`}>{value}</div>
    </div>
  );
}

function UsageBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="mb-2 last:mb-0">
      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${color}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}
