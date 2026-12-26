'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import {
  apiFetch,
  Application,
  Environment,
  Project,
  Server,
} from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function ServersPage() {
  const { user, isDevOpsOrAdmin } = useAuth();
  const [servers, setServers] = useState<Server[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [providerFilter, setProviderFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  // Server form
  const [srvName, setSrvName] = useState('');
  const [provider, setProvider] = useState('AWS');
  const [region, setRegion] = useState('eu-west-1');
  const [cpu, setCpu] = useState(4);
  const [ram, setRam] = useState(16);
  const [storage, setStorage] = useState(100);
  const [ip, setIp] = useState('');
  const [srvProjectId, setSrvProjectId] = useState('');

  // Application form
  const [appName, setAppName] = useState('');
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [appServerId, setAppServerId] = useState('');
  const [appEnvId, setAppEnvId] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (providerFilter) params.set('provider', providerFilter);
      if (statusFilter) params.set('status', statusFilter);
      const qs = params.toString() ? `?${params.toString()}` : '';

      const [srvList, appList, projList, envList] = await Promise.all([
        apiFetch<Server[]>(`/servers${qs}`),
        apiFetch<Application[]>('/applications'),
        apiFetch<Project[]>('/projects'),
        apiFetch<Environment[]>('/environments'),
      ]);
      setServers(srvList);
      setApps(appList);
      setProjects(projList);
      setEnvironments(envList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load servers');
    }
  }, [providerFilter, statusFilter]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const handleCreateServer = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/servers', {
        method: 'POST',
        body: JSON.stringify({
          name: srvName,
          provider,
          region,
          cpu: Number(cpu),
          ram: Number(ram),
          storage: Number(storage),
          ip,
          projectId: Number(srvProjectId),
        }),
      });
      setSrvName('');
      setIp('');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create server');
    }
  };

  const handleCreateApp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/applications', {
        method: 'POST',
        body: JSON.stringify({
          name: appName,
          version: appVersion,
          serverId: Number(appServerId),
          environmentId: Number(appEnvId),
        }),
      });
      setAppName('');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add application');
    }
  };

  const updateServerStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/servers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const updateAppStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDelete = async (path: string) => {
    try {
      await apiFetch(path, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <AppShell title="Servers (VPS/VM) & Applications">
      <div className="space-y-6">
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white"
          >
            <option value="">All Providers</option>
            <option value="AWS">AWS</option>
            <option value="OVH">OVH</option>
            <option value="Azure">Azure</option>
            <option value="GCP">GCP</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white"
          >
            <option value="">All Statuses</option>
            <option value="ONLINE">ONLINE</option>
            <option value="OFFLINE">OFFLINE</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
          </select>
        </div>

        {isDevOpsOrAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={handleCreateServer}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">
                Register Server (VPS / VM)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={srvName}
                  onChange={(e) => setSrvName(e.target.value)}
                  placeholder="Hostname (e.g. aws-api-02)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <input
                  required
                  value={ip}
                  onChange={(e) => setIp(e.target.value)}
                  placeholder="IP (e.g. 54.210.12.4)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  <option value="AWS">AWS</option>
                  <option value="OVH">OVH</option>
                  <option value="Azure">Azure</option>
                  <option value="GCP">GCP</option>
                </select>
                <input
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="Region (eu-west-1)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <input
                  type="number"
                  min={1}
                  value={cpu}
                  onChange={(e) => setCpu(Number(e.target.value))}
                  placeholder="vCPU"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <input
                  type="number"
                  min={1}
                  value={ram}
                  onChange={(e) => setRam(Number(e.target.value))}
                  placeholder="RAM (GB)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <input
                  type="number"
                  min={1}
                  value={storage}
                  onChange={(e) => setStorage(Number(e.target.value))}
                  placeholder="Storage (GB)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <select
                  required
                  value={srvProjectId}
                  onChange={(e) => setSrvProjectId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">
                Add Server
              </button>
            </form>

            <form
              onSubmit={handleCreateApp}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">
                Deploy Application Record
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="App name (e.g. billing-api)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <input
                  required
                  value={appVersion}
                  onChange={(e) => setAppVersion(e.target.value)}
                  placeholder="Version (1.0.0)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                />
                <select
                  required
                  value={appServerId}
                  onChange={(e) => setAppServerId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  <option value="">Select Server</option>
                  {servers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.provider})
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={appEnvId}
                  onChange={(e) => setAppEnvId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  <option value="">Select Environment</option>
                  {environments.map((env) => (
                    <option key={env.id} value={env.id}>
                      {env.name} ({env.type})
                    </option>
                  ))}
                </select>
              </div>
              <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">
                Register Application
              </button>
            </form>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold text-white mb-4">Servers</h3>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="pb-2">Name</th>
                <th className="pb-2">Provider / Region</th>
                <th className="pb-2">Specs</th>
                <th className="pb-2">IP</th>
                <th className="pb-2">Project</th>
                <th className="pb-2">Status</th>
                {isDevOpsOrAdmin && <th className="pb-2">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {servers.map((srv) => (
                <tr key={srv.id}>
                  <td className="py-3 font-medium text-white">{srv.name}</td>
                  <td className="py-3 text-slate-300">
                    {srv.provider} · {srv.region}
                  </td>
                  <td className="py-3 text-slate-300">
                    {srv.cpu} vCPU / {srv.ram} GB / {srv.storage} GB
                  </td>
                  <td className="py-3 font-mono text-xs text-slate-400">
                    {srv.ip}
                  </td>
                  <td className="py-3 text-slate-300">{srv.project?.name}</td>
                  <td className="py-3">
                    {isDevOpsOrAdmin ? (
                      <select
                        value={srv.status}
                        onChange={(e) =>
                          updateServerStatus(srv.id, e.target.value)
                        }
                        className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="OFFLINE">OFFLINE</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    ) : (
                      <span className="text-xs text-slate-300">
                        {srv.status}
                      </span>
                    )}
                  </td>
                  {isDevOpsOrAdmin && (
                    <td className="py-3">
                      <button
                        onClick={() => handleDelete(`/servers/${srv.id}`)}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold text-white mb-4">
            Applications
          </h3>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="pb-2">App</th>
                <th className="pb-2">Version</th>
                <th className="pb-2">Server</th>
                <th className="pb-2">Environment</th>
                <th className="pb-2">Status</th>
                {isDevOpsOrAdmin && <th className="pb-2">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {apps.map((app) => (
                <tr key={app.id}>
                  <td className="py-3 font-medium text-white">{app.name}</td>
                  <td className="py-3 font-mono text-xs text-slate-300">
                    v{app.version}
                  </td>
                  <td className="py-3 text-slate-300">{app.server?.name}</td>
                  <td className="py-3 text-slate-300">
                    {app.environment?.name} ({app.environment?.type})
                  </td>
                  <td className="py-3">
                    {isDevOpsOrAdmin ? (
                      <select
                        value={app.status}
                        onChange={(e) =>
                          updateAppStatus(app.id, e.target.value)
                        }
                        className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="RUNNING">RUNNING</option>
                        <option value="STOPPED">STOPPED</option>
                        <option value="ERROR">ERROR</option>
                      </select>
                    ) : (
                      <span className="text-xs text-slate-300">
                        {app.status}
                      </span>
                    )}
                  </td>
                  {isDevOpsOrAdmin && (
                    <td className="py-3">
                      <button
                        onClick={() => handleDelete(`/applications/${app.id}`)}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
