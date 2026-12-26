'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect } from 'react';
import { useAuth } from '@/lib/auth';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', tag: 'Overview' },
  { href: '/projects', label: 'Projects & Teams', tag: 'Org' },
  { href: '/servers', label: 'Servers & Apps', tag: 'Infra' },
  { href: '/monitoring', label: 'Monitoring', tag: 'Metrics' },
  { href: '/alerts', label: 'Alerts & Rules', tag: 'Incidents' },
  { href: '/users', label: 'Profile & Users', tag: 'Access' },
];

export default function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070b14] text-slate-400">
        <div className="flex items-center gap-3 text-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
          Loading CloudOps Manager...
        </div>
      </div>
    );
  }

  const roleBadge =
    user.role === 'ADMIN'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : user.role === 'DEVOPS'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';

  return (
    <div className="min-h-screen flex bg-[#070b14] text-slate-100 relative">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-indigo-950/25 via-cyan-950/10 to-transparent" />

      <aside className="relative z-10 w-64 border-r border-white/[0.07] bg-slate-950/80 backdrop-blur-xl flex flex-col justify-between p-4 shrink-0">
        <div>
          <div className="flex items-center gap-3 px-2.5 py-3 mb-6 border-b border-white/[0.07]">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="w-5 h-5 text-white"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">
                CloudOps Manager
              </h1>
              <p className="text-[11px] text-slate-400">Control Plane</p>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600/90 to-cyan-600/80 text-white shadow-md shadow-indigo-500/20'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  >
                    {item.tag}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/[0.07] pt-4 space-y-3">
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-medium text-white truncate">
                {user.fullName}
              </div>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${roleBadge}`}
              >
                {user.role}
              </span>
            </div>
            <div className="text-xs text-slate-400 truncate mt-0.5">
              {user.email}
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              router.push('/login');
            }}
            className="w-full px-3 py-2 text-xs font-medium rounded-xl bg-white/[0.04] hover:bg-rose-500/15 hover:text-rose-300 border border-white/[0.07] hover:border-rose-500/30 text-slate-300 transition"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="relative z-10 flex-1 min-w-0 p-7 overflow-y-auto">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Telemetry Active
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.07] text-slate-300">
              Team: {user.team?.name ?? 'Unassigned'}
            </span>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
