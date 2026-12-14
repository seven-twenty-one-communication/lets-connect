'use client';

import React, { useState } from 'react';
import { Coins, PhoneCall, PhoneOff } from 'lucide-react';
import { forceEndAdminCall } from '@/lib/adminApi';
import { AdminCallRecord, AdminTransaction } from '@/lib/types';

interface LedgerSectionProps {
  calls: AdminCallRecord[];
  transactions: AdminTransaction[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function LedgerSection({
  calls,
  transactions,
  onRefresh,
  onToast,
}: LedgerSectionProps) {
  const [subTab, setSubTab] = useState<'calls' | 'transactions'>('calls');
  const [endingId, setEndingId] = useState<string | null>(null);

  const handleForceEnd = async (call: AdminCallRecord) => {
    if (
      !window.confirm(
        `Force-terminate active call between ${call.callerNickname} and ${call.listenerNickname}?`,
      )
    ) {
      return;
    }
    setEndingId(call.callSessionId);
    try {
      await forceEndAdminCall(call.callSessionId);
      onToast(`Force-ended call ${call.channelName}.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to force-end call.');
    } finally {
      setEndingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('calls')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold border transition ${
            subTab === 'calls'
              ? 'border-[#E11D74] bg-[#E11D74]/15 text-[#E11D74]'
              : 'border-[#342454] bg-[#1A1030] text-slate-300 hover:border-slate-500'
          }`}
        >
          <PhoneCall className="w-3.5 h-3.5" />
          Voice Call Sessions ({calls.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('transactions')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold border transition ${
            subTab === 'transactions'
              ? 'border-[#FFB800] bg-[#FFB800]/15 text-[#FFB800]'
              : 'border-[#342454] bg-[#1A1030] text-slate-300 hover:border-slate-500'
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          Coin Ledger ({transactions.length})
        </button>
      </div>

      {subTab === 'calls' ? (
        <div className="rounded-2xl border border-[#342454] bg-[#1A1030] overflow-hidden">
          {calls.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No voice calls recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#261844]/70 text-slate-300 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Caller → Host</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Rate</th>
                    <th className="px-4 py-3">Total Charged</th>
                    <th className="px-4 py-3">Host Earned</th>
                    <th className="px-4 py-3">Platform Fee</th>
                    <th className="px-4 py-3 text-right">Action / Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#342454]/60">
                  {calls.map((c) => {
                    const isLive =
                      c.status === 'RINGING' || c.status === 'CONNECTED';
                    return (
                      <tr
                        key={c.callSessionId}
                        className="hover:bg-[#261844]/30"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-semibold text-white">
                            {c.callerNickname}{' '}
                            <span className="text-slate-500">→</span>{' '}
                            <span className="text-[#00D4FF]">
                              {c.listenerNickname}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {c.channelName}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              c.status === 'CONNECTED'
                                ? 'bg-[#10B981]/20 text-[#10B981]'
                                : c.status === 'RINGING'
                                  ? 'bg-[#FFB800]/20 text-[#FFB800]'
                                  : c.status === 'COMPLETED'
                                    ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                                    : 'bg-slate-700/50 text-slate-300'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                          {Math.floor((c.durationSeconds ?? 0) / 60)}m{' '}
                          {(c.durationSeconds ?? 0) % 60}s
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                          {c.ratePerMinuteCoins}c/m
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-[#FFB800] whitespace-nowrap">
                          {c.totalCoinsCharged ?? 0}c
                        </td>
                        <td className="px-4 py-3 font-mono text-[#10B981] whitespace-nowrap">
                          +{c.listenerCoinsEarned ?? 0}c
                        </td>
                        <td className="px-4 py-3 font-mono text-[#E11D74] whitespace-nowrap">
                          +{c.platformCommissionCoins ?? 0}c
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isLive ? (
                            <button
                              type="button"
                              disabled={endingId === c.callSessionId}
                              onClick={() => handleForceEnd(c)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#F43F5E]/50 bg-[#F43F5E]/15 px-2.5 py-1 text-[11px] font-bold text-[#F43F5E] hover:bg-[#F43F5E]/25 transition"
                            >
                              <PhoneOff className="w-3 h-3" />
                              Force End
                            </button>
                          ) : (
                            <span className="text-slate-400">
                              {c.disconnectReason || '—'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#342454] bg-[#1A1030] overflow-hidden">
          {transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No coin transactions recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#261844]/70 text-slate-300 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Balance After</th>
                    <th className="px-4 py-3 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#342454]/60">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#261844]/30">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-white">
                          {tx.userNickname}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {tx.userPhone}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded-full bg-[#261844] border border-[#342454] px-2.5 py-0.5 text-[10px] font-mono text-slate-200">
                          {tx.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 max-w-xs truncate">
                        {tx.description || tx.referenceId || '—'}
                      </td>
                      <td
                        className={`px-4 py-3 font-mono font-bold text-right whitespace-nowrap ${
                          tx.amount >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                        }`}
                      >
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300 text-right whitespace-nowrap">
                        {tx.balanceAfter}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-400 text-right whitespace-nowrap">
                        {tx.createdAt
                          ? new Date(tx.createdAt).toLocaleString()
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
