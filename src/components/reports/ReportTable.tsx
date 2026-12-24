import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Eye, ImageDown, Pencil, RotateCcw, Search } from 'lucide-react';
import type { DailyReport, Profile, ReportFormField, ReportStatus } from '../../types';
import { formatDisplayDate } from '../../utils/date';
import { sumTotalOutputs } from '../../utils/scoring';
import { canMemberEditReport, canTransitionStatus, STATUS_LABELS } from '../../utils/validation';
import { ReportStatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export function ReportTable({
  reports,
  profilesById,
  viewerRole,
  allowEditWhileSubmitted = true,
  fields,
  onView,
  onEdit,
  onPreviewPng,
  onReview,
  onQuickApprove,
  onQuickRequestChanges,
  onFilteredChange,
  emptyTitle = 'No reports found',
  emptyDescription = 'No daily reports match the current filters.',
  emptyActionLabel,
  onEmptyAction,
  pageSize = 10,
}: {
  reports: DailyReport[];
  profilesById: Record<string, Profile>;
  viewerRole: 'admin' | 'member';
  allowEditWhileSubmitted?: boolean;
  fields?: ReportFormField[];
  onView: (report: DailyReport) => void;
  onEdit?: (report: DailyReport) => void;
  onPreviewPng: (report: DailyReport) => void;
  onReview?: (report: DailyReport) => void;
  onQuickApprove?: (report: DailyReport) => void;
  onQuickRequestChanges?: (report: DailyReport) => void;
  onFilteredChange?: (filtered: DailyReport[]) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  pageSize?: number;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'all'>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const memberOptions = useMemo(() => {
    const ids = Array.from(new Set(reports.map((r) => r.memberId)));
    return ids.map((id) => profilesById[id]).filter(Boolean);
  }, [reports, profilesById]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (memberFilter !== 'all' && r.memberId !== memberFilter) return false;
      if (dateFrom && r.reportDate < dateFrom) return false;
      if (dateTo && r.reportDate > dateTo) return false;
      if (q) {
        const memberName = profilesById[r.memberId]?.fullName.toLowerCase() ?? '';
        const haystack = `${r.reportCode} ${r.reportDate} ${memberName} ${r.workDescription}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [reports, statusFilter, memberFilter, dateFrom, dateTo, search, profilesById]);

  useEffect(() => {
    onFilteredChange?.(filtered);
  }, [filtered, onFilteredChange]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setMemberFilter('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-white p-4 rounded-xl border border-[#E2E8F0]">
        <div className={`relative sm:col-span-2 ${viewerRole === 'admin' ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search report ID, summary, or member..."
            aria-label="Search reports"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E2E8F0] text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as ReportStatus | 'all');
            setPage(1);
          }}
          aria-label="Filter by status"
          className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm text-[#1E293B] bg-white focus:border-[#2563EB] outline-none"
        >
          <option value="all">All Statuses</option>
          {(Object.keys(STATUS_LABELS) as ReportStatus[]).map((st) => (
            <option key={st} value={st}>
              {STATUS_LABELS[st]}
            </option>
          ))}
        </select>

        {viewerRole === 'admin' ? (
          <select
            value={memberFilter}
            onChange={(e) => {
              setMemberFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by member"
            className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm text-[#1E293B] bg-white focus:border-[#2563EB] outline-none"
          >
            <option value="all">All Members</option>
            {memberOptions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName}
              </option>
            ))}
          </select>
        ) : null}

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label="From date"
          className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm text-[#1E293B] bg-white focus:border-[#2563EB] outline-none"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          aria-label="To date"
          className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm text-[#1E293B] bg-white focus:border-[#2563EB] outline-none"
        />
      </div>

      {/* Results Meta */}
      <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
        <span className="tabular-nums">
          Showing {paginated.length} of {filtered.length} report{filtered.length === 1 ? '' : 's'}
        </span>
        {(search || statusFilter !== 'all' || memberFilter !== 'all' || dateFrom || dateTo) ? (
          <button
            type="button"
            onClick={resetFilters}
            className="text-[#2563EB] font-semibold hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      ) : (
        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Report ID</th>
                  {viewerRole === 'admin' ? <th className="py-3 px-4">Member</th> : null}
                  <th className="py-3 px-4 text-right">Outputs</th>
                  <th className="py-3 px-4 text-right">Hours</th>
                  <th className="py-3 px-4 text-right">Target</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {paginated.map((r) => {
                  const member = profilesById[r.memberId];
                  const editable =
                    viewerRole === 'member' &&
                    canMemberEditReport(r.status, allowEditWhileSubmitted);
                  const canApprove =
                    viewerRole === 'admin' && onQuickApprove && canTransitionStatus(r.status, 'approved', 'admin');
                  const canRequest =
                    viewerRole === 'admin' && onQuickRequestChanges && canTransitionStatus(r.status, 'changes_requested', 'admin');
                  return (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-[#1E293B] font-medium">
                        {formatDisplayDate(r.reportDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs text-[#64748B]">
                        {r.reportCode}
                      </td>
                      {viewerRole === 'admin' ? (
                        <td className="py-3 px-4 whitespace-nowrap text-[#1E293B] font-medium">
                          {member?.fullName ?? 'Unknown'}
                        </td>
                      ) : null}
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#172554]">
                        {sumTotalOutputs(r.counts, fields)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569]">
                        {r.workingHours}h
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#2563EB]">
                        {r.targetCompletion}%
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <ReportStatusBadge status={r.status} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          {canApprove ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onQuickApprove(r)}
                              title="Approve report"
                              aria-label={`Approve report ${r.reportCode}`}
                              className="text-[#16A34A] hover:bg-green-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </Button>
                          ) : null}
                          {canRequest ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onQuickRequestChanges(r)}
                              title="Request changes"
                              aria-label={`Request changes for ${r.reportCode}`}
                              className="text-[#D97706] hover:bg-amber-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (viewerRole === 'admin' && onReview ? onReview(r) : onView(r))}
                            aria-label={`Open report ${r.reportCode}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {viewerRole === 'admin' ? 'Review' : 'View'}
                          </Button>
                          {editable && onEdit ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEdit(r)}
                              aria-label={`Edit report ${r.reportCode}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onPreviewPng(r)}
                            aria-label={`PNG card for ${r.reportCode}`}
                          >
                            <ImageDown className="w-3.5 h-3.5" />
                            PNG
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between text-xs text-[#64748B]">
              <span className="tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
