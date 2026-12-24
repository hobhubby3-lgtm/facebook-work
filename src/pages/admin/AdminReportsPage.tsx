import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getEffectiveReportFields, type DailyReport } from '../../types';
import { downloadReportsCsv } from '../../utils/csv';
import { getTodayKarachi } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ReportTable } from '../../components/reports/ReportTable';

export function AdminReportsPage() {
  const { visibleReports, profilesById, data, reviewReport, navigate, toast } = useApp();
  const fields = useMemo(() => getEffectiveReportFields(data.settings), [data.settings]);
  const [filteredReports, setFilteredReports] = useState<DailyReport[]>(visibleReports);
  const [requestTarget, setRequestTarget] = useState<DailyReport | null>(null);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = () => {
    const list = filteredReports.length > 0 || visibleReports.length === 0 ? filteredReports : visibleReports;
    downloadReportsCsv(
      list,
      profilesById,
      data.weights,
      `team-reports-${getTodayKarachi(new Date(), data.settings.timezone)}.csv`,
      fields
    );
    toast(`Exported ${list.length} report${list.length === 1 ? '' : 's'} to CSV.`, 'success');
  };

  const handleQuickApprove = async (report: DailyReport) => {
    const res = await reviewReport(report.id, 'approved', 'Approved by admin.');
    if (!res.ok) toast(res.error, 'error');
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    setError(null);
    setBusy(true);
    const res = await reviewReport(requestTarget.id, 'changes_requested', feedback);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setRequestTarget(null);
    setFeedback('');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          View all submissions, filter by member, status, or date range, approve, request changes, download PNGs, or export filtered CSV.
        </p>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="w-3.5 h-3.5" />
          Export CSV ({filteredReports.length})
        </Button>
      </div>

      <ReportTable
        reports={visibleReports}
        profilesById={profilesById}
        viewerRole="admin"
        fields={fields.filter((f) => !f.hidden)}
        onFilteredChange={setFilteredReports}
        onView={(r) => navigate('report-details', { reportId: r.id })}
        onReview={(r) => navigate('report-review', { reportId: r.id })}
        onPreviewPng={(r) => navigate('report-preview', { reportId: r.id })}
        onQuickApprove={(r) => void handleQuickApprove(r)}
        onQuickRequestChanges={(r) => {
          setRequestTarget(r);
          setFeedback(r.feedback ?? '');
          setError(null);
        }}
        emptyTitle="No reports submitted yet"
        emptyDescription="When team members save or submit daily reports, they will appear here for review."
      />

      <Modal
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title="Request Changes"
        subtitle={requestTarget ? `${requestTarget.reportCode} · Feedback will notify the member.` : undefined}
      >
        <form onSubmit={handleRequestSubmit} className="flex flex-col gap-4">
          {error ? (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              {error}
            </p>
          ) : null}
          <textarea
            rows={4}
            required
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Explain what changes or proofs are needed..."
            className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none resize-y"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRequestTarget(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" disabled={busy}>
              {busy ? 'Sending...' : 'Request Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

