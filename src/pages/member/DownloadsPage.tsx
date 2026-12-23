import React from 'react';
import { Download, ImageDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDisplayDate } from '../../utils/date';
import { sumTotalOutputs } from '../../utils/scoring';
import { ReportStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export function DownloadsPage() {
  const { visibleReports, navigate } = useApp();
  const submitted = visibleReports.filter((r) => r.status !== 'draft');

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-[#64748B]">
        Open any submitted report card to download or regenerate its 1600px PNG export.
      </p>

      {submitted.length === 0 ? (
        <EmptyState
          icon={<ImageDown className="w-5 h-5" />}
          title="No downloadable report cards yet"
          description="Submit a daily report to generate your first downloadable 1600px PNG report card."
          actionLabel="Start Daily Report"
          onAction={() => navigate('daily-report')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {submitted.map((r) => (
            <Card key={r.id} className="p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#64748B]">{r.reportCode}</p>
                  <p className="font-display text-base font-bold text-[#172554] mt-0.5">
                    {formatDisplayDate(r.reportDate)}
                  </p>
                </div>
                <ReportStatusBadge status={r.status} />
              </div>

              <div className="flex items-center gap-4 text-xs text-[#64748B] border-t border-[#E2E8F0] pt-3">
                <span className="tabular-nums">
                  <strong className="text-[#172554]">{sumTotalOutputs(r.counts)}</strong> outputs
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  <strong className="text-[#2563EB]">{r.targetCompletion}%</strong> target
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{r.workingHours}h</span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate('report-preview', { reportId: r.id })}
                >
                  <Download className="w-3.5 h-3.5" />
                  {r.pngPath ? 'Open & Download' : 'Generate PNG'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('report-details', { reportId: r.id })}
                >
                  Details
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
