'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  IndianRupee,
  Phone,
  Send,
  XCircle,
} from 'lucide-react';
import { processAdminPayout } from '@/lib/adminApi';
import { AdminPayoutRequest, PayoutStatus } from '@/lib/types';

interface PayoutsSectionProps {
  payouts: AdminPayoutRequest[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

type PayoutFilter = PayoutStatus | 'ALL';

export function PayoutsSection({
  payouts,
  onRefresh,
  onToast,
}: PayoutsSectionProps) {
  const [filter, setFilter] = useState<PayoutFilter>('PENDING');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activePayout, setActivePayout] = useState<AdminPayoutRequest | null>(
    null,
  );
  const [modalAction, setModalAction] = useState<'PAID' | 'REJECTED'>('PAID');
  const [utrRef, setUtrRef] = useState('');
  const [notes, setNotes] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const counts: Record<PayoutFilter, number> = {
    PENDING: payouts.filter((p) => p.status === 'PENDING').length,
    APPROVED: payouts.filter((p) => p.status === 'APPROVED').length,
    PAID: payouts.filter((p) => p.status === 'PAID').length,
    REJECTED: payouts.filter((p) => p.status === 'REJECTED').length,
    ALL: payouts.length,
  };

  const filtered =
    filter === 'ALL' ? payouts : payouts.filter((p) => p.status === filter);

  const copyUpi = async (upi: string) => {
    try {
      await navigator.clipboard.writeText(upi);
      onToast(`Copied UPI ID: ${upi}`);
    } catch {
      onToast(`UPI ID: ${upi}`);
    }
  };

  const handleQuickApprove = async (payout: AdminPayoutRequest) => {
    setBusyId(payout.id);
    try {
      await processAdminPayout(payout.id, {
        status: 'APPROVED',
        adminNotes: 'Approved for UPI settlement',
      });
      onToast(
        `Approved ₹${payout.amountInr} payout for ${payout.hostName}. Ready to mark Paid once transferred.`,
      );
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to approve payout.');
    } finally {
      setBusyId(null);
    }
  };

  const openActionModal = (
    payout: AdminPayoutRequest,
    action: 'PAID' | 'REJECTED',
  ) => {
    setActivePayout(payout);
    setModalAction(action);
    setUtrRef(action === 'PAID' ? `UTR${Date.now().toString().slice(-8)}` : '');
    setNotes(
      action === 'PAID'
        ? 'Settled via UPI transfer'
        : 'Invalid UPI ID or bank verification issue',
    );
    setModalError(null);
  };

  const handleConfirmModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayout) return;
    if (modalAction === 'PAID' && !utrRef.trim()) {
      setModalError('Enter the UPI UTR / Transaction Reference ID.');
      return;
    }

    setBusyId(activePayout.id);
    setModalError(null);
    try {
      await processAdminPayout(activePayout.id, {
        status: modalAction,
        transactionReference: modalAction === 'PAID' ? utrRef.trim() : undefined,
        adminNotes: notes.trim() || undefined,
      });
      onToast(
        modalAction === 'PAID'
          ? `Marked ₹${activePayout.amountInr} as PAID to ${activePayout.hostName} (${utrRef.trim()}).`
          : `Rejected payout for ${activePayout.hostName} and refunded ${activePayout.coinsRequested} earned coins.`,
      );
      setActivePayout(null);
      await onRefresh();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Unable to process payout.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const statusBadge = (status: PayoutStatus) => {
    switch (status) {
      case 'PENDING':
        return 'bg-[#FFB800]/15 text-[#FFB800] border-[#FFB800]/35';
      case 'APPROVED':
        return 'bg-[#00D4FF]/15 text-[#00D4FF] border-[#00D4FF]/35';
      case 'PAID':
        return 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/35';
      case 'REJECTED':
        return 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/35';
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['PENDING', 'APPROVED', 'PAID', 'REJECTED', 'ALL'] as PayoutFilter[]).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-4 py-2 text-xs font-bold border transition flex items-center gap-2 ${
                filter === tab
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                  : 'border-[#342454] bg-[#1A1030] text-slate-300 hover:border-slate-500'
              }`}
            >
              <span>{tab === 'ALL' ? 'All Requests' : tab}</span>
              <span className="rounded-full bg-[#0D081A] px-2 py-0.5 font-mono text-[11px]">
                {counts[tab]}
              </span>
            </button>
          ),
        )}
      </div>

      {/* Payout Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#342454] bg-[#1A1030] p-10 text-center">
          <IndianRupee className="w-8 h-8 text-[#10B981] mx-auto mb-2" />
          <p className="text-sm font-bold text-white">
            No {filter === 'ALL' ? '' : filter.toLowerCase()} host payout requests
          </p>
          <p className="text-xs text-slate-400 mt-1">
            When hosts request a UPI withdrawal from their earned coins in the
            mobile app, requests appear here for Admin approval and settlement.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((payout) => (
            <div
              key={payout.id}
              className="rounded-2xl border border-[#342454] bg-[#1A1030] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-white">
                        {payout.hostName}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadge(payout.status)}`}
                      >
                        {payout.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 inline-flex items-center gap-1 font-mono">
                      <Phone className="w-3.5 h-3.5 text-[#00D4FF]" />
                      {payout.hostPhone}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1.5 text-right">
                    <div className="text-base font-mono font-black text-[#10B981]">
                      ₹{Number(payout.amountInr).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] font-mono text-slate-300">
                      {payout.coinsRequested} earned coins
                    </div>
                  </div>
                </div>

                {/* UPI Box */}
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#342454] bg-[#0D081A]/80 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Host UPI ID
                    </div>
                    <div className="text-sm font-mono font-bold text-[#00D4FF] truncate">
                      {payout.upiId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyUpi(payout.upiId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#342454] bg-[#261844] px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:text-white transition shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                </div>

                {(payout.transactionReference || payout.adminNotes) && (
                  <div className="text-xs text-slate-300 space-y-1 bg-[#261844]/40 rounded-xl p-3">
                    {payout.transactionReference && (
                      <div>
                        <span className="text-slate-400">UTR / Ref: </span>
                        <strong className="font-mono text-[#10B981]">
                          {payout.transactionReference}
                        </strong>
                      </div>
                    )}
                    {payout.adminNotes && (
                      <div>
                        <span className="text-slate-400">Admin Note: </span>
                        <span>{payout.adminNotes}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="text-[11px] font-mono text-slate-500">
                  Requested:{' '}
                  {payout.createdAt
                    ? new Date(payout.createdAt).toLocaleString()
                    : '—'}
                </div>
              </div>

              {(payout.status === 'PENDING' ||
                payout.status === 'APPROVED') && (
                <div className="flex flex-wrap gap-2 pt-3 border-t border-[#342454]/70">
                  {payout.status === 'PENDING' && (
                    <button
                      type="button"
                      disabled={busyId === payout.id}
                      onClick={() => handleQuickApprove(payout)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-3.5 py-2 text-xs font-bold text-[#00D4FF] hover:bg-[#00D4FF]/20 transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === payout.id}
                    onClick={() => openActionModal(payout, 'PAID')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#10B981] to-teal-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:opacity-95 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Mark Paid (UTR)
                  </button>

                  <button
                    type="button"
                    disabled={busyId === payout.id}
                    onClick={() => openActionModal(payout, 'REJECTED')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-3.5 py-2 text-xs font-bold text-[#F43F5E] hover:bg-[#F43F5E]/20 transition"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject &amp; Refund
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Mark Paid / Reject Modal */}
      {activePayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#342454] bg-[#1A1030] p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-lg font-extrabold text-white">
                {modalAction === 'PAID'
                  ? `Mark ₹${activePayout.amountInr} Paid · ${activePayout.hostName}`
                  : `Reject Payout & Refund Coins`}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {modalAction === 'PAID'
                  ? `Transfer ₹${activePayout.amountInr} to ${activePayout.upiId} and save the bank UTR reference below.`
                  : `Rejecting will automatically refund ${activePayout.coinsRequested} earned coins back to ${activePayout.hostName}'s wallet.`}
              </p>
            </div>

            {modalError && (
              <div className="rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 p-3 text-xs text-rose-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleConfirmModal} className="space-y-4">
              {modalAction === 'PAID' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    UPI UTR / Transaction Reference *
                  </label>
                  <input
                    type="text"
                    value={utrRef}
                    onChange={(e) => setUtrRef(e.target.value)}
                    placeholder="e.g. UTR423901283910"
                    className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#10B981] focus:outline-none"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Notes / Reason
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#342454] bg-[#0D081A] px-3.5 py-2.5 text-xs text-white focus:border-[#00D4FF] focus:outline-none"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActivePayout(null)}
                  className="flex-1 rounded-xl border border-[#342454] bg-[#261844] py-2.5 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === activePayout.id}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition disabled:opacity-50 ${
                    modalAction === 'PAID'
                      ? 'bg-[#10B981] text-slate-950'
                      : 'bg-[#F43F5E] text-white'
                  }`}
                >
                  {busyId === activePayout.id
                    ? 'Processing...'
                    : modalAction === 'PAID'
                      ? 'Confirm Paid'
                      : 'Reject & Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
