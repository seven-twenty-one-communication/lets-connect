'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import {
  getAdminListeners,
  updateListenerKyc,
  type AdminListenerItem,
} from '@/lib/adminApi';

const KYC_FILTERS = ['', 'PENDING', 'VERIFIED', 'REJECTED'];

export default function AdminListenersPage() {
  const [listeners, setListeners] = useState<AdminListenerItem[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminListeners(filter || undefined);
      setListeners(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load listeners');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleKyc = async (userId: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await updateListenerKyc(userId, status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update KYC status');
    }
  };

  return (
    <AdminShell>
      <div className="max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Listeners & Approvals</h1>
            <p className="text-sm text-slate-400">
              Approve or reject listener applications and monitor live rates
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {KYC_FILTERS.map(s => (
              <button
                key={s || 'ALL'}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  filter === s
                    ? 'bg-violet-600 border-violet-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {s || 'All'}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-sm text-slate-400">Loading listeners…</div>
        ) : listeners.length === 0 ? (
          <div className="p-8 rounded-2xl border border-slate-800 bg-slate-900/40 text-center text-sm text-slate-400">
            No listeners found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {listeners.map(listener => (
              <div
                key={listener.userId}
                className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-bold text-white text-lg">{listener.nickname}</div>
                    <div className="text-xs text-slate-400">{listener.phoneNumber}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-800 text-amber-300">
                    {listener.pricePerMinuteCoins} coins/min
                  </span>
                </div>

                <p className="text-xs text-slate-300 line-clamp-2">
                  {listener.bio || 'No bio provided.'}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">
                      Status: <strong className="text-white">{listener.kycStatus}</strong>
                    </span>
                    <span className={listener.isOnline ? 'text-emerald-400' : 'text-slate-500'}>
                      {listener.isOnline ? '● Online' : '○ Offline'}
                    </span>
                  </div>

                  {listener.kycStatus === 'PENDING' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleKyc(listener.userId, 'VERIFIED')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleKyc(listener.userId, 'REJECTED')}
                        className="px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-700/40 font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
