import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyCounts } from '../types';
import {
  canMemberEditReport,
  canTransitionStatus,
  isSafeHttpUrl,
  isValidCountValue,
  parseStrictNonNegativeInt,
  sanitizeCsvCell,
  validateAttachmentFile,
  validateDailyReport,
} from './validation';

test('integer count validation rejects negative, decimal, and empty values', () => {
  assert.equal(isValidCountValue(0), true);
  assert.equal(isValidCountValue(42), true);
  assert.equal(isValidCountValue(-1), false);
  assert.equal(isValidCountValue(1.5), false);
  assert.equal(isValidCountValue('12'), true);
  assert.equal(isValidCountValue(''), false);
  assert.equal(isValidCountValue('3.2'), false);
  assert.equal(isValidCountValue('-5'), false);

  assert.equal(parseStrictNonNegativeInt('-3').ok, false);
  assert.equal(parseStrictNonNegativeInt('2.5').ok, false);
  assert.deepEqual(parseStrictNonNegativeInt('14'), { ok: true, value: 14 });
});

test('daily report validation enforces hours, description on submit, and no future dates', () => {
  const counts = createEmptyCounts();
  counts.reelsCreated = 3;

  const future = validateDailyReport({
    reportDate: '2099-01-01',
    counts,
    workingHours: 8,
    breakMinutes: 30,
    workDescription: 'Completed reels and uploaded them on schedule.',
    mode: 'submit',
    today: '2026-12-23',
  });
  assert.equal(future.valid, false);
  assert.ok(future.errors.reportDate);

  const validDraft = validateDailyReport({
    reportDate: '2026-12-23',
    counts,
    workingHours: 0,
    breakMinutes: 0,
    workDescription: '',
    mode: 'draft',
    today: '2026-12-23',
  });
  assert.equal(validDraft.valid, true);

  const invalidSubmit = validateDailyReport({
    reportDate: '2026-12-23',
    counts,
    workingHours: 25,
    breakMinutes: 30,
    workDescription: 'Short',
    mode: 'submit',
    today: '2026-12-23',
  });
  assert.equal(invalidSubmit.valid, false);
  assert.ok(invalidSubmit.errors.workingHours);
  assert.ok(invalidSubmit.errors.workDescription);
});

test('member cannot edit approved or under_review reports', () => {
  assert.equal(canMemberEditReport('draft'), true);
  assert.equal(canMemberEditReport('changes_requested'), true);
  assert.equal(canMemberEditReport('submitted', true), true);
  assert.equal(canMemberEditReport('submitted', false), false);
  assert.equal(canMemberEditReport('under_review'), false);
  assert.equal(canMemberEditReport('approved'), false);

  assert.equal(canTransitionStatus('submitted', 'approved', 'member'), false);
  assert.equal(canTransitionStatus('submitted', 'approved', 'admin'), true);
  assert.equal(canTransitionStatus('draft', 'submitted', 'member'), true);
});

test('URL and attachment guards block unsafe schemes and oversized files', () => {
  assert.equal(isSafeHttpUrl('https://www.facebook.com/page'), true);
  assert.equal(isSafeHttpUrl('http://example.com'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.equal(
    validateAttachmentFile({ name: 'proof.png', type: 'image/png', size: 2 * 1024 * 1024 }).ok,
    true
  );
  assert.equal(
    validateAttachmentFile({ name: 'huge.png', type: 'image/png', size: 6 * 1024 * 1024 }).ok,
    false
  );
  assert.equal(
    validateAttachmentFile({ name: 'script.exe', type: 'application/octet-stream', size: 100 }).ok,
    false
  );
});

test('CSV sanitization prefixes formula injection payloads', () => {
  assert.equal(sanitizeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
  assert.equal(sanitizeCsvCell('+1+1'), '"\'+1+1"');
  assert.equal(sanitizeCsvCell('-5'), '"\'-5"');
  assert.equal(sanitizeCsvCell('@SUM(A1)'), '"\'@SUM(A1)"');
  assert.equal(sanitizeCsvCell('Normal text'), '"Normal text"');
});
