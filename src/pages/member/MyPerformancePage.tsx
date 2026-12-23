import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ACTIVITY_METADATA } from '../../types';
import { getTodayKarachi } from '../../utils/date';
import {
  aggregateCounts,
  buildDailyTrend,
  calculateWeightedScore,
  filterReportsByTimeframe,
  sumTotalOutputs,
  type Timeframe,
} from '../../utils/scoring';
import { Card, StatCard } from '../../components/ui/Card';
import { ActivityGroupBarChart, OutputsTrendChart } from '../../components/charts/AnalyticsCharts';

export function MyPerformancePage() {
  const { visibleReports, data } = useApp();
  const today = getTodayKarachi();
  const [timeframe, setTimeframe] = useState<Timeframe>('month');

  const scoped = useMemo(
    () => filterReportsByTimeframe(visibleReports, timeframe, today).filter((r) => r.status !== 'draft'),
    [visibleReports, timeframe, today]
  );

  const agg = useMemo(() => aggregateCounts(scoped), [scoped]);
  const totalOutputs = sumTotalOutputs(agg);
  const score = calculateWeightedScore(agg, data.weights);
  const totalHours = Math.round(scoped.reduce((s, r) => s + r.workingHours, 0) * 10) / 10;
  const avgTarget =
    scoped.length > 0
      ? Math.round((scoped.reduce((s, r) => s + r.targetCompletion, 0) / scoped.length) * 10) / 10
      : 0;

  const trendDays = timeframe === 'week' ? 7 : timeframe === 'month' ? 14 : 30;
  const trendData = useMemo(() => buildDailyTrend(visibleReports, today, trendDays), [visibleReports, today, trendDays]);

  return (
    <div className="flex flex-col gap-6">
      {/* Timeframe Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          Calculated strictly from your saved, non-draft daily reports.
        </p>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['week', 'month', 'all'] as Timeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                timeframe === tf ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B] hover:text-[#172554]'
              }`}
            >
              {tf === 'week' ? 'This Week' : tf === 'month' ? 'This Month' : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Reports Submitted" value={scoped.length} sublabel={`${scoped.filter((r) => r.status === 'approved').length} approved`} />
        <StatCard label="Total Outputs" value={totalOutputs} sublabel={`${totalHours} hours logged`} />
        <StatCard label="Weighted Score" value={score} sublabel="Based on admin weights" tone="primary" />
        <StatCard label="Avg Target Completion" value={`${avgTarget}%`} tone={avgTarget >= 90 ? 'success' : 'default'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-display text-base font-bold text-[#172554] mb-4">Output Trend</h3>
          <OutputsTrendChart data={trendData} height={250} />
        </Card>
        <Card className="p-6">
          <h3 className="font-display text-base font-bold text-[#172554] mb-4">Breakdown by Category</h3>
          <ActivityGroupBarChart data={trendData} height={250} />
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-[#172554] mb-4">All 12 Activity Totals</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {ACTIVITY_METADATA.map((m) => (
            <div key={m.key} className="rounded-lg border border-[#E2E8F0] p-3.5 bg-[#F8FAFC]">
              <p className="text-[11px] font-medium text-[#64748B]">{m.group}</p>
              <p className="font-display text-xl font-bold text-[#172554] tabular-nums mt-0.5">
                {agg[m.key] ?? 0}
              </p>
              <p className="text-xs text-[#475569]">{m.label}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
