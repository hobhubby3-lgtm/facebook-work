import React from 'react';
import { Download, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { downloadReportsCsv } from '../../utils/csv';
import { getTodayKarachi } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { ReportTable } from '../../components/reports/ReportTable';

export function PreviousReportsPage() {
  const { visibleReports, profilesById, data, navigate, toast } = useApp();

  const handleExportCsv = () => {
    if (visibleReports.length === 0) {
      toast('No reports to export.', 'info');
      return;
    }
    downloadReportsCsv(visibleReports, profilesById, data.weights, `my-reports-${getTodayKarachi()}.csv`);
    toast('CSV exported.', 'success');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          Only your own reports are visible here. Click PNG to download any 1600px report card.
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => navigate('daily-report', { reportDate: getTodayKarachi() })}>
            <Plus className="w-3.5 h-3.5" />
            New Report
          </Button>
        </div>
      </div>

      <ReportTable
        reports={visibleReports}
        profilesById={profilesById}
        viewerRole="member"
        allowEditWhileSubmitted={data.settings.allowEditWhileSubmitted}
        onView={(r) => navigate('report-details', { reportId: r.id })}
        onEdit={(r) => navigate('daily-report', { reportId: r.id, reportDate: r.reportDate })}
        onPreviewPng={(r) => navigate('report-preview', { reportId: r.id })}
        emptyTitle="No reports yet"
        emptyDescription="Submit your first daily work report to build your history and downloadable report cards."
        emptyActionLabel="Start Daily Report"
        onEmptyAction={() => navigate('daily-report', { reportDate: getTodayKarachi() })}
      />
    </div>
  );
}
