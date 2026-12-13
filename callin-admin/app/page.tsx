'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminShell from '@/components/AdminShell';
import { getAdminOverview, type AdminOverview } from '@/lib/adminApi';

export default function AdminHomePage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminOverview()
      .then(setOverview)
      .catch(err => setError(err instanceof Error ? err.message : 'Unable to load overview'));
  }, []);

  const cards = [
    { label: 'Total Users', value: overview?.totalUsers ?? '—', href: '/admin/listeners' },
    { label: 'Online Listeners', value: overview?.onlineListeners ?? '—', href: '/admin/listeners' },
    { label: 'Pending Host Leads', value: overview?.pendingLeads ?? '—', href: '/admin/leads' },
    { label: 'Pending Listener KYC', value: overview?.pendingKyc ?? '—', href: '/admin/listeners' },
    { label: 'Open Safety Reports', value: overview?.openReports ?? '—', href: '/admin/reports' },
    { label: 'Pending UPI Payouts', value: overview?.pendingPayouts ?? '—', href: '/admin/payouts' },
    { label: 'Total Listeners', value: overview?.totalListeners ?? '—', href: '/admin/listeners' },
    { label: 'Total Calls Logged', value: overview?.totalCalls ?? '—', href: '/' },
  ];

  return (
    <AdminShell>
      <div className="max-w-6xl space-y-8">
        <header className="border-b border-slate-800 pb-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Operations Overview</h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time snapshot of users, host enrollment leads, KYC, safety reports, and payouts
            </p>
          </div>
          <Link
            href="/expert"
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white transition"
          >
            View /expert Host Portal
          </Link>
        </header>

        {error && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-800 text-sm text-red-300">
            {error === 'UNAUTHORIZED'
              ? 'Your account does not have ADMIN role permissions. Sign in with an ADMIN account.'
              : error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {cards.map(card => (
            <Link
              key={card.label}
              href={card.href}
              className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 hover:border-violet-500/50 transition space-y-2"
            >
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {card.label}
              </div>
              <div className="text-3xl font-extrabold text-white">{card.value}</div>
            </Link>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
