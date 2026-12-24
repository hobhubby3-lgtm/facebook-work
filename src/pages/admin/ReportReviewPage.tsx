import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, ImageDown, Paperclip, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACTIVITY_GROUPS, getEffectiveReportFields } from '../../types';
import { formatDateTimeKarachi, formatDisplayDate } from '../../utils/date';
import { sumTotalOutputs } from '../../utils/scoring';
import { isSafeHttpUrl } from '../../utils/validation';
import { ReportStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export function ReportReviewPage() {
  const {
    data,
    selectedReportId,
    getReportById,
    getRevisionsForReport,
    profilesById,
    reviewReport,
    getSignedUrl,
    navigate,
  } = useApp();

  const report = selectedReportId ? getReportById(selectedReportId) : null;
  const revisions = report ? getRevisionsForReport(report.id) : [];

  const [feedback, setFeedback] = useState(report?.feedback ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!report) {
    return (
      <EmptyState
        icon={<Clock className="w-5 h-5" />}
        title="No report selected"
        description="Select a report from Daily Reports or the pending queue to review it."
        actionLabel="Go to Daily Reports"
        onAction={() => navigate('admin-reports')}
      />
    );
  }

  const member = profilesById[report.memberId];
  const tz = data.settings.timezone;
  const allFields = getEffectiveReportFields(data.settings);
  const visibleFields = allFields.filter((f) => !f.hidden || (report.counts[f.key] ?? 0) > 0);

  const handleAction = async (nextStatus: 'under_review' | 'approved' | 'changes_requested') => {
    setError(null);
    setBusy(true);
    const res = await reviewReport(report.id, nextStatus, feedback);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('admin-reports')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748B] hover:text-[#172554] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Daily Reports
        </button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('report-preview', { reportId: report.id })}
        >
          <ImageDown className="w-3.5 h-3.5" />
          Preview PNG Card
        </Button>
      </div>

      {/* Report Header */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {member ? <Avatar name={member.fullName} photo={member.profilePhoto} size="lg" /> : null}
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-[#172554]">
                {member?.fullName ?? 'Unknown Member'}
              </h2>
              <ReportStatusBadge status={report.status} />
            </div>
            <p className="text-xs font-mono text-[#64748B] mt-1">
              {report.reportCode} · {formatDisplayDate(report.reportDate)} · {report.workingHours}h / {report.breakMinutes}m break
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <p className="text-[11px] text-[#64748B]">Outputs</p>
            <p className="font-display text-xl font-bold text-[#172554] tabular-nums">
              {sumTotalOutputs(report.counts, allFields)}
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

      {/* Review Decision Panel */}
      <Card className="p-6 border-blue-200 bg-[#F8FAFC]">
        <h3 className="font-display text-base font-bold text-[#172554] mb-1">Admin Review Decision</h3>
        <p className="text-xs text-[#64748B] mb-4">
          Feedback is visible to the member. Requesting changes unlocks the report for resubmission.
        </p>

        {error ? (
          <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3" role="alert">
            {error}
          </p>
        ) : null}

        <label htmlFor="admin-feedback" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
          Review Feedback / Notes
        </label>
        <textarea
          id="admin-feedback"
          rows={3}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Add approval praise or specific changes needed before approval..."
          className="w-full p-3 rounded-lg border border-[#E2E8F0] bg-white text-sm focus:border-[#2563EB] outline-none resize-y"
        />

        <div className="flex flex-wrap items-center justify-end gap-2.5 mt-4">
          {report.status === 'submitted' ? (
            <Button variant="outline" onClick={() => void handleAction('under_review')} disabled={busy}>
              <Clock className="w-4 h-4" />
              Start Review
            </Button>
          ) : null}
          <Button variant="danger" onClick={() => void handleAction('changes_requested')} disabled={busy}>
            <RotateCcw className="w-4 h-4" />
            Request Changes
          </Button>
          <Button variant="success" onClick={() => void handleAction('approved')} disabled={busy}>
            <CheckCircle2 className="w-4 h-4" />
            Approve Report
          </Button>
        </div>
      </Card>

      {/* Submitted Counts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACTIVITY_GROUPS.map((grp) => {
          const items = visibleFields.filter((m) => m.group === grp);
          if (items.length === 0) return null;
          return (
            <Card key={grp} className="p-4">
              <h4 className="font-display text-sm font-bold text-[#172554] border-b border-[#E2E8F0] pb-2 mb-2.5">
                {grp}
              </h4>
              <dl className="flex flex-col gap-1.5 text-sm">
                {items.map((m) => (
                  <div key={m.key} className="flex items-center justify-between">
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

      {/* Narrative & Proof */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 flex flex-col gap-4">
          <div>
            <h4 className="text-xs font-bold text-[#172554] mb-1">Work Description</h4>
            <p className="text-sm text-[#334155]">{report.workDescription || '—'}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#172554] mb-1">Other Tasks</h4>
            <p className="text-sm text-[#334155]">{report.otherTasks || '—'}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#172554] mb-1">Challenges</h4>
            <p className="text-sm text-[#334155]">{report.challenges || '—'}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#172554] mb-1">Next Day Plan</h4>
            <p className="text-sm text-[#334155]">{report.nextDayPlan || '—'}</p>
          </div>
        </Card>

        <Card className="p-6 flex flex-col gap-4">
          <h4 className="font-display text-base font-bold text-[#172554]">
            Proof Attachments ({report.attachments.length})
          </h4>
          {report.attachments.length === 0 ? (
            <p className="text-sm text-[#64748B]">No proof attached to this report.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {report.attachments.map((att) => (
                <div
                  key={att.id}
                  className="rounded-lg border border-[#E2E8F0] p-3 flex items-center justify-between gap-2 bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Paperclip className="w-4 h-4 text-[#64748B] shrink-0" />
                    <span className="text-xs font-semibold text-[#1E293B] truncate">{att.name}</span>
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

          <div className="pt-4 border-t border-[#E2E8F0]">
            <h4 className="font-display text-sm font-bold text-[#172554] mb-2">
              Revision History ({revisions.length})
            </h4>
            {revisions.length === 0 ? (
              <p className="text-xs text-[#64748B]">No prior revisions.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {revisions.map((rev) => (
                  <div key={rev.id} className="py-2 text-xs">
                    <p className="font-semibold text-[#1E293B]">
                      {rev.action} · {rev.actorName}
                    </p>
                    <p className="text-[#64748B] font-mono mt-0.5">
                      {rev.oldStatus} → {rev.newStatus} · {formatDateTimeKarachi(rev.createdAt, tz)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
