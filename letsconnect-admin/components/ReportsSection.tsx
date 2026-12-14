'use client';

import React, { useState } from 'react';
import { Ban, CheckCircle2, Eye, ShieldAlert } from 'lucide-react';
import {
  fetchAdminReports,
  updateAdminReport,
  updateUserStatus,
} from '@/lib/adminApi';
import { AdminReport, ReportStatus } from '@/lib/types';

interface ReportsSectionProps {
  reports: AdminReport[];
  reportStatus: ReportStatus;
  onStatusFilterChange: (status: ReportStatus, items: AdminReport[]) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ReportsSection({
  reports,
  reportStatus,
  onStatusFilterChange,
  onRefresh,
  onToast,
}: ReportsSectionProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);

  const handleFilterChange = async (status: ReportStatus) => {
    setSwitching(true);
    try {
      const items = await fetchAdminReports(status);
      onStatusFilterChange(status, items);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to fetch safety reports.',
      );
    } finally {
      setSwitching(false);
    }
  };

  const handleMarkReport = async (
    report: AdminReport,
    status: 'REVIEWED' | 'ACTIONED',
  ) => {
    setBusyId(report.reportId);
    try {
      await updateAdminReport(report.reportId, status);
      onToast(`Report marked as ${status}.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update report.');
    } finally {
      setBusyId(null);
    }
  };

  const handleActionAndBan = async (report: AdminReport) => {
    if (
      !window.confirm(
        `Ban ${report.reportedNickname} and mark this report as ACTIONED?`,
      )
    ) {
      return;
    }
    setBusyId(report.reportId);
    try {
      await updateUserStatus(report.reportedUserId, 'BANNED');
      await updateAdminReport(report.reportId, 'ACTIONED');
      onToast(`Banned ${report.reportedNickname} and closed safety report.`);
      await onRefresh();
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to ban reported user.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['OPEN', 'REVIEWED', 'ACTIONED'] as ReportStatus[]).map((status) => (
          <button
            key={status}
            type="button"
            disabled={switching}
            onClick={() => handleFilterChange(status)}
            className={`rounded-full px-4 py-2 text-xs font-bold border transition ${
              reportStatus === status
                ? 'border-[#F43F5E] bg-[#F43F5E]/15 text-[#F43F5E]'
                : 'border-[#342454] bg-[#1A1030] text-slate-300 hover:border-slate-500'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {reports.length === 0 ? (
        <div className="rounded-2xl border border-[#342454] bg-[#1A1030] p-10 text-center">
          <ShieldAlert className="w-8 h-8 text-[#10B981] mx-auto mb-2" />
          <p className="text-sm font-bold text-white">
            No {reportStatus.toLowerCase()} safety reports
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Reports submitted via the in-call Report &amp; Block button appear here
            for moderation review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {reports.map((report) => (
            <div
              key={report.reportId}
              className="rounded-2xl border border-[#342454] bg-[#1A1030] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F43F5E]/15 border border-[#F43F5E]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#F43F5E]">
                    {report.reason}
                  </span>
                  <h3 className="text-sm font-bold text-white mt-2">
                    Reported:{' '}
                    <span className="text-[#00D4FF]">
                      {report.reportedNickname}
                    </span>{' '}
                    <span className="text-[11px] font-mono text-slate-400">
                      ({report.reportedUserStatus})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Filed by: <strong className="text-slate-200">{report.reporterNickname}</strong>
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {report.createdAt
                    ? new Date(report.createdAt).toLocaleString()
                    : ''}
                </span>
              </div>

              {report.details && (
                <div className="rounded-xl border border-[#342454]/70 bg-[#0D081A]/70 p-3 text-xs text-slate-300">
                  {report.details}
                </div>
              )}

              {report.status === 'OPEN' && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#342454]/60">
                  <button
                    type="button"
                    disabled={busyId === report.reportId}
                    onClick={() => handleMarkReport(report, 'REVIEWED')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-3.5 py-2 text-xs font-bold text-[#00D4FF] hover:bg-[#00D4FF]/20 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Mark Reviewed
                  </button>
                  <button
                    type="button"
                    disabled={busyId === report.reportId}
                    onClick={() => handleMarkReport(report, 'ACTIONED')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-3.5 py-2 text-xs font-bold text-[#10B981] hover:bg-[#10B981]/20 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === report.reportId}
                    onClick={() => handleActionAndBan(report)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#F43F5E]/50 bg-[#F43F5E]/15 px-3.5 py-2 text-xs font-bold text-[#F43F5E] hover:bg-[#F43F5E]/25 transition ml-auto"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Action &amp; Ban User
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
