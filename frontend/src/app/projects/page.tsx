'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { apiFetch, Environment, Project, Team } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function ProjectsPage() {
  const { user, isAdmin } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [teamFilter, setTeamFilter] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const [teamName, setTeamName] = useState('');
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTeamId, setProjTeamId] = useState('');
  const [envName, setEnvName] = useState('');
  const [envType, setEnvType] = useState('dev');
  const [envProjectId, setEnvProjectId] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (teamFilter) params.set('teamId', teamFilter);
      if (search) params.set('search', search);
      const qs = params.toString() ? `?${params.toString()}` : '';

      const [projList, teamList, envList] = await Promise.all([
        apiFetch<Project[]>(`/projects${qs}`),
        apiFetch<Team[]>('/teams'),
        apiFetch<Environment[]>('/environments'),
      ]);
      setProjects(projList);
      setTeams(teamList);
      setEnvironments(envList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    }
  }, [teamFilter, search]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const handleCreateTeam = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/teams', {
        method: 'POST',
        body: JSON.stringify({ name: teamName }),
      });
      setTeamName('');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create team');
    }
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: projName,
          description: projDesc,
          teamId: projTeamId ? Number(projTeamId) : null,
        }),
      });
      setProjName('');
      setProjDesc('');
      setProjTeamId('');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create project');
    }
  };

  const handleCreateEnvironment = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/environments', {
        method: 'POST',
        body: JSON.stringify({
          name: envName,
          type: envType,
          projectId: Number(envProjectId),
        }),
      });
      setEnvName('');
      loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not create environment',
      );
    }
  };

  const handleDelete = async (path: string) => {
    setError('');
    try {
      await apiFetch(path, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <AppShell
      title="Projects, Teams & Environments"
      subtitle="Organize cloud workloads by team ownership and deployment stage"
    >
      <div className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="px-3.5 py-2 rounded-xl bg-slate-900/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-900/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
          >
            <option value="">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form
              onSubmit={handleCreateTeam}
              className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">New Team</h3>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team name (e.g. Cloud SRE)"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-medium text-white shadow">
                Add Team
              </button>
            </form>

            <form
              onSubmit={handleCreateProject}
              className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">New Project</h3>
              <input
                required
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Project name"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <input
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Short description"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <select
                value={projTeamId}
                onChange={(e) => setProjTeamId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="">No team assigned</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-medium text-white shadow">
                Create Project
              </button>
            </form>

            <form
              onSubmit={handleCreateEnvironment}
              className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">
                New Environment
              </h3>
              <input
                required
                value={envName}
                onChange={(e) => setEnvName(e.target.value)}
                placeholder="Env name (e.g. Prod EU)"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={envType}
                  onChange={(e) => setEnvType(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="dev">dev</option>
                  <option value="staging">staging</option>
                  <option value="prod">prod</option>
                </select>
                <select
                  required
                  value={envProjectId}
                  onChange={(e) => setEnvProjectId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="">Select project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-medium text-white shadow">
                Add Environment
              </button>
            </form>
          </div>
        )}

        <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Projects</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                className="p-4 rounded-xl bg-slate-950/70 border border-white/[0.06] space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-white">{project.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {project.description || 'No description'}
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(`/projects/${project.id}`)}
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-xs pt-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] text-slate-300">
                    Team: {project.team?.name ?? 'None'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] text-slate-300">
                    Servers: {project.servers?.length ?? 0}
                  </span>
                  {project.environments?.map((env) => (
                    <span
                      key={env.id}
                      className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/25 text-cyan-300"
                    >
                      {env.name} ({env.type})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Teams</h3>
            <div className="space-y-2">
              {teams.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-white/[0.06] text-sm"
                >
                  <div>
                    <span className="font-medium text-white">{t.name}</span>
                    <span className="ml-2 text-xs text-slate-400">
                      ({t.members?.length ?? 0} members)
                    </span>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(`/teams/${t.id}`)}
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-white mb-3">
              Environments
            </h3>
            <div className="space-y-2">
              {environments.map((env) => (
                <div
                  key={env.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-white/[0.06] text-sm"
                >
                  <div>
                    <span className="font-medium text-white">{env.name}</span>
                    <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300">
                      {env.type}
                    </span>
                    <span className="ml-2 text-xs text-slate-400">
                      · {env.project?.name}
                    </span>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(`/environments/${env.id}`)}
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
