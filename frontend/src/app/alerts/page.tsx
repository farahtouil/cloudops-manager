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
    <AppShell
      title="Alert Rules & Incident History"
      subtitle="Configure CPU/RAM threshold policies and triage active incidents"
    >
      <div className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {isDevOpsOrAdmin && (
          <form
            onSubmit={handleCreateRule}
            className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-gray-900">
              Create Alert Threshold Rule
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                required
                value={serverId}
                onChange={(e) => setServerId(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
                className="px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
                className="px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />

              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
            <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-xs font-medium text-white shadow-lg shadow-blue-500/30">
              Add Alert Rule
            </button>
          </form>
        )}

        <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3.5">
            Configured Threshold Rules
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-3.5 rounded-xl bg-white/70 border border-gray-200 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="font-medium text-gray-900">
                    {rule.server?.name} · {rule.metricType} &gt;{' '}
                    {rule.threshold}%
                  </div>
                  <div className="text-xs text-gray-600 mt-0.5">
                    Severity: {rule.severity}
                  </div>
                </div>
                {isDevOpsOrAdmin && (
                  <button
                    onClick={() => handleDeleteRule(rule.id)}
                    className="text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              Incident History
            </h3>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
                className="p-4 rounded-xl bg-white/70 border border-gray-200 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold text-[10px] ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-red-100 text-red-700 border border-red-300'
                          : alert.severity === 'HIGH'
                            ? 'bg-amber-100 text-amber-700 border border-amber-300'
                            : 'bg-blue-100 text-blue-700 border border-blue-300'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-gray-200 text-gray-700 text-[10px]">
                      {alert.status}
                    </span>
                    <span className="text-gray-500 tabular-nums">
                      {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-900">{alert.message}</p>
                </div>

                {isDevOpsOrAdmin && alert.status !== 'RESOLVED' && (
                  <div className="flex gap-2">
                    {alert.status === 'OPEN' && (
                      <button
                        onClick={() =>
                          handleAlertAction(alert.id, 'acknowledge')
                        }
                        className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-xs font-medium text-amber-700 transition"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      onClick={() => handleAlertAction(alert.id, 'resolve')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-xs font-medium text-emerald-700 transition"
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
