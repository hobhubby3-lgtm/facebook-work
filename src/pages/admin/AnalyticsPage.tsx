import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getEffectiveReportFields } from '../../types';
import { getTodayKarachi } from '../../utils/date';
import {
  aggregateCounts,
  buildDailyTrend,
  buildLeaderboard,
  filterReportsByTimeframe,
  sumTotalOutputs,
  type Timeframe,
} from '../../utils/scoring';
import { Card, StatCard } from '../../components/ui/Card';
import {
  ActivityGroupBarChart,
  MemberComparisonChart,
  OutputsTrendChart,
} from '../../components/charts/AnalyticsCharts';
import { LeaderboardPage } from './LeaderboardPage';

export function AnalyticsPage() {
  const { data, visibleReports } = useApp();
  const tz = data.settings.timezone;
  const fields = useMemo(() => getEffectiveReportFields(data.settings).filter((f) => !f.hidden), [data.settings]);
  const today = getTodayKarachi(new Date(), tz);
  const [viewTab, setViewTab] = useState<'analytics' | 'leaderboard'>('analytics');
  const [timeframe, setTimeframe] = useState<Timeframe>('month');

  const scoped = useMemo(
    () => filterReportsByTimeframe(visibleReports, timeframe, today).filter((r) => r.status !== 'draft'),
    [visibleReports, timeframe, today]
  );

  const agg = useMemo(() => aggregateCounts(scoped, fields), [scoped, fields]);
  const leaderboard = useMemo(
    () => buildLeaderboard(data.profiles, visibleReports, data.weights, timeframe, today, fields),
    [data.profiles, visibleReports, data.weights, timeframe, today, fields]
  );
  const trendData = useMemo(
    () => buildDailyTrend(visibleReports, today, timeframe === 'week' ? 7 : timeframe === 'month' ? 14 : 30, fields),
    [visibleReports, today, timeframe, fields]
  );

  const totalHours = Math.round(scoped.reduce((s, r) => s + r.workingHours, 0) * 10) / 10;
  const avgCompletion =
    scoped.length > 0
      ? Math.round((scoped.reduce((s, r) => s + r.targetCompletion, 0) / scoped.length) * 10) / 10
      : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setViewTab('analytics')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewTab === 'analytics' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => setViewTab('leaderboard')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewTab === 'leaderboard' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Leaderboard
          </button>
        </div>

        {viewTab === 'analytics' ? (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['week', 'month', 'all'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  timeframe === tf ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                {tf === 'week' ? 'This Week' : tf === 'month' ? 'This Month' : 'All Time'}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {viewTab === 'leaderboard' ? (
        <LeaderboardPage />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Submitted Reports" value={scoped.length} />
            <StatCard label="Total Outputs" value={sumTotalOutputs(agg, fields)} tone="primary" />
            <StatCard label="Total Hours Logged" value={`${totalHours}h`} />
            <StatCard label="Avg Target Completion" value={`${avgCompletion}%`} tone={avgCompletion >= 90 ? 'success' : 'default'} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172554] mb-4">Output Trend</h3>
              <OutputsTrendChart data={trendData} height={260} />
            </Card>
            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172554] mb-4">Category Mix Over Time</h3>
              <ActivityGroupBarChart data={trendData} height={260} />
            </Card>
          </div>

          <Card className="p-6">
            <h3 className="font-display text-base font-bold text-[#172554] mb-4">Member Comparison</h3>
            <MemberComparisonChart entries={leaderboard} height={260} />
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-base font-bold text-[#172554] mb-4">Team Totals by Activity</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {fields.map((m) => (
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
        </>
      )}
    </div>
  );
}

