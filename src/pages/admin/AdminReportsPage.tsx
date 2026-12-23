import React from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { downloadReportsCsv } from '../../utils/csv';
import { getTodayKarachi } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { ReportTable } from '../../components/reports/ReportTable';

export function AdminReportsPage() {
  const { visibleReports, profilesById, data, navigate, toast } = useApp();

  const handleExport = () => {
    downloadReportsCsv(visibleReports, profilesById, data.weights, `team-reports-${getTodayKarachi()}.csv`);
    toast('Team reports CSV exported.', 'success');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          Review submissions, filter by member or status, export CSV, or open 1600px PNG cards.
        </p>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </Button>
      </div>

      <ReportTable
        reports={visibleReports}
        profilesById={profilesById}
        viewerRole="admin"
        onView={(r) => navigate('report-details', { reportId: r.id })}
        onReview={(r) => navigate('report-review', { reportId: r.id })}
        onPreviewPng={(r) => navigate('report-preview', { reportId: r.id })}
        emptyTitle="No reports submitted yet"
        emptyDescription="When team members save or submit daily reports, they will appear here for review."
      />
    </div>
  );
}
