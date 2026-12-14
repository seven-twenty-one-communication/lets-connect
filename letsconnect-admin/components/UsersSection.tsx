'use client';

import React, { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Coins,
  Search,
  ShieldAlert,
  User as UserIcon,
} from 'lucide-react';
import { adjustUserWallet, updateUserStatus } from '@/lib/adminApi';
import { AdminUser, UserRole, UserStatus } from '@/lib/types';

interface UsersSectionProps {
  users: AdminUser[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function UsersSection({ users, onRefresh, onToast }: UsersSectionProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [walletUser, setWalletUser] = useState<AdminUser | null>(null);
  const [walletAction, setWalletAction] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [coinAmount, setCoinAmount] = useState('100');
  const [reason, setReason] = useState('Admin support bonus');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const filtered = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.nickname.toLowerCase().includes(q) ||
      u.phoneNumber.toLowerCase().includes(q)
    );
  });

  const handleStatusChange = async (user: AdminUser, next: UserStatus) => {
    if (
      next !== 'ACTIVE' &&
      !window.confirm(`Set ${user.nickname}'s account status to ${next}?`)
    ) {
      return;
    }
    setBusyId(user.userId);
    try {
      await updateUserStatus(user.userId, next);
      onToast(`${user.nickname} is now ${next}.`);
      await onRefresh();
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to update user status.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleWalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletUser) return;
    const coins = parseInt(coinAmount, 10);
    if (Number.isNaN(coins) || coins < 1) {
      setModalError('Enter a positive coin amount.');
      return;
    }
    setBusyId(walletUser.userId);
    setModalError(null);
    try {
      const res = await adjustUserWallet(walletUser.userId, {
        action: walletAction,
        coins,
        reason: reason.trim() || 'Admin manual adjustment',
      });
      onToast(
        `${walletAction === 'CREDIT' ? 'Credited' : 'Debited'} ${coins} coins for ${walletUser.nickname}. New balance: ${res.coinBalance}.`,
      );
      setWalletUser(null);
      await onRefresh();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Unable to adjust wallet.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Role Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by nickname or mobile number..."
            className="w-full rounded-2xl border border-[#342454] bg-[#1A1030] pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-400 focus:border-[#00D4FF] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['ALL', 'USER', 'LISTENER', 'ADMIN'] as Array<UserRole | 'ALL'>).map(
            (role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold border transition ${
                  roleFilter === role
                    ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                    : 'border-[#342454] bg-[#1A1030] text-slate-300 hover:border-slate-500'
                }`}
              >
                {role === 'ALL'
                  ? 'All Roles'
                  : role === 'LISTENER'
                    ? 'Hosts'
                    : role === 'USER'
                      ? 'Callers'
                      : 'Admins'}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-[#342454] bg-[#1A1030] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No users match your search filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#261844]/70 text-slate-300 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role / Status</th>
                  <th className="px-4 py-3">Wallet Coins</th>
                  <th className="px-4 py-3">Host Earned</th>
                  <th className="px-4 py-3 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#342454]/60">
                {filtered.map((user) => (
                  <tr key={user.userId} className="hover:bg-[#261844]/30">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-[#261844] border border-[#342454] flex items-center justify-center text-[#00D4FF] shrink-0">
                          <UserIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            {user.nickname}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {user.phoneNumber}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            user.role === 'ADMIN'
                              ? 'bg-[#E11D74]/20 text-[#E11D74]'
                              : user.role === 'LISTENER'
                                ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                                : 'bg-slate-700/60 text-slate-300'
                          }`}
                        >
                          {user.role === 'LISTENER' ? 'HOST' : user.role}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            user.status === 'ACTIVE'
                              ? 'bg-[#10B981]/15 text-[#10B981]'
                              : user.status === 'SUSPENDED'
                                ? 'bg-[#FFB800]/15 text-[#FFB800]'
                                : 'bg-[#F43F5E]/20 text-[#F43F5E]'
                          }`}
                        >
                          {user.status}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 font-mono font-bold text-[#FFB800] whitespace-nowrap">
                      {user.coinBalance} coins
                    </td>

                    <td className="px-4 py-3.5 font-mono text-[#10B981] whitespace-nowrap">
                      {user.earnedCoinsBalance} coins
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === user.userId}
                          onClick={() => {
                            setWalletUser(user);
                            setWalletAction('CREDIT');
                            setCoinAmount('100');
                            setReason('Admin coin credit');
                            setModalError(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#FFB800]/40 bg-[#FFB800]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#FFB800] hover:bg-[#FFB800]/20 transition"
                        >
                          <Coins className="w-3 h-3" />
                          Coins
                        </button>

                        {user.status === 'ACTIVE' ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === user.userId || user.role === 'ADMIN'}
                              onClick={() => handleStatusChange(user, 'SUSPENDED')}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/20 disabled:opacity-40 transition"
                            >
                              <ShieldAlert className="w-3 h-3" />
                              Suspend
                            </button>
                            <button
                              type="button"
                              disabled={busyId === user.userId || user.role === 'ADMIN'}
                              onClick={() => handleStatusChange(user, 'BANNED')}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#F43F5E] hover:bg-[#F43F5E]/20 disabled:opacity-40 transition"
                            >
                              <Ban className="w-3 h-3" />
                              Ban
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === user.userId}
                            onClick={() => handleStatusChange(user, 'ACTIVE')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#10B981] hover:bg-[#10B981]/20 transition"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Wallet Adjustment Modal */}
      {walletUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#342454] bg-[#1A1030] p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-lg font-extrabold text-white">
                Adjust Wallet · {walletUser.nickname}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Current Balance:{' '}
                <strong className="font-mono text-[#FFB800]">
                  {walletUser.coinBalance} coins
                </strong>
              </p>
            </div>

            {modalError && (
              <div className="rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 p-3 text-xs text-rose-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleWalletSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(['CREDIT', 'DEBIT'] as const).map((act) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setWalletAction(act)}
                    className={`rounded-xl py-2.5 text-xs font-bold border transition ${
                      walletAction === act
                        ? act === 'CREDIT'
                          ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                          : 'border-[#F43F5E] bg-[#F43F5E]/15 text-[#F43F5E]'
                        : 'border-[#342454] bg-[#0D081A] text-slate-400'
                    }`}
                  >
                    {act === 'CREDIT' ? '+ Credit Coins' : '- Debit Coins'}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Coin Amount
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={coinAmount}
                  onChange={(e) => setCoinAmount(e.target.value)}
                  className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00D4FF] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Audit Note / Reason
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Refund for dropped call / promotional credit"
                  className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3.5 py-2.5 text-xs text-white focus:border-[#00D4FF] focus:outline-none"
                  required
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setWalletUser(null)}
                  className="flex-1 rounded-xl border border-[#342454] bg-[#261844] py-2.5 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === walletUser.userId}
                  className="flex-1 rounded-xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] py-2.5 text-xs font-bold text-white shadow-neon disabled:opacity-50"
                >
                  {busyId === walletUser.userId ? 'Applying...' : 'Apply Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
