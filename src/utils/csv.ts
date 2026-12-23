import { ACTIVITY_METADATA, type DailyReport, type Profile, type ScoringWeight } from '../types';
import { calculateWeightedScore, sumTotalOutputs } from './scoring';
import { sanitizeCsvCell, STATUS_LABELS } from './validation';

function triggerDownload(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildReportsCsv(
  reports: DailyReport[],
  profilesById: Record<string, Profile>,
  weights: ScoringWeight[]
): string {
  const headers = [
    'Report ID',
    'Date',
    'Member Name',
    'Member Email',
    'Status',
    'Working Hours',
    'Break Minutes',
    'Target Completion %',
    'Weighted Score',
    'Total Outputs',
    ...ACTIVITY_METADATA.map((m) => m.label),
    'Work Description',
    'Other Tasks',
    'Challenges',
    'Next Day Plan',
    'Admin Feedback',
  ];

  const rows = reports.map((r) => {
    const member = profilesById[r.memberId];
    return [
      r.reportCode,
      r.reportDate,
      member?.fullName ?? 'Unknown',
      member?.email ?? '',
      STATUS_LABELS[r.status],
      r.workingHours,
      r.breakMinutes,
      r.targetCompletion,
      calculateWeightedScore(r.counts, weights),
      sumTotalOutputs(r.counts),
      ...ACTIVITY_METADATA.map((m) => r.counts[m.key] ?? 0),
      r.workDescription,
      r.otherTasks,
      r.challenges,
      r.nextDayPlan,
      r.feedback ?? '',
    ].map(sanitizeCsvCell);
  });

  return [headers.map(sanitizeCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\r\n');
}

export function buildMemberSummaryCsv(
  profiles: Profile[],
  reports: DailyReport[],
  weights: ScoringWeight[]
): string {
  const headers = [
    'Member Name',
    'Email',
    'Status',
    'Reports Submitted',
    'Approved Reports',
    'Changes Requested',
    'Total Hours',
    'Avg Target %',
    'Total Outputs',
    'Weighted Score',
    ...ACTIVITY_METADATA.map((m) => m.label),
  ];

  const members = profiles.filter((p) => p.role === 'member');
  const rows = members.map((member) => {
    const mReports = reports.filter((r) => r.memberId === member.id && r.status !== 'draft');
    const counts = ACTIVITY_METADATA.reduce(
      (acc, m) => {
        acc[m.key] = mReports.reduce((s, r) => s + (r.counts[m.key] || 0), 0);
        return acc;
      },
      {} as DailyReport['counts']
    );
    const totalHours = Math.round(mReports.reduce((s, r) => s + r.workingHours, 0) * 10) / 10;
    const avgTarget =
      mReports.length > 0
        ? Math.round((mReports.reduce((s, r) => s + r.targetCompletion, 0) / mReports.length) * 10) / 10
        : 0;

    return [
      member.fullName,
      member.email,
      member.status,
      mReports.length,
      mReports.filter((r) => r.status === 'approved').length,
      mReports.filter((r) => r.status === 'changes_requested').length,
      totalHours,
      avgTarget,
      sumTotalOutputs(counts),
      calculateWeightedScore(counts, weights),
      ...ACTIVITY_METADATA.map((m) => counts[m.key] ?? 0),
    ].map(sanitizeCsvCell);
  });

  return [headers.map(sanitizeCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\r\n');
}

export function downloadReportsCsv(
  reports: DailyReport[],
  profilesById: Record<string, Profile>,
  weights: ScoringWeight[],
  filename: string
) {
  triggerDownload(filename, buildReportsCsv(reports, profilesById, weights));
}

export function downloadMemberSummaryCsv(
  profiles: Profile[],
  reports: DailyReport[],
  weights: ScoringWeight[],
  filename: string
) {
  triggerDownload(filename, buildMemberSummaryCsv(profiles, reports, weights));
}
