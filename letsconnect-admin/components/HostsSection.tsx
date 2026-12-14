'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Edit3,
  Globe,
  Phone,
  Power,
  Star,
  XCircle,
} from 'lucide-react';
import { reviewHostApplication, updateHostPricing } from '@/lib/adminApi';
import { AdminHost, KycStatus } from '@/lib/types';

interface HostsSectionProps {
  hosts: AdminHost[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

type HostFilter = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'ALL';

export function HostsSection({ hosts, onRefresh, onToast }: HostsSectionProps) {
  const [filter, setFilter] = useState<HostFilter>('PENDING');
  const [selectedHost, setSelectedHost] = useState<AdminHost | null>(null);
  const [modalMode, setModalMode] = useState<'approve' | 'edit'>('approve');
  const [rateCoins, setRateCoins] = useState('12');
  const [payoutPct, setPayoutPct] = useState('60');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const counts = {
    PENDING: hosts.filter((h) => h.kycStatus === 'PENDING').length,
    VERIFIED: hosts.filter((h) => h.kycStatus === 'VERIFIED').length,
    REJECTED: hosts.filter((h) => h.kycStatus === 'REJECTED').length,
    ALL: hosts.length,
  };

  const filteredHosts =
    filter === 'ALL' ? hosts : hosts.filter((h) => h.kycStatus === filter);

  const openApproveModal = (host: AdminHost) => {
    setSelectedHost(host);
    setModalMode('approve');
    setRateCoins(String(host.pricePerMinuteCoins || 12));
    setPayoutPct(String(host.payoutPercentage || 60));
    setModalError(null);
  };

  const openEditModal = (host: AdminHost) => {
    setSelectedHost(host);
    setModalMode('edit');
    setRateCoins(String(host.pricePerMinuteCoins || 12));
    setPayoutPct(String(host.payoutPercentage || 60));
    setModalError(null);
  };

  const handleConfirmPricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHost) return;
    const parsedRate = parseInt(rateCoins, 10);
    const parsedPayout = parseFloat(payoutPct);

    if (Number.isNaN(parsedRate) || parsedRate < 1 || parsedRate > 10000) {
      setModalError('Call rate must be between 1 and 10,000 coins/min.');
      return;
    }
    if (Number.isNaN(parsedPayout) || parsedPayout < 1 || parsedPayout > 100) {
      setModalError('Host payout share must be between 1% and 100%.');
      return;
    }

    setBusyId(selectedHost.userId);
    setModalError(null);
    try {
      if (modalMode === 'approve') {
        await reviewHostApplication(selectedHost.userId, {
          status: 'VERIFIED',
          pricePerMinuteCoins: parsedRate,
          payoutPercentage: parsedPayout,
        });
        onToast(
          `Approved ${selectedHost.fullName} at ${parsedRate} coins/min (${parsedPayout}% host share).`,
        );
      } else {
        await updateHostPricing(selectedHost.userId, {
          pricePerMinuteCoins: parsedRate,
          payoutPercentage: parsedPayout,
        });
        onToast(
          `Updated ${selectedHost.fullName}'s pricing to ${parsedRate} coins/min (${parsedPayout}% share).`,
        );
      }
      setSelectedHost(null);
      await onRefresh();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Unable to save host decision.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (host: AdminHost) => {
    if (!window.confirm(`Reject ${host.fullName}'s host application?`)) return;
    setBusyId(host.userId);
    try {
      await reviewHostApplication(host.userId, { status: 'REJECTED' });
      onToast(`Rejected ${host.fullName}'s host application.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to reject host.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleOnline = async (host: AdminHost) => {
    setBusyId(host.userId);
    try {
      await updateHostPricing(host.userId, { isOnline: !host.isOnline });
      onToast(
        `${host.fullName} is now ${!host.isOnline ? 'Online' : 'Offline'}.`,
      );
      await onRefresh();
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to update host status.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const statusBadge = (status: KycStatus) => {
    switch (status) {
      case 'VERIFIED':
        return 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30';
      case 'PENDING':
        return 'bg-[#FFB800]/15 text-[#FFB800] border-[#FFB800]/30';
      case 'REJECTED':
        return 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/30';
      default:
        return 'bg-slate-700/40 text-slate-300 border-slate-600/40';
    }
  };

  const previewRate = Math.max(0, parseInt(rateCoins, 10) || 0);
  const previewPayout = Math.min(100, Math.max(0, parseFloat(payoutPct) || 0));
  const hostEarnsPerMin = ((previewRate * previewPayout) / 100).toFixed(1);
  const platformKeepsPerMin = (
    previewRate -
    (previewRate * previewPayout) / 100
  ).toFixed(1);

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['PENDING', 'VERIFIED', 'REJECTED', 'ALL'] as HostFilter[]).map(
            (tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-full px-4 py-2 text-xs font-bold border transition flex items-center gap-2 ${
                    active
                      ? 'bg-[#00D4FF]/15 border-[#00D4FF] text-[#00D4FF]'
                      : 'bg-[#1A1030] border-[#342454] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span>
                    {tab === 'PENDING'
                      ? 'Pending Approvals'
                      : tab === 'VERIFIED'
                        ? 'Approved Hosts'
                        : tab === 'REJECTED'
                          ? 'Rejected'
                          : 'All Hosts'}
                  </span>
                  <span className="rounded-full bg-[#0D081A] px-2 py-0.5 font-mono text-[11px]">
                    {counts[tab]}
                  </span>
                </button>
              );
            },
          )}
        </div>
      </div>

      {/* Host Cards Grid */}
      {filteredHosts.length === 0 ? (
        <div className="rounded-2xl border border-[#342454] bg-[#1A1030] p-10 text-center">
          <p className="text-sm font-semibold text-white">
            No hosts in &ldquo;{filter}&rdquo; queue
          </p>
          <p className="text-xs text-slate-400 mt-1">
            When users submit the 4-step Host Registration inside the mobile app,
            their verified number, languages, and time slots will appear here for
            Admin pricing & approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredHosts.map((host) => (
            <div
              key={host.userId}
              className="rounded-2xl border border-[#342454] bg-[#1A1030] p-5 flex flex-col justify-between gap-4 hover:border-[#4C357A] transition"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-white">
                        {host.fullName}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadge(host.kycStatus)}`}
                      >
                        {host.kycStatus}
                      </span>
                      {host.kycStatus === 'VERIFIED' && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            host.isOnCall
                              ? 'bg-[#E11D74]/20 text-[#E11D74]'
                              : host.isOnline
                                ? 'bg-[#10B981]/20 text-[#10B981]'
                                : 'bg-slate-700/50 text-slate-400'
                          }`}
                        >
                          {host.isOnCall
                            ? '● On Call'
                            : host.isOnline
                              ? '● Online'
                              : 'Offline'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1 font-mono text-slate-300">
                        <Phone className="w-3.5 h-3.5 text-[#10B981]" />
                        {host.phoneNumber}
                      </span>
                      {host.gender && (
                        <span className="rounded-md bg-[#261844] px-2 py-0.5 text-[11px] text-slate-300">
                          {host.gender}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Admin Assigned Rate Pill */}
                  <div className="rounded-xl border border-[#FFB800]/30 bg-[#FFB800]/10 px-3 py-1.5 text-right">
                    <div className="text-xs font-mono font-extrabold text-[#FFB800] flex items-center gap-1 justify-end">
                      <Coins className="w-3.5 h-3.5" />
                      {host.pricePerMinuteCoins} coins/min
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Host share: {host.payoutPercentage}%
                    </div>
                  </div>
                </div>

                {/* Details Grid: Languages + Time Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl bg-[#0D081A]/70 border border-[#342454]/70 p-3 text-xs">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-1">
                      <Globe className="w-3.5 h-3.5 text-[#00D4FF]" />
                      Languages
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {host.languages.length > 0 ? (
                        host.languages.map((lang) => (
                          <span
                            key={lang}
                            className="rounded-full bg-[#261844] px-2 py-0.5 text-[11px] text-slate-200"
                          >
                            {lang}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-500">Not specified</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-1">
                      <Clock className="w-3.5 h-3.5 text-[#E11D74]" />
                      Preferred Time Slots
                    </div>
                    <p className="text-slate-200 leading-relaxed">
                      {host.preferredTimeSlots || 'Flexible / Not specified'}
                    </p>
                  </div>
                </div>

                {/* Host Stats when Approved */}
                {host.kycStatus === 'VERIFIED' && (
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 text-slate-200">
                      <Star className="w-3.5 h-3.5 text-[#FFB800]" />
                      {Number(host.ratingAvg || 5).toFixed(1)}
                    </span>
                    <span>{host.totalCallsCompleted} calls</span>
                    <span>{host.totalMinutesSpoken} mins</span>
                    <span className="font-mono text-[#10B981] font-semibold">
                      Earned: {host.earnedCoinsBalance} coins
                    </span>
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#342454]/70">
                {host.kycStatus === 'PENDING' ? (
                  <>
                    <button
                      type="button"
                      disabled={busyId === host.userId}
                      onClick={() => openApproveModal(host)}
                      className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] px-4 py-2.5 text-xs font-bold text-white shadow-neon hover:opacity-95 disabled:opacity-50 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Set Rate & Approve Host
                    </button>
                    <button
                      type="button"
                      disabled={busyId === host.userId}
                      onClick={() => handleReject(host)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-4 py-2.5 text-xs font-bold text-[#F43F5E] hover:bg-[#F43F5E]/20 disabled:opacity-50 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busyId === host.userId}
                      onClick={() => openEditModal(host)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-4 py-2.5 text-xs font-bold text-[#00D4FF] hover:bg-[#00D4FF]/20 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Call Rate & Payout %
                    </button>
                    {host.kycStatus === 'VERIFIED' && (
                      <button
                        type="button"
                        disabled={busyId === host.userId}
                        onClick={() => handleToggleOnline(host)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                          host.isOnline
                            ? 'border-[#F43F5E]/40 bg-[#F43F5E]/10 text-[#F43F5E] hover:bg-[#F43F5E]/20'
                            : 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981] hover:bg-[#10B981]/20'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {host.isOnline ? 'Set Offline' : 'Set Online'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approve / Edit Pricing Modal */}
      {selectedHost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#342454] bg-[#1A1030] p-6 shadow-2xl space-y-5">
            <div>
              <h3 className="text-lg font-extrabold text-white">
                {modalMode === 'approve'
                  ? `Approve ${selectedHost.fullName} as Host`
                  : `Edit Pricing · ${selectedHost.fullName}`}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Admin controls the per-minute calling rate and host earnings
                percentage. This rate appears directly in the mobile app.
              </p>
            </div>

            {modalError && (
              <div className="rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 p-3 text-xs text-rose-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleConfirmPricing} className="space-y-4">
              {/* Rate per min */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Call Price (Coins per Minute)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={rateCoins}
                  onChange={(e) => setRateCoins(e.target.value)}
                  className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00D4FF] focus:outline-none"
                  required
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[10, 12, 15, 20, 25, 30].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRateCoins(String(preset))}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-mono font-bold border transition ${
                        Number(rateCoins) === preset
                          ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                          : 'border-[#342454] bg-[#261844] text-slate-300 hover:text-white'
                      }`}
                    >
                      {preset}c/m
                    </button>
                  ))}
                </div>
              </div>

              {/* Host Payout Percentage */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Host Payout Share (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={1}
                  max={100}
                  value={payoutPct}
                  onChange={(e) => setPayoutPct(e.target.value)}
                  className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00D4FF] focus:outline-none"
                  required
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[50, 55, 60, 65, 70].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPayoutPct(String(preset))}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-mono font-bold border transition ${
                        Number(payoutPct) === preset
                          ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                          : 'border-[#342454] bg-[#261844] text-slate-300 hover:text-white'
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Split Calculator */}
              <div className="rounded-xl border border-[#342454] bg-[#0D081A] p-3.5 text-xs flex items-center justify-between">
                <div>
                  <span className="text-slate-400">Host earns: </span>
                  <strong className="font-mono text-[#10B981]">
                    {hostEarnsPerMin} c/min
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400">Platform fee: </span>
                  <strong className="font-mono text-[#FFB800]">
                    {platformKeepsPerMin} c/min
                  </strong>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedHost(null)}
                  className="flex-1 rounded-xl border border-[#342454] bg-[#261844] py-2.5 text-xs font-bold text-slate-300 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === selectedHost.userId}
                  className="flex-1 rounded-xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] py-2.5 text-xs font-bold text-white shadow-neon hover:opacity-95 disabled:opacity-50 transition"
                >
                  {busyId === selectedHost.userId
                    ? 'Saving...'
                    : modalMode === 'approve'
                      ? 'Confirm & Approve'
                      : 'Save Pricing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
