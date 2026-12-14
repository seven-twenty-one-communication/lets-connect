'use client';

import React from 'react';
import {
  ArrowUpRight,
  Coins,
  Headphones,
  IndianRupee,
  PhoneCall,
  ShieldAlert,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { AdminCallRecord, AdminOverview } from '@/lib/types';

interface OverviewSectionProps {
  overview: AdminOverview | null;
  recentCalls: AdminCallRecord[];
  onNavigate: (
    tab: 'hosts' | 'payouts' | 'users' | 'reports' | 'ledger' | 'catalog' | 'leads',
  ) => void;
}

export function OverviewSection({
  overview,
  recentCalls,
  onNavigate,
}: OverviewSectionProps) {
  const kpis = [
    {
      label: 'Pending Host Approvals',
      value: overview?.pendingHostApplications ?? 0,
      sub: 'Waiting for Admin rate & approval',
      icon: UserCheck,
      accent: 'text-[#FFB800]',
      bg: 'bg-[#FFB800]/10 border-[#FFB800]/30',
      action: () => onNavigate('hosts'),
    },
    {
      label: 'Pending Host Payouts',
      value: `₹${overview?.pendingPayoutsCoins ?? 0}`,
      sub: `${overview?.pendingPayoutsCount ?? 0} withdrawal req(s) · ₹${overview?.totalPaidOutCoins ?? 0} paid`,
      icon: IndianRupee,
      accent: 'text-[#10B981]',
      bg: 'bg-[#10B981]/10 border-[#10B981]/30',
      action: () => onNavigate('payouts'),
    },
    {
      label: 'Verified Hosts (Online)',
      value: `${overview?.verifiedHosts ?? 0} (${overview?.onlineHosts ?? 0} live)`,
      sub: `${overview?.onCallHosts ?? 0} currently on active calls`,
      icon: Headphones,
      accent: 'text-[#00D4FF]',
      bg: 'bg-[#00D4FF]/10 border-[#00D4FF]/30',
      action: () => onNavigate('hosts'),
    },
    {
      label: 'Open Safety Reports',
      value: overview?.openReports ?? 0,
      sub: `${overview?.totalReports ?? 0} total reports logged`,
      icon: ShieldAlert,
      accent: 'text-[#F43F5E]',
      bg: 'bg-[#F43F5E]/10 border-[#F43F5E]/30',
      action: () => onNavigate('reports'),
    },
    {
      label: 'Registered Users',
      value: overview?.totalUsers ?? 0,
      sub: `${overview?.activeUsers ?? 0} active · ${overview?.restrictedUsers ?? 0} restricted`,
      icon: Users,
      accent: 'text-[#00D4FF]',
      bg: 'bg-[#00D4FF]/10 border-[#00D4FF]/30',
      action: () => onNavigate('users'),
    },
    {
      label: 'Voice Calls Completed',
      value: overview?.totalCalls ?? 0,
      sub: `${overview?.totalCallMinutes ?? 0} total call mins`,
      icon: PhoneCall,
      accent: 'text-[#E11D74]',
      bg: 'bg-[#E11D74]/10 border-[#E11D74]/30',
      action: () => onNavigate('ledger'),
    },
    {
      label: 'Coins Billed (Platform Cut)',
      value: `${overview?.totalCoinsCharged ?? 0} coins`,
      sub: `Platform revenue: ${overview?.totalPlatformCommission ?? 0} coins`,
      icon: Coins,
      accent: 'text-[#FFB800]',
      bg: 'bg-[#FFB800]/10 border-[#FFB800]/30',
      action: () => onNavigate('ledger'),
    },
    {
      label: 'Wallet & Host Liability',
      value: `${overview?.totalWalletCoins ?? 0} coins`,
      sub: `Host earned pool: ₹${overview?.totalHostEarnedCoins ?? 0}`,
      icon: Wallet,
      accent: 'text-purple-400',
      bg: 'bg-purple-500/10 border-purple-500/30',
      action: () => onNavigate('payouts'),
    },
  ];

  const hasAlerts =
    (overview?.pendingHostApplications ?? 0) > 0 ||
    (overview?.pendingPayoutsCount ?? 0) > 0 ||
    (overview?.openReports ?? 0) > 0;

  return (
    <div className="space-y-6">
      {hasAlerts && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(overview?.pendingHostApplications ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('hosts')}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#FFB800]/40 bg-[#FFB800]/10 p-4 text-left hover:bg-[#FFB800]/15 transition"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFB800]">
                  Host Approvals
                </p>
                <p className="text-xs font-semibold text-white mt-1">
                  {overview?.pendingHostApplications} pending application(s)
                </p>
              </div>
              <ArrowUpRight className="w-5 h-5 text-[#FFB800] shrink-0" />
            </button>
          )}

          {(overview?.pendingPayoutsCount ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('payouts')}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/10 p-4 text-left hover:bg-[#10B981]/15 transition"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                  Host UPI Payouts
                </p>
                <p className="text-xs font-semibold text-white mt-1">
                  {overview?.pendingPayoutsCount} request(s) · ₹
                  {overview?.pendingPayoutsCoins}
                </p>
              </div>
              <ArrowUpRight className="w-5 h-5 text-[#10B981] shrink-0" />
            </button>
          )}

          {(overview?.openReports ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 p-4 text-left hover:bg-[#F43F5E]/15 transition"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F43F5E]">
                  Safety Reports
                </p>
                <p className="text-xs font-semibold text-white mt-1">
                  {overview?.openReports} open moderation ticket(s)
                </p>
              </div>
              <ArrowUpRight className="w-5 h-5 text-[#F43F5E] shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.action}
              className="group rounded-2xl border border-[#342454] bg-[#1A1030] p-5 text-left hover:border-[#00D4FF]/50 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  {kpi.label}
                </span>
                <div
                  className={`h-9 w-9 rounded-xl border flex items-center justify-center ${kpi.bg} ${kpi.accent}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-extrabold font-mono text-white tracking-tight">
                {kpi.value}
              </div>
              <div className="mt-1.5 text-xs text-slate-400 flex items-center justify-between">
                <span className="truncate">{kpi.sub}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#00D4FF] transition shrink-0" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Recent Voice Calls Preview */}
      <div className="rounded-2xl border border-[#342454] bg-[#1A1030] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-[#342454]">
          <div>
            <h2 className="text-base font-bold text-white">Recent Voice Calls</h2>
            <p className="text-xs text-slate-400">
              Latest 1-on-1 call sessions and per-minute coin billing
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ledger')}
            className="text-xs font-semibold text-[#00D4FF] hover:underline"
          >
            View full ledger →
          </button>
        </div>

        {recentCalls.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No voice calls recorded yet. Once callers connect with hosts on mobile,
            live call billing will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#261844]/60 text-slate-300 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-5 py-3">Caller → Host</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Rate</th>
                  <th className="px-5 py-3 text-right">Billed / Platform Cut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#342454]/60">
                {recentCalls.slice(0, 6).map((call) => (
                  <tr key={call.callSessionId} className="hover:bg-[#261844]/30">
                    <td className="px-5 py-3.5 font-medium text-white whitespace-nowrap">
                      {call.callerNickname}{' '}
                      <span className="text-slate-500">→</span>{' '}
                      <span className="text-[#00D4FF]">{call.listenerNickname}</span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          call.status === 'CONNECTED'
                            ? 'bg-[#10B981]/20 text-[#10B981]'
                            : call.status === 'COMPLETED'
                              ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                              : 'bg-slate-700/60 text-slate-300'
                        }`}
                      >
                        {call.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-300 whitespace-nowrap">
                      {Math.floor((call.durationSeconds ?? 0) / 60)}m{' '}
                      {(call.durationSeconds ?? 0) % 60}s
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-300 whitespace-nowrap">
                      {call.ratePerMinuteCoins} c/min
                    </td>
                    <td className="px-5 py-3.5 font-mono text-right whitespace-nowrap">
                      <span className="text-[#FFB800] font-bold">
                        {call.totalCoinsCharged ?? 0}c
                      </span>
                      <span className="text-slate-500">
                        {' '}
                        (+{call.platformCommissionCoins ?? 0}c fee)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
