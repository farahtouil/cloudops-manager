'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect } from 'react';
import { useAuth } from '@/lib/auth';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard' },
  { href: '/projects', label: 'Projects & Teams' },
  { href: '/servers', label: 'Servers & Apps' },
  { href: '/monitoring', label: 'Monitoring' },
  { href: '/alerts', label: 'Alerts & Rules' },
  { href: '/users', label: 'Profile & Users' },
];

export default function AppShell({
  title,
  children,
}: {
  title: string;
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
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">
        Loading CloudOps Manager...
      </div>
    );
  }

  const roleColor =
    user.role === 'ADMIN'
      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
      : user.role === 'DEVOPS'
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
        : 'bg-sky-500/20 text-sky-300 border-sky-500/40';

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      <aside className="w-60 border-r border-slate-800 bg-slate-900/70 flex flex-col justify-between p-4 shrink-0">
        <div>
          <div className="px-2 py-3 mb-6 border-b border-slate-800">
            <h1 className="text-lg font-bold tracking-tight text-white">
              CloudOps Manager
            </h1>
            <p className="text-xs text-slate-400">Mini Cloud Console</p>
          </div>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block px-3 py-2 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-800 pt-4 space-y-3">
          <div className="px-2">
            <div className="text-sm font-medium text-white truncate">
              {user.fullName}
            </div>
            <div className="text-xs text-slate-400 truncate">{user.email}</div>
            <span
              className={`inline-block mt-2 text-[11px] font-semibold px-2 py-0.5 rounded border ${roleColor}`}
            >
              {user.role}
            </span>
          </div>
          <button
            onClick={() => {
              logout();
              router.push('/login');
            }}
            className="w-full px-3 py-2 text-sm text-left rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 overflow-y-auto">
        <header className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
          <h2 className="text-2xl font-semibold text-white">{title}</h2>
          <div className="text-xs text-slate-400">
            Team: {user.team?.name ?? 'Unassigned'}
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
