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

  const [srvName, setSrvName] = useState('');
  const [provider, setProvider] = useState('AWS');
  const [region, setRegion] = useState('eu-west-1');
  const [cpu, setCpu] = useState(4);
  const [ram, setRam] = useState(16);
  const [storage, setStorage] = useState(100);
  const [ip, setIp] = useState('');
  const [srvProjectId, setSrvProjectId] = useState('');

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
    <AppShell
      title="Servers (VPS/VM) & Applications"
      subtitle="Manage compute inventory across cloud providers and deployed services"
    >
      <div className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
            className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
              className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-gray-900">
                Register Server (VPS / VM)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={srvName}
                  onChange={(e) => setSrvName(e.target.value)}
                  placeholder="Hostname (e.g. aws-api-02)"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <input
                  required
                  value={ip}
                  onChange={(e) => setIp(e.target.value)}
                  placeholder="IP (e.g. 54.210.12.4)"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <input
                  type="number"
                  min={1}
                  value={cpu}
                  onChange={(e) => setCpu(Number(e.target.value))}
                  placeholder="vCPU"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <input
                  type="number"
                  min={1}
                  value={ram}
                  onChange={(e) => setRam(Number(e.target.value))}
                  placeholder="RAM (GB)"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <input
                  type="number"
                  min={1}
                  value={storage}
                  onChange={(e) => setStorage(Number(e.target.value))}
                  placeholder="Storage (GB)"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <select
                  required
                  value={srvProjectId}
                  onChange={(e) => setSrvProjectId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-medium text-white shadow">
                Add Server
              </button>
            </form>

            <form
              onSubmit={handleCreateApp}
              className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-gray-900">
                Deploy Application Record
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="App name (e.g. billing-api)"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <input
                  required
                  value={appVersion}
                  onChange={(e) => setAppVersion(e.target.value)}
                  placeholder="Version (1.0.0)"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <select
                  required
                  value={appServerId}
                  onChange={(e) => setAppServerId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select Environment</option>
                  {environments.map((env) => (
                    <option key={env.id} value={env.id}>
                      {env.name} ({env.type})
                    </option>
                  ))}
                </select>
              </div>
              <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-medium text-white shadow">
                Register Application
              </button>
            </form>
          </div>
        )}

        <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Servers</h3>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-600 border-b border-gray-200">
              <tr>
                <th className="pb-3">Name</th>
                <th className="pb-3">Provider / Region</th>
                <th className="pb-3">Specs</th>
                <th className="pb-3">IP</th>
                <th className="pb-3">Project</th>
                <th className="pb-3">Status</th>
                {isDevOpsOrAdmin && <th className="pb-3">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {servers.map((srv) => (
                <tr key={srv.id} className="hover:bg-gray-50">
                  <td className="py-3 font-medium text-gray-900">{srv.name}</td>
                  <td className="py-3 text-gray-700">
                    {srv.provider} · {srv.region}
                  </td>
                  <td className="py-3 text-gray-700 tabular-nums">
                    {srv.cpu} vCPU / {srv.ram} GB / {srv.storage} GB
                  </td>
                  <td className="py-3 font-mono text-xs text-gray-600">
                    {srv.ip}
                  </td>
                  <td className="py-3 text-gray-700">{srv.project?.name}</td>
                  <td className="py-3">
                    {isDevOpsOrAdmin ? (
                      <select
                        value={srv.status}
                        onChange={(e) =>
                          updateServerStatus(srv.id, e.target.value)
                        }
                        className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-xs text-gray-900"
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="OFFLINE">OFFLINE</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    ) : (
                      <span className="text-xs text-gray-700">
                        {srv.status}
                      </span>
                    )}
                  </td>
                  {isDevOpsOrAdmin && (
                    <td className="py-3">
                      <button
                        onClick={() => handleDelete(`/servers/${srv.id}`)}
                        className="text-xs text-red-600 hover:text-red-700 font-medium"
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

        <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Applications
          </h3>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-600 border-b border-gray-200">
              <tr>
                <th className="pb-3">App</th>
                <th className="pb-3">Version</th>
                <th className="pb-3">Server</th>
                <th className="pb-3">Environment</th>
                <th className="pb-3">Status</th>
                {isDevOpsOrAdmin && <th className="pb-3">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {apps.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50">
                  <td className="py-3 font-medium text-gray-900">{app.name}</td>
                  <td className="py-3 font-mono text-xs text-blue-700">
                    v{app.version}
                  </td>
                  <td className="py-3 text-gray-700">{app.server?.name}</td>
                  <td className="py-3 text-gray-700">
                    {app.environment?.name} ({app.environment?.type})
                  </td>
                  <td className="py-3">
                    {isDevOpsOrAdmin ? (
                      <select
                        value={app.status}
                        onChange={(e) =>
                          updateAppStatus(app.id, e.target.value)
                        }
                        className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-xs text-gray-900"
                      >
                        <option value="RUNNING">RUNNING</option>
                        <option value="STOPPED">STOPPED</option>
                        <option value="ERROR">ERROR</option>
                      </select>
                    ) : (
                      <span className="text-xs text-gray-700">
                        {app.status}
                      </span>
                    )}
                  </td>
                  {isDevOpsOrAdmin && (
                    <td className="py-3">
                      <button
                        onClick={() => handleDelete(`/applications/${app.id}`)}
                        className="text-xs text-red-600 hover:text-red-700 font-medium"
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
