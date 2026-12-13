'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import { getExpertLeads, updateLeadStatus, type ExpertLeadItem } from '@/lib/adminApi';

const STATUS_FILTERS = ['', 'PENDING_REVIEW', 'CONTACTED', 'APPROVED', 'REJECTED'];

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<ExpertLeadItem[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getExpertLeads(filter || undefined);
      setLeads(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStatusChange = async (leadId: string, status: string) => {
    try {
      await updateLeadStatus(leadId, status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update lead');
    }
  };

  return (
    <AdminShell>
      <div className="max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Host Enrollment Leads (/expert)</h1>
            <p className="text-sm text-slate-400">
              Review applicants from the public host recruitment portal
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map(s => (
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
          <div className="text-sm text-slate-400">Loading host leads…</div>
        ) : leads.length === 0 ? (
          <div className="p-8 rounded-2xl border border-slate-800 bg-slate-900/40 text-center text-sm text-slate-400">
            No host leads found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="p-4">Applicant</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Language / Shift</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {leads.map(lead => (
                  <tr key={lead.id} className="hover:bg-slate-900/60">
                    <td className="p-4">
                      <div className="font-semibold text-white">{lead.fullName}</div>
                      <div className="text-xs text-slate-400">{lead.gender}</div>
                    </td>
                    <td className="p-4 text-slate-300">{lead.phoneNumber}</td>
                    <td className="p-4">
                      <div className="text-slate-200">{lead.primaryLanguage}</div>
                      <div className="text-xs text-slate-400">{lead.preferredSlot}</div>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-violet-300">
                        {lead.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleStatusChange(lead.id, 'CONTACTED')}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                        >
                          Contacted
                        </button>
                        <button
                          onClick={() => handleStatusChange(lead.id, 'APPROVED')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-xs text-emerald-300 border border-emerald-700/40"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleStatusChange(lead.id, 'REJECTED')}
                          className="px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-xs text-red-300 border border-red-700/40"
                        >
                          Reject
                        </button>
                      </div>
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
