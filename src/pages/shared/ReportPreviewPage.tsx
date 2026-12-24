import React from 'react';
import { ArrowLeft, ImageDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ReportCardPngExporter } from '../../components/reports/ReportCardPng';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

export function ReportPreviewPage() {
  const { currentUser, data, selectedReportId, getReportById, profilesById, saveReportPng, getSignedUrl, navigate, toast } = useApp();

  const report = selectedReportId ? getReportById(selectedReportId) : null;
  const member = report ? profilesById[report.memberId] : null;

  if (!report || !member || !currentUser) {
    return (
      <EmptyState
        icon={<ImageDown className="w-5 h-5" />}
        title="No report selected"
        description="Select a daily report from your history to preview and export its 1600px PNG card."
        actionLabel="Go to Reports"
        onAction={() => navigate(currentUser?.role === 'admin' ? 'admin-reports' : 'previous-reports')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(currentUser.role === 'admin' ? 'admin-reports' : 'previous-reports')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748B] hover:text-[#172554] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Reports
        </button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('report-details', { reportId: report.id })}
        >
          View Full Details & History
        </Button>
      </div>

      <ReportCardPngExporter
        report={report}
        member={member}
        settings={data.settings}
        autoGenerate={true}
        getSignedPngUrl={(pngPath) => getSignedUrl('reports', pngPath)}
        onPngSaved={async (url) => {
          const res = await saveReportPng(report.id, url);
          if (!res.ok) {
            toast('Could not save PNG to private storage.', 'error', res.error);
          }
        }}
      />
    </div>
  );
}
