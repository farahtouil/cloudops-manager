'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Alert, AlertRule, apiFetch, Server } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function AlertsPage() {
  const { user, isDevOpsOrAdmin } = useAuth();
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  // Rule form
  const [serverId, setServerId] = useState('');
  const [metricType, setMetricType] = useState('CPU');
  const [threshold, setThreshold] = useState(85);
  const [severity, setSeverity] = useState('HIGH');

  const loadAll = useCallback(async () => {
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const [ruleList, alertList, serverList] = await Promise.all([
        apiFetch<AlertRule[]>('/alert-rules'),
        apiFetch<Alert[]>(`/alerts${qs}`),
        apiFetch<Server[]>('/servers'),
      ]);
      setRules(ruleList);
      setAlerts(alertList);
      setServers(serverList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts');
    }
  }, [statusFilter]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const handleCreateRule = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/alert-rules', {
        method: 'POST',
        body: JSON.stringify({
          serverId: Number(serverId),
          metricType,
          threshold: Number(threshold),
          severity,
        }),
      });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create rule');
    }
  };

  const handleAlertAction = async (
    id: number,
    action: 'acknowledge' | 'resolve',
  ) => {
    try {
      await apiFetch(`/alerts/${id}/${action}`, { method: 'PATCH' });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleDeleteRule = async (id: number) => {
    try {
      await apiFetch(`/alert-rules/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <AppShell title="Alert Rules & Incident History">
      <div className="space-y-6">
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {isDevOpsOrAdmin && (
          <form
            onSubmit={handleCreateRule}
            className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
          >
            <h3 className="text-sm font-semibold text-white">
              Create Alert Threshold Rule
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                required
                value={serverId}
                onChange={(e) => setServerId(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              >
                <option value="">Select Server</option>
                {servers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={metricType}
                onChange={(e) => setMetricType(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              >
                <option value="CPU">CPU (%)</option>
                <option value="RAM">RAM (%)</option>
              </select>

              <input
                type="number"
                min={1}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                placeholder="Threshold %"
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              />

              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
            <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">
              Add Alert Rule
            </button>
          </form>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">
            Configured Threshold Rules
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="font-medium text-white">
                    {rule.server?.name} · {rule.metricType} &gt; {rule.threshold}%
                  </div>
                  <div className="text-xs text-slate-400">
                    Severity: {rule.severity}
                  </div>
                </div>
                {isDevOpsOrAdmin && (
                  <button
                    onClick={() => handleDeleteRule(rule.id)}
                    className="text-xs text-rose-400 hover:text-rose-300"
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Incident History
            </h3>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
            >
              <option value="">All Statuses</option>
              <option value="OPEN">OPEN</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>

          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300'
                          : alert.severity === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {alert.status}
                    </span>
                    <span className="text-slate-500">
                      {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-white">{alert.message}</p>
                </div>

                {isDevOpsOrAdmin && alert.status !== 'RESOLVED' && (
                  <div className="flex gap-2">
                    {alert.status === 'OPEN' && (
                      <button
                        onClick={() =>
                          handleAlertAction(alert.id, 'acknowledge')
                        }
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs text-white"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      onClick={() => handleAlertAction(alert.id, 'resolve')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs text-white"
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
