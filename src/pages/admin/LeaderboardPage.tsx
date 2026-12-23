import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTodayKarachi } from '../../utils/date';
import { buildLeaderboard, type Timeframe } from '../../utils/scoring';
import { Avatar, Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export function LeaderboardPage() {
  const { data, visibleReports, navigate } = useApp();
  const today = getTodayKarachi();
  const [timeframe, setTimeframe] = useState<Timeframe>('week');

  const entries = useMemo(
    () => buildLeaderboard(data.profiles, visibleReports, data.weights, timeframe, today),
    [data.profiles, visibleReports, data.weights, timeframe, today]
  );

  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          Ranked by weighted score from non-draft submitted reports. Adjust weights under Daily Targets.
        </p>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['today', 'week', 'month'] as Timeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                timeframe === tf ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              {tf === 'today' ? 'Today' : tf === 'week' ? 'This Week' : 'This Month'}
            </button>
          ))}
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={<Trophy className="w-5 h-5" />}
          title="No active members to rank"
          description="Invite active team members and collect daily reports to populate the leaderboard."
          actionLabel="Manage Team"
          onAction={() => navigate('team-members')}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[660px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4 text-right">Reports</th>
                  <th className="py-3 px-4 text-right">Approved</th>
                  <th className="py-3 px-4 text-right">Outputs</th>
                  <th className="py-3 px-4 text-right">Hours</th>
                  <th className="py-3 px-4 text-right">Avg Target</th>
                  <th className="py-3 px-4 text-right">Weighted Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {entries.map((entry) => (
                  <tr
                    key={entry.member.id}
                    className={`hover:bg-[#F8FAFC] ${entry.rank === 1 ? 'bg-[#EFF6FF]/40' : ''}`}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-[#172554]">
                      #{entry.rank}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => navigate('member-details', { memberId: entry.member.id })}
                        className="flex items-center gap-3 text-left cursor-pointer"
                      >
                        <Avatar name={entry.member.fullName} photo={entry.member.profilePhoto} size="sm" />
                        <div>
                          <p className="font-semibold text-[#172554] hover:text-[#2563EB]">
                            {entry.member.fullName}
                          </p>
                          <p className="text-xs text-[#64748B]">{entry.member.title}</p>
                        </div>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{entry.reportCount}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#16A34A]">
                      {entry.approvedCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{entry.totalOutputs}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#475569]">
                      {entry.totalHours}h
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {entry.avgTargetCompletion}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-base font-bold tabular-nums text-[#2563EB]">
                      {entry.weightedScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
