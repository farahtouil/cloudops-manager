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
    <AppShell
      title="Dashboard"
      subtitle="Real-time infrastructure health, resource utilization & active incidents"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-slate-400">
              Scope by Project
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-900/80 border border-white/[0.08] text-xs text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <span className="text-[11px] text-slate-500">
            Auto-syncing every 15s
          </span>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {summary && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <StatCard
                label="Projects"
                value={summary.counters.totalProjects}
                accent="text-white"
              />
              <StatCard
                label="Servers Online"
                value={`${summary.counters.onlineServers}/${summary.counters.totalServers}`}
                accent="text-emerald-400"
              />
              <StatCard
                label="Apps Running"
                value={`${summary.counters.runningApplications}/${summary.counters.totalApplications}`}
                accent="text-cyan-400"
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
                accent="text-cyan-300"
              />
              <StatCard
                label="Avg RAM"
                value={`${summary.counters.avgRam}%`}
                accent="text-violet-300"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-200">
                    Server Load Telemetry
                  </h3>
                  {summary.serverSnapshots.length > 0 && (
                    <select
                      value={selectedServerId ?? ''}
                      onChange={(e) =>
                        setSelectedServerId(Number(e.target.value))
                      }
                      className="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-white/[0.08] text-xs text-white focus:outline-none focus:border-cyan-400"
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

              <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 shadow-xl shadow-black/20">
                <h3 className="text-sm font-semibold text-white mb-3.5">
                  Recent Alerts
                </h3>
                {summary.recentAlerts.length === 0 ? (
                  <p className="text-sm text-slate-400">No alerts triggered.</p>
                ) : (
                  <div className="space-y-2.5">
                    {summary.recentAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.06] text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                              alert.severity === 'CRITICAL'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                : alert.severity === 'HIGH'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            }`}
                          >
                            {alert.severity}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white/[0.05] text-slate-300 text-[10px]">
                            {alert.status}
                          </span>
                        </div>
                        <p className="text-slate-200 leading-relaxed">
                          {alert.message}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 shadow-xl shadow-black/20">
              <h3 className="text-sm font-semibold text-white mb-4">
                Servers Snapshot
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {summary.serverSnapshots.map((srv) => (
                  <div
                    key={srv.serverId}
                    onClick={() => setSelectedServerId(srv.serverId)}
                    className={`cursor-pointer p-4 rounded-xl border transition-all ${
                      selectedServerId === srv.serverId
                        ? 'bg-indigo-950/35 border-cyan-400/60 shadow-lg shadow-cyan-500/10'
                        : 'bg-slate-950/70 border-white/[0.06] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-medium text-sm text-white truncate">
                        {srv.serverName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          srv.status === 'ONLINE'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                            : srv.status === 'MAINTENANCE'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            srv.status === 'ONLINE'
                              ? 'bg-emerald-400'
                              : srv.status === 'MAINTENANCE'
                                ? 'bg-amber-400'
                                : 'bg-rose-400'
                          }`}
                        />
                        {srv.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-3.5 truncate">
                      {srv.provider} · {srv.region} · {srv.projectName}
                    </p>
                    <UsageBar
                      label="CPU"
                      value={srv.cpuUsage}
                      color="from-cyan-500 to-indigo-500"
                    />
                    <UsageBar
                      label="RAM"
                      value={srv.ramUsage}
                      color="from-violet-500 to-fuchsia-500"
                    />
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
    <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-4 shadow-lg shadow-black/15">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`text-2xl font-bold mt-1.5 tabular-nums ${accent}`}>
        {value}
      </div>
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
    <div className="mb-2.5 last:mb-0">
      <div className="flex justify-between text-[11px] text-slate-400 mb-1 tabular-nums">
        <span>{label}</span>
        <span className="text-slate-200 font-medium">{value}%</span>
      </div>
      <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-500`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}
