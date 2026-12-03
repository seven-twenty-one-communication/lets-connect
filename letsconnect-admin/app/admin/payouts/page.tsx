'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import {
  getAdminPayouts,
  updateAdminPayoutStatus,
  type AdminPayoutItem,
} from '@/lib/adminApi';

export default function AdminPayoutsPage() {
  const [payouts, setPayouts] = useState<AdminPayoutItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminPayouts();
      setPayouts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payouts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkPaid = async (payoutId: string) => {
    const ref = `UTR-${Date.now()}`;
    try {
      await updateAdminPayoutStatus(payoutId, 'PAID', ref);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payout');
    }
  };

  const handleReject = async (payoutId: string) => {
    try {
      await updateAdminPayoutStatus(payoutId, 'REJECTED');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject payout');
    }
  };

  return (
    <AdminShell>
      <div className="max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Listener UPI Payouts</h1>
          <p className="text-sm text-slate-400">
            Process listener withdrawal requests with automatic 1% / 20% TDS calculations
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-sm text-slate-400">Loading payout requests…</div>
        ) : payouts.length === 0 ? (
          <div className="p-8 rounded-2xl border border-slate-800 bg-slate-900/40 text-center text-sm text-slate-400">
            No payout requests yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="p-4">Listener</th>
                  <th className="p-4">UPI ID</th>
                  <th className="p-4">Coins / Gross</th>
                  <th className="p-4">TDS / Net INR</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {payouts.map(p => (
                  <tr key={p.id} className="hover:bg-slate-900/60">
                    <td className="p-4 font-semibold text-white">{p.listenerNickname}</td>
                    <td className="p-4 text-slate-300">{p.upiId}</td>
                    <td className="p-4 text-slate-300">
                      {p.coinsRedeemed} coins (₹{p.grossAmountInr})
                    </td>
                    <td className="p-4">
                      <span className="text-emerald-400 font-bold">₹{p.netAmountInr}</span>
                      <span className="text-xs text-slate-500 ml-1">({p.tdsPercentage}% TDS)</span>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-violet-300">
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4">
                      {p.status === 'REQUESTED' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleMarkPaid(p.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs text-white font-semibold"
                          >
                            Mark Paid
                          </button>
                          <button
                            onClick={() => handleReject(p.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-600/20 text-xs text-red-300 border border-red-700/40 font-semibold"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">{p.payoutReference || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
