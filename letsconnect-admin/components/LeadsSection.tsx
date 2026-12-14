'use client';

import React, { useState } from 'react';
import { Clock, ExternalLink, Globe, Phone } from 'lucide-react';
import { updateAdminLeadStatus } from '@/lib/adminApi';
import { AdminExpertLead, LeadStatus } from '@/lib/types';

interface LeadsSectionProps {
  leads: AdminExpertLead[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

const LEAD_STATUSES: LeadStatus[] = [
  'PENDING_REVIEW',
  'CONTACTED',
  'APPROVED',
  'REJECTED',
];

export function LeadsSection({ leads, onRefresh, onToast }: LeadsSectionProps) {
  const [filter, setFilter] = useState<LeadStatus | 'ALL'>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered =
    filter === 'ALL' ? leads : leads.filter((lead) => lead.status === filter);

  const handleStatusUpdate = async (
    lead: AdminExpertLead,
    nextStatus: LeadStatus,
  ) => {
    setBusyId(lead.id);
    try {
      await updateAdminLeadStatus(lead.id, nextStatus, lead.notes || undefined);
      onToast(`Updated lead ${lead.fullName} → ${nextStatus}.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update lead.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['ALL', ...LEAD_STATUSES] as Array<LeadStatus | 'ALL'>).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold border transition ${
                  filter === st
                    ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                    : 'border-[#342454] bg-[#1A1030] text-slate-300 hover:border-slate-500'
                }`}
              >
                {st === 'ALL' ? 'All Web Leads' : st.replace('_', ' ')}
              </button>
            ),
          )}
        </div>

        <a
          href="/expert"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E11D74]/40 bg-[#E11D74]/10 px-4 py-2 text-xs font-bold text-[#E11D74] hover:bg-[#E11D74]/20 transition"
        >
          Open Public Creator Form
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#342454] bg-[#1A1030] p-10 text-center text-sm text-slate-400">
          No web leads in this status yet. Leads submitted from{' '}
          <code className="text-[#00D4FF]">/expert</code> appear here.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((lead) => (
            <div
              key={lead.id}
              className="rounded-2xl border border-[#342454] bg-[#1A1030] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">
                    {lead.fullName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 font-mono text-slate-200">
                      <Phone className="w-3.5 h-3.5 text-[#10B981]" />
                      +91 {lead.phoneNumber}
                    </span>
                    <span>{lead.gender}</span>
                  </div>
                </div>
                <span className="rounded-full bg-[#261844] border border-[#342454] px-2.5 py-1 text-[10px] font-bold text-[#00D4FF]">
                  {lead.status}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#00D4FF]" />
                  {lead.primaryLanguage}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#E11D74]" />
                  {lead.preferredSlot}
                </span>
              </div>

              {lead.notes && (
                <p className="text-xs text-slate-400 bg-[#0D081A]/60 rounded-xl p-2.5 border border-[#342454]/60">
                  {lead.notes}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#342454]/60">
                {LEAD_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busyId === lead.id || lead.status === st}
                    onClick={() => handleStatusUpdate(lead, st)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition ${
                      lead.status === st
                        ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                        : 'border-[#342454] bg-[#261844] text-slate-300 hover:text-white disabled:opacity-50'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
