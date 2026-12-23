import React, { useMemo } from 'react';
import { ArrowRight, FilePlus2, ImageDown, MessageSquareWarning } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDisplayDate, getTodayKarachi } from '../../utils/date';
import {
  buildDailyTrend,
  calculateWeightedScore,
  filterReportsByTimeframe,
  getEffectiveTargetsForMember,
  sumTotalOutputs,
  aggregateCounts,
} from '../../utils/scoring';
import { ACTIVITY_METADATA } from '../../types';
import { ReportStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, StatCard } from '../../components/ui/Card';
import { OutputsTrendChart } from '../../components/charts/AnalyticsCharts';

export function MemberDashboard() {
  const { currentUser, data, visibleReports, navigate } = useApp();
  const today = getTodayKarachi();

  const todayReport = useMemo(
    () => visibleReports.find((r) => r.reportDate === today) ?? null,
    [visibleReports, today]
  );

  const monthReports = useMemo(
    () => filterReportsByTimeframe(visibleReports, 'month', today).filter((r) => r.status !== 'draft'),
    [visibleReports, today]
  );

  const weekReports = useMemo(
    () => filterReportsByTimeframe(visibleReports, 'week', today).filter((r) => r.status !== 'draft'),
    [visibleReports, today]
  );

  const monthAvgTarget =
    monthReports.length > 0
      ? Math.round((monthReports.reduce((s, r) => s + r.targetCompletion, 0) / monthReports.length) * 10) / 10
      : 0;

  const weekScore = calculateWeightedScore(aggregateCounts(weekReports), data.weights);
  const weekOutputs = sumTotalOutputs(aggregateCounts(weekReports));

  const trendData = useMemo(() => buildDailyTrend(visibleReports, today, 7), [visibleReports, today]);

  const feedbackItems = useMemo(
    () =>
      visibleReports
        .filter((r) => r.feedback && r.feedback.trim().length > 0)
        .slice(0, 4),
    [visibleReports]
  );

  const todayTargets = useMemo(() => {
    if (!currentUser) return null;
    return getEffectiveTargetsForMember(currentUser.id, today, data.targets);
  }, [currentUser, today, data.targets]);

  if (!currentUser) return null;

  return (
    <div className="flex flex-col gap-6">
      {/* Today's Action Banner */}
      <Card className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#64748B]">
            {formatDisplayDate(today)} · Asia/Karachi
          </p>
          <h2 className="font-display text-2xl font-bold text-[#172554] mt-1">
            Hello, {currentUser.fullName.split(' ')[0]}
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            {todayReport
              ? `Today's report (${todayReport.reportCode}) is saved with ${sumTotalOutputs(todayReport.counts)} total outputs.`
              : "You haven't started today's daily work report yet. Submit before the end of your shift."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {todayReport ? <ReportStatusBadge status={todayReport.status} /> : null}
          {todayReport ? (
            <Button
              variant="outline"
              onClick={() => navigate('report-preview', { reportId: todayReport.id })}
            >
              <ImageDown className="w-4 h-4" />
              PNG Card
            </Button>
          ) : null}
          <Button
            onClick={() =>
              navigate('daily-report', {
                reportId: todayReport?.id,
                reportDate: today,
              })
            }
          >
            <FilePlus2 className="w-4 h-4" />
            {todayReport ? 'Open Today Report' : 'Start Daily Report'}
          </Button>
        </div>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Today Status"
          value={todayReport ? `${todayReport.targetCompletion}%` : 'Pending'}
          sublabel={todayReport ? `${todayReport.workingHours} hrs logged` : 'Not started'}
          tone={todayReport ? 'primary' : 'warning'}
        />
        <StatCard
          label="This Week Outputs"
          value={weekOutputs}
          sublabel={`${weekReports.length} report${weekReports.length === 1 ? '' : 's'} submitted`}
        />
        <StatCard
          label="Weekly Score"
          value={weekScore}
          sublabel="Weighted activity points"
          tone="primary"
        />
        <StatCard
          label="Month Target Avg"
          value={`${monthAvgTarget}%`}
          sublabel={`${monthReports.filter((r) => r.status === 'approved').length} approved this month`}
          tone={monthAvgTarget >= 90 ? 'success' : 'default'}
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#172554]">7-Day Output Trend</h3>
              <p className="text-xs text-[#64748B]">Daily combined outputs from submitted reports</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('my-performance')}>
              Full Analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <OutputsTrendChart data={trendData} height={240} />
        </Card>

        <Card className="p-6 flex flex-col gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#172554]">Recent Admin Feedback</h3>
            <p className="text-xs text-[#64748B]">Review notes on your submitted work</p>
          </div>

          {feedbackItems.length === 0 ? (
            <p className="text-sm text-[#64748B] py-6 text-center">
              No review feedback yet. Feedback will appear here after an admin reviews your report.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[#E2E8F0]">
              {feedbackItems.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => navigate('report-details', { reportId: rep.id })}
                  className="py-3 first:pt-0 last:pb-0 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-semibold text-[#172554]">
                      {formatDisplayDate(rep.reportDate)}
                    </span>
                    <ReportStatusBadge status={rep.status} />
                  </div>
                  <p className="text-xs text-[#475569] line-clamp-2 flex items-start gap-1.5">
                    <MessageSquareWarning className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                    <span>{rep.feedback}</span>
                  </p>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Today's Target Snapshot */}
      {todayTargets ? (
        <Card className="p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#172554]">Today's Target Progress</h3>
              <p className="text-xs text-[#64748B]">Assigned daily targets compared against saved counts</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('daily-report', { reportDate: today })}>
              Update Counts
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {ACTIVITY_METADATA.slice(0, 6).map((meta) => {
              const target = todayTargets[meta.key] || 0;
              const done = todayReport?.counts[meta.key] || 0;
              const pct = target > 0 ? Math.min(100, Math.round((done / target) * 100)) : 0;
              return (
                <div key={meta.key} className="rounded-lg border border-[#E2E8F0] p-3">
                  <p className="text-[11px] font-medium text-[#64748B] truncate">{meta.shortLabel}</p>
                  <p className="font-mono text-sm font-bold text-[#172554] tabular-nums mt-1">
                    {done} / {target}
                  </p>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 mt-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB]"
                      style={{ width: `${pct}%`, backgroundColor: pct >= 100 ? '#16A34A' : '#2563EB' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
