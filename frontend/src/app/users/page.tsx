'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { apiFetch, Role, Team, User } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function UsersPage() {
  const { user, isAdmin, refreshProfile } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [myFullName, setMyFullName] = useState('');
  const [myPassword, setMyPassword] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('DEVOPS');
  const [newTeamId, setNewTeamId] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [userList, teamList] = await Promise.all([
        apiFetch<User[]>('/users'),
        apiFetch<Team[]>('/teams'),
      ]);
      setUsers(userList);
      setTeams(teamList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    }
  }, [isAdmin]);

  useEffect(() => {
    if (user) {
      setMyFullName(user.fullName);
      loadAdminData();
    }
  }, [user, loadAdminData]);

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: myFullName,
          ...(myPassword ? { password: myPassword } : {}),
        }),
      });
      setMyPassword('');
      await refreshProfile();
      setMessage('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile');
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({
          email: newEmail,
          fullName: newName,
          password: newPassword,
          role: newRole,
          teamId: newTeamId ? Number(newTeamId) : null,
        }),
      });
      setNewEmail('');
      setNewName('');
      setNewPassword('');
      loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create user');
    }
  };

  const handleRoleChange = async (id: number, role: Role) => {
    await apiFetch(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    loadAdminData();
  };

  const handleTeamChange = async (id: number, teamId: string) => {
    await apiFetch(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ teamId: teamId ? Number(teamId) : null }),
    });
    loadAdminData();
  };

  const handleDeleteUser = async (id: number) => {
    await apiFetch(`/users/${id}`, { method: 'DELETE' });
    loadAdminData();
  };

  return (
    <AppShell
      title="Profile & User Management"
      subtitle="Manage your personal credentials and organization RBAC roles"
    >
      <div className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm">
            {message}
          </div>
        )}

        <form
          onSubmit={handleUpdateProfile}
          className="max-w-lg bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white">My Profile</h3>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Full Name
            </label>
            <input
              required
              value={myFullName}
              onChange={(e) => setMyFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              New Password (leave empty to keep current)
            </label>
            <input
              type="password"
              value={myPassword}
              onChange={(e) => setMyPassword(e.target.value)}
              placeholder="******"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-medium text-white shadow">
            Save Profile
          </button>
        </form>

        {isAdmin && (
          <>
            <form
              onSubmit={handleCreateUser}
              className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">
                Create User (Admin)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full name"
                  className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email"
                  className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Password"
                  className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as Role)}
                  className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="DEVOPS">DEVOPS</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
                <select
                  value={newTeamId}
                  onChange={(e) => setNewTeamId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="">No Team</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-medium text-white shadow">
                Create User
              </button>
            </form>

            <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 overflow-x-auto">
              <h3 className="text-sm font-semibold text-white mb-4">
                All Users &amp; Roles
              </h3>
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-white/[0.07]">
                  <tr>
                    <th className="pb-3">Name</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Team</th>
                    <th className="pb-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 font-medium text-white">
                        {u.fullName}
                      </td>
                      <td className="py-3 text-slate-300">{u.email}</td>
                      <td className="py-3">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as Role)
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/[0.1] text-xs text-white"
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="DEVOPS">DEVOPS</option>
                          <option value="VIEWER">VIEWER</option>
                        </select>
                      </td>
                      <td className="py-3">
                        <select
                          value={u.team?.id ?? ''}
                          onChange={(e) =>
                            handleTeamChange(u.id, e.target.value)
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/[0.1] text-xs text-white"
                        >
                          <option value="">None</option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3">
                        {u.id !== user?.id && (
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="text-xs text-rose-400 hover:text-rose-300"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
