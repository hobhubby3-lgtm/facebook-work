import {
  ACTIVITY_METADATA,
  type ReportCounts,
  type ReportFormField,
  type ReportStatus,
  type UserRole,
  type WorkspaceSettings,
} from '../types';
import { getTodayKarachi, isValidDateString, shiftDate } from './date';

export const STATUS_LABELS: Record<ReportStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under Review',
  approved: 'Approved',
  changes_requested: 'Changes Requested',
};

/**
 * Validates that a raw count input is a non-negative integer (0..999999).
 */
export function isValidCountValue(raw: unknown): boolean {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= 0 && raw <= 999999;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') return false;
    return /^[0-9]{1,6}$/.test(trimmed);
  }
  return false;
}

export function parseStrictNonNegativeInt(raw: string): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { ok: false, error: 'Value is required (enter 0 if none).' };
  }
  if (trimmed.includes('.') || trimmed.includes(',')) {
    return { ok: false, error: 'Decimals are not allowed. Enter a whole number.' };
  }
  if (trimmed.startsWith('-')) {
    return { ok: false, error: 'Negative numbers are not allowed.' };
  }
  if (!/^[0-9]{1,6}$/.test(trimmed)) {
    return { ok: false, error: 'Enter a whole number between 0 and 999,999.' };
  }
  return { ok: true, value: Number(trimmed) };
}

export interface ReportValidationInput {
  reportDate: string;
  counts: ReportCounts;
  workingHours: number;
  breakMinutes: number;
  workDescription: string;
  mode: 'draft' | 'submit';
  settings?: Pick<WorkspaceSettings, 'maxBackdateDays'> & Partial<Pick<WorkspaceSettings, 'timezone'>>;
  fields?: ReportFormField[];
  today?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateDailyReport(input: ReportValidationInput): ValidationResult {
  const errors: Record<string, string> = {};
  const tz = input.settings?.timezone || 'Asia/Karachi';
  const today = input.today ?? getTodayKarachi(new Date(), tz);

  if (!isValidDateString(input.reportDate)) {
    errors.reportDate = 'Enter a valid date (YYYY-MM-DD).';
  } else if (input.reportDate > today) {
    errors.reportDate = `Report date cannot be in the future (today in ${tz} is ${today}).`;
  } else if (input.settings && input.settings.maxBackdateDays > 0) {
    const earliest = shiftDate(today, -input.settings.maxBackdateDays);
    if (input.reportDate < earliest) {
      errors.reportDate = `Reports cannot be backdated more than ${input.settings.maxBackdateDays} days.`;
    }
  }

  const fieldsToValidate =
    input.fields && input.fields.length > 0
      ? input.fields.filter((f) => !f.hidden)
      : ACTIVITY_METADATA;

  for (const meta of fieldsToValidate) {
    const value = input.counts[meta.key] ?? 0;
    if (!isValidCountValue(value)) {
      errors[`counts.${meta.key}`] = `${meta.label} must be a whole number (0 or higher).`;
    }
  }

  if (typeof input.workingHours !== 'number' || Number.isNaN(input.workingHours) || input.workingHours < 0 || input.workingHours > 24) {
    errors.workingHours = 'Working hours must be between 0 and 24.';
  }

  if (!Number.isInteger(input.breakMinutes) || input.breakMinutes < 0 || input.breakMinutes > 720) {
    errors.breakMinutes = 'Break duration must be a whole number between 0 and 720 minutes.';
  }

  if (input.mode === 'submit') {
    if (!input.workDescription || input.workDescription.trim().length < 10) {
      errors.workDescription = 'Add a short work summary (at least 10 characters) before submitting.';
    }
    if (input.workingHours <= 0) {
      errors.workingHours = 'Working hours must be greater than 0 when submitting a report.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates URLs safely: blocks javascript:, data:, vbscript:, etc.
 */
export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateAttachmentFile(
  file: { name: string; type: string; size: number },
  maxImageMb = 5,
  maxVideoMb = 50
): { ok: true; kind: 'image' | 'video' } | { ok: false; error: string } {
  const allowedImages = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  const allowedVideos = ['video/mp4', 'video/webm', 'video/quicktime'];

  if (allowedImages.includes(file.type)) {
    const maxBytes = maxImageMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return { ok: false, error: `${file.name} exceeds the ${maxImageMb} MB image limit.` };
    }
    return { ok: true, kind: 'image' };
  }

  if (allowedVideos.includes(file.type)) {
    const maxBytes = maxVideoMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return { ok: false, error: `${file.name} exceeds the ${maxVideoMb} MB video limit.` };
    }
    return { ok: true, kind: 'video' };
  }

  return {
    ok: false,
    error: `Unsupported file type for ${file.name}. Upload PNG, JPG, WEBP, GIF, MP4, WEBM, or MOV files.`,
  };
}

/**
 * Enforces member/admin report edit state machine rules from APP FLOW.
 */
export function canMemberEditReport(
  status: ReportStatus,
  allowEditWhileSubmitted = true
): boolean {
  if (status === 'draft' || status === 'changes_requested') return true;
  if (status === 'submitted') return allowEditWhileSubmitted;
  // under_review and approved are locked for members
  return false;
}

export function canTransitionStatus(
  from: ReportStatus,
  to: ReportStatus,
  actorRole: UserRole
): boolean {
  if (actorRole === 'member') {
    if (from === 'draft') return to === 'draft' || to === 'submitted';
    if (from === 'changes_requested') return to === 'draft' || to === 'submitted';
    if (from === 'submitted') return to === 'submitted';
    return false;
  }

  // Admin transitions
  if (from === 'submitted') {
    return to === 'under_review' || to === 'approved' || to === 'changes_requested';
  }
  if (from === 'under_review') {
    return to === 'approved' || to === 'changes_requested';
  }
  if (from === 'changes_requested') {
    return to === 'under_review' || to === 'approved';
  }
  if (from === 'approved') {
    // Allow admin to reopen if needed
    return to === 'under_review' || to === 'changes_requested';
  }
  return false;
}

/**
 * Protects CSV cell values against spreadsheet formula injection (CWE-1236).
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const formulaPrefixed = /^[=+\-@\t\r]/.test(str);
  const safe = formulaPrefixed ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
