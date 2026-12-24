import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, Paperclip, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getEffectiveReportFields, type DailyReport } from '../../types';
import { formatDateTimeKarachi, formatDisplayDate, getTodayKarachi } from '../../utils/date';
import {
  aggregateCounts,
  buildDailyTrend,
  buildLeaderboard,
  filterReportsByTimeframe,
  sumTotalOutputs,
  type Timeframe,
} from '../../utils/scoring';
import { isSafeHttpUrl } from '../../utils/validation';
import { ReportStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, Card, StatCard } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import {
  MemberComparisonChart,
  OutputsTrendChart,
} from '../../components/charts/AnalyticsCharts';

export function AdminDashboard() {
  const { data, visibleReports, profilesById, reviewReport, getSignedUrl, navigate, toast } = useApp();
  const tz = data.settings.timezone;
  const fields = useMemo(() => getEffectiveReportFields(data.settings).filter((f) => !f.hidden), [data.settings]);
  const today = getTodayKarachi(new Date(), tz);
  const [timeframe, setTimeframe] = useState<Timeframe>('week');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [requestTarget, setRequestTarget] = useState<DailyReport | null>(null);
  const [changeFeedback, setChangeFeedback] = useState('');
  const [changeError, setChangeError] = useState<string | null>(null);

  const scopedReports = useMemo(
    () => filterReportsByTimeframe(visibleReports, timeframe, today).filter((r) => r.status !== 'draft'),
    [visibleReports, timeframe, today]
  );

  const todayReports = useMemo(
    () => visibleReports.filter((r) => r.reportDate === today && r.status !== 'draft'),
    [visibleReports, today]
  );

  const pendingReports = useMemo(
    () => visibleReports.filter((r) => r.status === 'submitted' || r.status === 'under_review'),
    [visibleReports]
  );

  const activeMembers = data.profiles.filter((p) => p.role === 'member' && p.status === 'active');
  const todayOutputs = sumTotalOutputs(aggregateCounts(todayReports, fields), fields);
  const todayHours = Math.round(todayReports.reduce((s, r) => s + r.workingHours, 0) * 10) / 10;
  const totalOutputs = sumTotalOutputs(aggregateCounts(scopedReports, fields), fields);
  const totalHours = Math.round(scopedReports.reduce((s, r) => s + r.workingHours, 0) * 10) / 10;

  const leaderboard = useMemo(
    () => buildLeaderboard(data.profiles, visibleReports, data.weights, timeframe, today, fields),
    [data.profiles, visibleReports, data.weights, timeframe, today, fields]
  );

  const trendData = useMemo(
    () => buildDailyTrend(visibleReports, today, timeframe === 'month' ? 14 : 7, fields),
    [visibleReports, today, timeframe, fields]
  );

  const latestProofs = useMemo(() => {
    const items: { id: string; name: string; url: string; filePath: string | null; kind: string; memberName: string; reportCode: string; reportId: string }[] = [];
    for (const r of visibleReports) {
      for (const att of r.attachments) {
        items.push({
          id: att.id,
          name: att.name,
          url: att.url,
          filePath: att.filePath,
          kind: att.kind,
          memberName: profilesById[r.memberId]?.fullName ?? 'Unknown',
          reportCode: r.reportCode,
          reportId: r.id,
        });
        if (items.length >= 6) return items;
      }
    }
    return items;
  }, [visibleReports, profilesById]);

  const handleQuickApprove = async (report: DailyReport) => {
    setBusyId(report.id);
    const res = await reviewReport(report.id, 'approved', 'Approved from admin overview.');
    setBusyId(null);
    if (!res.ok) toast(res.error, 'error');
  };

  const handleConfirmChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    setChangeError(null);
    setBusyId(requestTarget.id);
    const res = await reviewReport(requestTarget.id, 'changes_requested', changeFeedback);
    setBusyId(null);
    if (!res.ok) {
      setChangeError(res.error);
      return;
    }
    setRequestTarget(null);
    setChangeFeedback('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#64748B]">
            {formatDisplayDate(today)} · {tz} · Live from saved team reports
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['today', 'week', 'month'] as Timeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                timeframe === tf ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B] hover:text-[#172554]'
              }`}
            >
              {tf === 'today' ? 'Today' : tf === 'week' ? 'This Week' : 'This Month'}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip: Today's Totals & Pending Queue */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Reports Today"
          value={`${todayReports.length} / ${activeMembers.length}`}
          sublabel="Active members submitted"
          tone="primary"
        />
        <StatCard
          label="Today's Outputs"
          value={todayOutputs}
          sublabel={`${todayHours} hours logged today`}
        />
        <StatCard
          label="Pending Reviews"
          value={pendingReports.length}
          sublabel="Submitted or under review"
          tone={pendingReports.length > 0 ? 'warning' : 'success'}
        />
        <StatCard
          label={timeframe === 'today' ? 'Approved Today' : timeframe === 'week' ? 'Outputs This Week' : 'Outputs This Month'}
          value={timeframe === 'today' ? todayReports.filter((r) => r.status === 'approved').length : totalOutputs}
          sublabel={timeframe === 'today' ? `Out of ${todayReports.length} submitted` : `${totalHours} hours in period`}
          tone="success"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#172554]">Team Output Trend</h2>
              <p className="text-xs text-[#64748B]">Daily combined outputs across active members</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('performance-analytics')}>
              Analytics <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <OutputsTrendChart data={trendData} height={240} />
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#172554]">Member Comparison</h2>
              <p className="text-xs text-[#64748B]">Weighted score vs total outputs</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('leaderboard')}>
              Leaderboard <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <MemberComparisonChart entries={leaderboard} height={240} />
        </Card>
      </div>

      {/* Operational Queues Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Reviews */}
        <Card className="p-6 lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#172554]">
              Pending Review Queue ({pendingReports.length})
            </h2>
            <Button variant="outline" size="sm" onClick={() => navigate('admin-reports')}>
              All Reports
            </Button>
          </div>

          {pendingReports.length === 0 ? (
            <p className="text-sm text-[#64748B] py-6 text-center">
              All submitted reports have been reviewed.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {pendingReports.slice(0, 6).map((r) => {
                const member = profilesById[r.memberId];
                const isBusy = busyId === r.id;
                return (
                  <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {member ? <Avatar name={member.fullName} photo={member.profilePhoto} size="sm" /> : null}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E293B] truncate">
                          {member?.fullName ?? 'Unknown'}
                        </p>
                        <p className="text-xs text-[#64748B] font-mono tabular-nums">
                          {formatDisplayDate(r.reportDate)} · {sumTotalOutputs(r.counts, fields)} outputs · {r.targetCompletion}%
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <ReportStatusBadge status={r.status} />
                      <Button
                        variant="success"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleQuickApprove(r)}
                        aria-label={`Approve report ${r.reportCode}`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setRequestTarget(r);
                          setChangeFeedback(r.feedback ?? '');
                          setChangeError(null);
                        }}
                        aria-label={`Request changes for ${r.reportCode}`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Changes
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => navigate('report-review', { reportId: r.id })}>
                        Review
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Top Performers */}
        <Card className="p-6 flex flex-col gap-4">
          <h2 className="font-display text-base font-bold text-[#172554]">Top Performers</h2>
          {leaderboard.length === 0 ? (
            <p className="text-sm text-[#64748B]">No active members yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {leaderboard.slice(0, 4).map((entry) => (
                <div key={entry.member.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#64748B] w-5 tabular-nums">
                      #{entry.rank}
                    </span>
                    <Avatar name={entry.member.fullName} photo={entry.member.profilePhoto} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1E293B] truncate">{entry.member.fullName}</p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        {entry.avgTargetCompletion}% avg target
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums">
                    {entry.weightedScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Latest Proofs & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 flex flex-col gap-3">
          <h2 className="font-display text-base font-bold text-[#172554]">Latest Proof Items</h2>
          {latestProofs.length === 0 ? (
            <p className="text-sm text-[#64748B]">No proof attachments submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {latestProofs.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Paperclip className="w-4 h-4 text-[#64748B] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1E293B] truncate">{item.name}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {item.memberName} · {item.reportCode}
                      </p>
                    </div>
                  </div>
                  {item.kind === 'link' && isSafeHttpUrl(item.url) ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : item.filePath ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const signed = await getSignedUrl('proofs', item.filePath!);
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
                      View <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => navigate('report-review', { reportId: item.reportId })}>
                      View
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#172554]">Recent Admin Activity</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('audit-log')}>
              Full Audit Log <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          {data.auditLogs.length === 0 ? (
            <p className="text-sm text-[#64748B] py-4">No activity recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {data.auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5">
                  <p className="text-xs font-semibold text-[#1E293B]">
                    {log.actorName} · {log.action}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    {log.details} · {formatDateTimeKarachi(log.createdAt, tz)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title="Request Report Changes"
        subtitle={requestTarget ? `${requestTarget.reportCode} · Explain what needs to be updated before approval.` : undefined}
      >
        <form onSubmit={handleConfirmChanges} className="flex flex-col gap-4">
          {changeError ? (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              {changeError}
            </p>
          ) : null}
          <textarea
            rows={4}
            required
            value={changeFeedback}
            onChange={(e) => setChangeFeedback(e.target.value)}
            placeholder="Describe the missing proofs, counts, or corrections needed..."
            className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none resize-y"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRequestTarget(null)} disabled={Boolean(busyId)}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" disabled={Boolean(busyId)}>
              {busyId ? 'Sending...' : 'Request Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

