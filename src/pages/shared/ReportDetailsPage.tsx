import React from 'react';
import { ArrowLeft, ExternalLink, History, ImageDown, Paperclip, Pencil } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACTIVITY_GROUPS, getEffectiveReportFields } from '../../types';
import { formatDateTimeKarachi, formatDisplayDate } from '../../utils/date';
import { sumTotalOutputs } from '../../utils/scoring';
import { canMemberEditReport, isSafeHttpUrl } from '../../utils/validation';
import { ReportStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export function ReportDetailsPage() {
  const {
    currentUser,
    data,
    selectedReportId,
    getReportById,
    getRevisionsForReport,
    profilesById,
    getSignedUrl,
    navigate,
  } = useApp();

  const report = selectedReportId ? getReportById(selectedReportId) : null;
  const revisions = report ? getRevisionsForReport(report.id) : [];

  if (!report || !currentUser) {
    return (
      <EmptyState
        icon={<History className="w-5 h-5" />}
        title="Report not available"
        description="This report could not be found or you do not have permission to view it."
        actionLabel="Back to Reports"
        onAction={() => navigate(currentUser?.role === 'admin' ? 'admin-reports' : 'previous-reports')}
      />
    );
  }

  const member = profilesById[report.memberId];
  const isAdmin = currentUser.role === 'admin';
  const editable = !isAdmin && canMemberEditReport(report.status, data.settings.allowEditWhileSubmitted);
  const tz = data.settings.timezone;
  const allFields = getEffectiveReportFields(data.settings);
  const visibleFields = allFields.filter((f) => !f.hidden || (report.counts[f.key] ?? 0) > 0);

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(isAdmin ? 'admin-reports' : 'previous-reports')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748B] hover:text-[#172554] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Reports
        </button>

        <div className="flex items-center gap-2">
          {editable ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('daily-report', { reportId: report.id, reportDate: report.reportDate })}
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Report
            </Button>
          ) : null}
          {isAdmin ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('report-review', { reportId: report.id })}
            >
              Open Review
            </Button>
          ) : null}
          <Button size="sm" onClick={() => navigate('report-preview', { reportId: report.id })}>
            <ImageDown className="w-3.5 h-3.5" />
            PNG Report Card
          </Button>
        </div>
      </div>

      {/* Header Card */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          {member ? <Avatar name={member.fullName} photo={member.profilePhoto} size="lg" /> : null}
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-[#172554]">
                {member?.fullName ?? 'Unknown Member'}
              </h2>
              <ReportStatusBadge status={report.status} />
            </div>
            <p className="text-xs text-[#64748B] mt-1 font-mono tabular-nums">
              {report.reportCode} · {formatDisplayDate(report.reportDate)} · Submitted{' '}
              {formatDateTimeKarachi(report.submittedAt, tz)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[11px] text-[#64748B]">Outputs</p>
            <p className="font-display text-xl font-bold text-[#172554] tabular-nums">
              {sumTotalOutputs(report.counts, allFields)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#64748B]">Hours</p>
            <p className="font-display text-xl font-bold text-[#172554] tabular-nums">
              {report.workingHours}h
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#64748B]">Target</p>
            <p className="font-display text-xl font-bold text-[#2563EB] tabular-nums">
              {report.targetCompletion}%
            </p>
          </div>
        </div>
      </Card>

      {report.feedback ? (
        <Card className="p-5 bg-[#FFFBEB] border-amber-200">
          <p className="text-xs font-bold text-[#92400E]">Admin Review Feedback</p>
          <p className="text-sm text-[#78350F] mt-1">{report.feedback}</p>
          {report.reviewedAt ? (
            <p className="text-[11px] text-[#92400E]/80 mt-2">
              Reviewed {formatDateTimeKarachi(report.reviewedAt, tz)}
            </p>
          ) : null}
        </Card>
      ) : null}

      {/* Activity Counts by Group */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACTIVITY_GROUPS.map((grp) => {
          const items = visibleFields.filter((m) => m.group === grp);
          if (items.length === 0) return null;
          return (
            <Card key={grp} className="p-5">
              <h3 className="font-display text-sm font-bold text-[#172554] border-b border-[#E2E8F0] pb-2 mb-3">
                {grp}
              </h3>
              <dl className="flex flex-col gap-2">
                {items.map((m) => (
                  <div key={m.key} className="flex items-center justify-between text-sm">
                    <dt className="text-[#475569]">{m.label}</dt>
                    <dd className="font-mono font-bold text-[#172554] tabular-nums">
                      {report.counts[m.key] ?? 0}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          );
        })}
      </div>

      {/* Text Narrative */}
      <Card className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <h3 className="text-xs font-bold text-[#172554] mb-1">Work Description</h3>
          <p className="text-sm text-[#334155] leading-relaxed">{report.workDescription || '—'}</p>
        </div>
        <div>
          <h3 className="text-xs font-bold text-[#172554] mb-1">Other Tasks</h3>
          <p className="text-sm text-[#334155] leading-relaxed">{report.otherTasks || '—'}</p>
        </div>
        <div>
          <h3 className="text-xs font-bold text-[#172554] mb-1">Challenges</h3>
          <p className="text-sm text-[#334155] leading-relaxed">{report.challenges || '—'}</p>
        </div>
        <div>
          <h3 className="text-xs font-bold text-[#172554] mb-1">Next Day Plan</h3>
          <p className="text-sm text-[#334155] leading-relaxed">{report.nextDayPlan || '—'}</p>
        </div>
        <div>
          <h3 className="text-xs font-bold text-[#172554] mb-1">Notes</h3>
          <p className="text-sm text-[#334155] leading-relaxed">{report.notes || '—'}</p>
        </div>
      </Card>

      {/* Attachments */}
      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-[#172554] mb-3">
          Proof Attachments ({report.attachments.length})
        </h3>
        {report.attachments.length === 0 ? (
          <p className="text-sm text-[#64748B]">No proof files or links attached to this report.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {report.attachments.map((att) => (
              <div
                key={att.id}
                className="rounded-lg border border-[#E2E8F0] p-3 flex items-center justify-between gap-3 bg-[#F8FAFC]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Paperclip className="w-4 h-4 text-[#64748B] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1E293B] truncate">{att.name}</p>
                    <p className="text-[11px] text-[#64748B]">{att.kind}</p>
                  </div>
                </div>
                {att.kind === 'link' && isSafeHttpUrl(att.url) ? (
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                ) : att.filePath ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const signed = await getSignedUrl('proofs', att.filePath!);
                      if (signed) {
                        const a = document.createElement('a');
                        a.href = signed;
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        a.click();
                      }
                    }}
                    className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    View Proof <ExternalLink className="w-3 h-3" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Revision History */}
      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-[#172554] mb-3">
          Revision History ({revisions.length})
        </h3>
        {revisions.length === 0 ? (
          <p className="text-sm text-[#64748B]">No prior edits or status revisions recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {revisions.map((rev) => (
              <div key={rev.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[#1E293B]">{rev.action}</span>
                  <span className="text-[#64748B]"> · by {rev.actorName}</span>
                  <p className="text-[#64748B] mt-0.5">
                    {rev.oldStatus} → {rev.newStatus} · Previous hours: {rev.oldWorkingHours}h
                  </p>
                </div>
                <span className="font-mono text-[#64748B]">{formatDateTimeKarachi(rev.createdAt, tz)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
