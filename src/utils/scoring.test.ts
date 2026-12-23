import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyCounts, type DailyReport, type Profile, type ScoringWeight } from '../types';
import { buildReportCode, shiftDate } from './date';
import {
  buildLeaderboard,
  calculateTargetCompletion,
  calculateWeightedScore,
  getEffectiveTargetsForMember,
  sumTotalOutputs,
} from './scoring';

test('target completion and weighted score match exact math', () => {
  const counts = createEmptyCounts();
  counts.videosEdited = 2;
  counts.reelsCreated = 4;

  const targets = createEmptyCounts();
  targets.videosEdited = 2;
  targets.reelsCreated = 2;

  assert.equal(calculateTargetCompletion(counts, targets), 150);
  assert.equal(sumTotalOutputs(counts), 6);

  const weights: ScoringWeight[] = [
    { activityType: 'videosEdited', weight: 10 },
    { activityType: 'reelsCreated', weight: 5 },
  ];
  assert.equal(calculateWeightedScore(counts, weights), 40);
});

test('effective targets pick the latest effective date on or before report date', () => {
  const targets = getEffectiveTargetsForMember('m1', '2026-12-20', [
    { id: '1', memberId: 'm1', activityType: 'reelsCreated', targetCount: 3, effectiveDate: '2026-12-01' },
    { id: '2', memberId: 'm1', activityType: 'reelsCreated', targetCount: 6, effectiveDate: '2026-12-15' },
    { id: '3', memberId: 'm1', activityType: 'reelsCreated', targetCount: 9, effectiveDate: '2026-12-25' },
  ]);
  assert.equal(targets.reelsCreated, 6);
});

test('date helper builds deterministic report codes and shifts dates safely', () => {
  assert.equal(shiftDate('2026-12-23', -2), '2026-12-21');
  assert.equal(buildReportCode('2026-12-23', 4), 'IF-20261223-M04');
});

test('leaderboard ranks active members by weighted score excluding drafts', () => {
  const m1: Profile = {
    id: 'm1', memberNo: 1, fullName: 'A', email: 'a@x.com', role: 'member', status: 'active',
    title: '', phone: '', profilePhotoPath: null, profilePhoto: null, mustSetPassword: false, createdAt: '',
  };
  const m2: Profile = {
    id: 'm2', memberNo: 2, fullName: 'B', email: 'b@x.com', role: 'member', status: 'active',
    title: '', phone: '', profilePhotoPath: null, profilePhoto: null, mustSetPassword: false, createdAt: '',
  };

  const c1 = createEmptyCounts(); c1.videosEdited = 1;
  const c2 = createEmptyCounts(); c2.videosEdited = 5;

  const base = {
    workingHours: 7, breakMinutes: 30, workDescription: '', otherTasks: '', challenges: '',
    nextDayPlan: '', notes: '', feedback: null, reviewedBy: null, reviewedAt: null,
    targetCompletion: 100, pngPath: null, pngGeneratedAt: null, submittedAt: null,
    createdAt: '', updatedAt: '', attachments: [],
  };

  const reports: DailyReport[] = [
    { ...base, id: 'r1', reportCode: 'IF-1', memberId: 'm1', reportDate: '2026-12-23', status: 'approved', counts: c1 },
    { ...base, id: 'r2', reportCode: 'IF-2', memberId: 'm2', reportDate: '2026-12-23', status: 'draft', counts: c2 },
  ];

  const board = buildLeaderboard([m1, m2], reports, [], 'today', '2026-12-23');
  assert.equal(board[0].member.id, 'm1');
  assert.equal(board[0].rank, 1);
  assert.equal(board[1].member.id, 'm2');
  assert.equal(board[1].totalOutputs, 0);
});
