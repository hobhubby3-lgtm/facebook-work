import {
  ACTIVITY_METADATA,
  createEmptyCounts,
  type ActivityGroup,
  type ActivityKey,
  type DailyReport,
  type DailyTarget,
  type Profile,
  type ReportCounts,
  type ScoringWeight,
} from '../types';
import { getMonthPrefix, getWeekStart, shiftDate } from './date';

export function getEffectiveTargetsForMember(
  memberId: string,
  dateStr: string,
  allTargets: DailyTarget[]
): ReportCounts {
  const result = createEmptyCounts();
  for (const meta of ACTIVITY_METADATA) {
    result[meta.key] = meta.defaultTarget;
  }

  const memberTargets = allTargets
    .filter((t) => t.memberId === memberId && t.effectiveDate <= dateStr)
    .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));

  for (const t of memberTargets) {
    result[t.activityType] = Math.max(0, t.targetCount);
  }

  return result;
}

export function getWeightMap(weights: ScoringWeight[]): Record<ActivityKey, number> {
  const map = {} as Record<ActivityKey, number>;
  for (const meta of ACTIVITY_METADATA) {
    map[meta.key] = meta.defaultWeight;
  }
  for (const w of weights) {
    if (w.weight >= 0) {
      map[w.activityType] = w.weight;
    }
  }
  return map;
}

export function sumTotalOutputs(counts: ReportCounts): number {
  return ACTIVITY_METADATA.reduce((sum, meta) => sum + (counts[meta.key] || 0), 0);
}

export function sumGroupOutputs(counts: ReportCounts): Record<ActivityGroup, number> {
  const totals: Record<ActivityGroup, number> = {
    Video: 0,
    Posts: 0,
    Sharing: 0,
    Engagement: 0,
    Design: 0,
  };
  for (const meta of ACTIVITY_METADATA) {
    totals[meta.group] += counts[meta.key] || 0;
  }
  return totals;
}

export function aggregateCounts(reports: DailyReport[]): ReportCounts {
  const acc = createEmptyCounts();
  for (const r of reports) {
    for (const meta of ACTIVITY_METADATA) {
      acc[meta.key] += r.counts[meta.key] || 0;
    }
  }
  return acc;
}

/**
 * Target completion = total done / total target × 100 (rounded to 1 decimal).
 * Uses only activities where target > 0 to avoid division by zero.
 */
export function calculateTargetCompletion(
  counts: ReportCounts,
  targets: ReportCounts
): number {
  let done = 0;
  let targetTotal = 0;
  for (const meta of ACTIVITY_METADATA) {
    const t = Math.max(0, targets[meta.key] || 0);
    if (t > 0) {
      done += Math.max(0, counts[meta.key] || 0);
      targetTotal += t;
    }
  }
  if (targetTotal === 0) return 0;
  return Math.round((done / targetTotal) * 1000) / 10;
}

export function calculateWeightedScore(
  counts: ReportCounts,
  weights: ScoringWeight[]
): number {
  const wMap = getWeightMap(weights);
  let score = 0;
  for (const meta of ACTIVITY_METADATA) {
    score += (counts[meta.key] || 0) * (wMap[meta.key] || 0);
  }
  return Math.round(score * 10) / 10;
}

export type Timeframe = 'today' | 'week' | 'month' | 'all';

export function filterReportsByTimeframe(
  reports: DailyReport[],
  timeframe: Timeframe,
  referenceToday: string
): DailyReport[] {
  if (timeframe === 'all') return reports;
  if (timeframe === 'today') {
    return reports.filter((r) => r.reportDate === referenceToday);
  }
  if (timeframe === 'week') {
    const weekStart = getWeekStart(referenceToday);
    return reports.filter((r) => r.reportDate >= weekStart && r.reportDate <= referenceToday);
  }
  const monthPrefix = getMonthPrefix(referenceToday);
  return reports.filter((r) => getMonthPrefix(r.reportDate) === monthPrefix);
}

export interface LeaderboardEntry {
  rank: number;
  member: Profile;
  reportCount: number;
  approvedCount: number;
  totalOutputs: number;
  weightedScore: number;
  avgTargetCompletion: number;
  totalHours: number;
}

export function buildLeaderboard(
  profiles: Profile[],
  reports: DailyReport[],
  weights: ScoringWeight[],
  timeframe: Timeframe,
  referenceToday: string
): LeaderboardEntry[] {
  const activeMembers = profiles.filter((p) => p.role === 'member' && p.status === 'active');
  const scoped = filterReportsByTimeframe(reports, timeframe, referenceToday).filter(
    (r) => r.status !== 'draft'
  );

  const entries: LeaderboardEntry[] = activeMembers.map((member) => {
    const mReports = scoped.filter((r) => r.memberId === member.id);
    const agg = aggregateCounts(mReports);
    const avgCompletion =
      mReports.length > 0
        ? Math.round(
            (mReports.reduce((sum, r) => sum + r.targetCompletion, 0) / mReports.length) * 10
          ) / 10
        : 0;
    const totalHours =
      Math.round(mReports.reduce((sum, r) => sum + r.workingHours, 0) * 10) / 10;

    return {
      rank: 0,
      member,
      reportCount: mReports.length,
      approvedCount: mReports.filter((r) => r.status === 'approved').length,
      totalOutputs: sumTotalOutputs(agg),
      weightedScore: calculateWeightedScore(agg, weights),
      avgTargetCompletion: avgCompletion,
      totalHours,
    };
  });

  entries.sort((a, b) => {
    if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
    if (b.avgTargetCompletion !== a.avgTargetCompletion)
      return b.avgTargetCompletion - a.avgTargetCompletion;
    return b.totalOutputs - a.totalOutputs;
  });

  return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  outputs: number;
  video: number;
  posts: number;
  sharing: number;
  engagement: number;
  design: number;
  reports: number;
  hours: number;
}

export function buildDailyTrend(
  reports: DailyReport[],
  endDate: string,
  days: number
): DailyTrendPoint[] {
  const points: DailyTrendPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = shiftDate(endDate, -i);
    const dayReports = reports.filter((r) => r.reportDate === date && r.status !== 'draft');
    const agg = aggregateCounts(dayReports);
    const groups = sumGroupOutputs(agg);
    const [, m, d] = date.split('-');
    points.push({
      date,
      label: `${m}/${d}`,
      outputs: sumTotalOutputs(agg),
      video: groups.Video,
      posts: groups.Posts,
      sharing: groups.Sharing,
      engagement: groups.Engagement,
      design: groups.Design,
      reports: dayReports.length,
      hours: Math.round(dayReports.reduce((s, r) => s + r.workingHours, 0) * 10) / 10,
    });
  }
  return points;
}
