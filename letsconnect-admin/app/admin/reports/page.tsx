'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import {
  getAdminReports,
  updateAdminReport,
  type AdminReportItem,
} from '@/lib/adminApi';

const REPORT_TABS: Array<'OPEN' | 'REVIEWED' | 'ACTIONED'> = [
  'OPEN',
  'REVIEWED',
  'ACTIONED',
];

export default function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [tab, setTab] = useState<'OPEN' | 'REVIEWED' | 'ACTIONED'>('OPEN');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminReports(tab);
      setReports(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = async (reportId: string, status: 'REVIEWED' | 'ACTIONED') => {
    try {
      await updateAdminReport(reportId, status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update report');
    }
  };

  return (
    <AdminShell>
      <div className="max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Safety & Abuse Reports</h1>
            <p className="text-sm text-slate-400">
              UGC moderation queue for reported calls and profiles
            </p>
          </div>

          <div className="flex gap-2">
            {REPORT_TABS.map(s => (
              <button
                key={s}
                onClick={() => setTab(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  tab === s
                    ? 'bg-violet-600 border-violet-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {s}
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
          <div className="text-sm text-slate-400">Loading reports…</div>
        ) : reports.length === 0 ? (
          <div className="p-8 rounded-2xl border border-slate-800 bg-slate-900/40 text-center text-sm text-slate-400">
            No {tab.toLowerCase()} reports.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map(report => (
              <div
                key={report.reportId}
                className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="font-bold text-white">{report.reason}</div>
                  <div className="text-xs text-slate-300">
                    {report.details || 'No extra details provided.'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Reported User: {report.reportedUserId}
                  </div>
                </div>

                {report.status === 'OPEN' && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handleAction(report.reportId, 'REVIEWED')}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                    >
                      Mark Reviewed
                    </button>
                    <button
                      onClick={() => handleAction(report.reportId, 'ACTIONED')}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
                    >
                      Mark Actioned
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
