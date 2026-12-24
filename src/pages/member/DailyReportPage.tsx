import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  ImageDown,
  Link2,
  Lock,
  Paperclip,
  Save,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ACTIVITY_GROUPS,
  createEmptyCounts,
  getEffectiveReportFields,
  type ReportAttachment,
  type ReportCounts,
  type ReportFormField,
} from '../../types';
import { formatDisplayDate, getTodayKarachi } from '../../utils/date';
import {
  calculateTargetCompletion,
  getEffectiveTargetsForMember,
  sumTotalOutputs,
} from '../../utils/scoring';
import {
  canMemberEditReport,
  isSafeHttpUrl,
  parseStrictNonNegativeInt,
  STATUS_LABELS,
  validateAttachmentFile,
} from '../../utils/validation';
import { ReportStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { NumberField } from '../../components/ui/NumberField';

function countsToRaw(counts: ReportCounts, fields: ReportFormField[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    out[f.key] = String(counts[f.key] ?? 0);
  }
  return out;
}

export function DailyReportPage() {
  const {
    currentUser,
    data,
    selectedReportDate,
    getReportByDate,
    saveReport,
    uploadProofFile,
    navigate,
    toast,
  } = useApp();

  const tz = data.settings.timezone;
  const allFields = useMemo(() => getEffectiveReportFields(data.settings), [data.settings]);
  const visibleFields = useMemo(() => allFields.filter((f) => !f.hidden), [allFields]);

  const today = getTodayKarachi(new Date(), tz);
  const [reportDate, setReportDate] = useState(selectedReportDate || today);
  const existing = useMemo(
    () => (currentUser ? getReportByDate(currentUser.id, reportDate) : null),
    [currentUser, getReportByDate, reportDate]
  );

  const [rawCounts, setRawCounts] = useState<Record<string, string>>(() =>
    countsToRaw(existing?.counts ?? createEmptyCounts(allFields), allFields)
  );
  const [workingHours, setWorkingHours] = useState<string>(String(existing?.workingHours ?? 0));
  const [breakMinutes, setBreakMinutes] = useState<string>(String(existing?.breakMinutes ?? 0));
  const [workDescription, setWorkDescription] = useState(existing?.workDescription ?? '');
  const [otherTasks, setOtherTasks] = useState(existing?.otherTasks ?? '');
  const [challenges, setChallenges] = useState(existing?.challenges ?? '');
  const [nextDayPlan, setNextDayPlan] = useState(existing?.nextDayPlan ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [attachments, setAttachments] = useState<ReportAttachment[]>(existing?.attachments ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Attachment link composer
  const [linkName, setLinkName] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [attachError, setAttachError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sync form when date switches (opens existing report instead of duplicating!)
  useEffect(() => {
    setRawCounts(countsToRaw(existing?.counts ?? createEmptyCounts(allFields), allFields));
    setWorkingHours(String(existing?.workingHours ?? 0));
    setBreakMinutes(String(existing?.breakMinutes ?? 0));
    setWorkDescription(existing?.workDescription ?? '');
    setOtherTasks(existing?.otherTasks ?? '');
    setChallenges(existing?.challenges ?? '');
    setNextDayPlan(existing?.nextDayPlan ?? '');
    setNotes(existing?.notes ?? '');
    setAttachments(existing?.attachments ?? []);
    setErrors({});
    setAttachError(null);
  }, [existing, reportDate, allFields]);

  if (!currentUser) return null;

  const isLocked = existing
    ? !canMemberEditReport(existing.status, data.settings.allowEditWhileSubmitted)
    : false;

  const effectiveTargets = getEffectiveTargetsForMember(
    currentUser.id,
    reportDate,
    data.targets,
    allFields
  );

  const parsedCountsPreview = visibleFields.reduce((acc, m) => {
    const res = parseStrictNonNegativeInt(rawCounts[m.key] ?? '0');
    acc[m.key] = res.ok ? res.value : 0;
    return acc;
  }, createEmptyCounts(allFields));

  const liveTotalOutputs = sumTotalOutputs(parsedCountsPreview, allFields);
  const liveCompletion = calculateTargetCompletion(parsedCountsPreview, effectiveTargets, allFields);

  const handleCountChange = (key: string, nextRaw: string) => {
    setRawCounts((prev) => ({ ...prev, [key]: nextRaw }));
    const res = parseStrictNonNegativeInt(nextRaw);
    setErrors((prev) => {
      const copy = { ...prev };
      if (!res.ok) {
        copy[`counts.${key}`] = res.error;
      } else {
        delete copy[`counts.${key}`];
      }
      return copy;
    });
  };

  const handleAddLink = () => {
    setAttachError(null);
    if (!isSafeHttpUrl(linkUrl)) {
      setAttachError('Enter a valid http:// or https:// link URL.');
      return;
    }
    const item: ReportAttachment = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reportId: existing?.id ?? 'pending',
      kind: 'link',
      name: linkName.trim() || linkUrl.trim(),
      filePath: null,
      url: linkUrl.trim(),
      mimeType: 'text/uri-list',
      sizeBytes: 0,
      createdAt: new Date().toISOString(),
    };
    setAttachments((prev) => [...prev, item]);
    setLinkName('');
    setLinkUrl('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttachError(null);
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    try {
      for (const file of files) {
        const check = validateAttachmentFile(
          file,
          data.settings.maxImageMb,
          data.settings.maxVideoMb
        );
        if (!check.ok) {
          setAttachError(check.error);
          continue;
        }
        const uploaded = await uploadProofFile(reportDate, file);
        if (!uploaded.ok) {
          setAttachError(uploaded.error);
          continue;
        }
        setAttachments((prev) => [
          ...prev,
          {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            reportId: existing?.id ?? 'pending',
            kind: check.kind,
            name: file.name,
            filePath: uploaded.filePath,
            url: uploaded.signedUrl || '',
            mimeType: file.type,
            sizeBytes: file.size,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (mode: 'draft' | 'submit') => {
    const newErrors: Record<string, string> = {};
    const finalCounts = createEmptyCounts(allFields);
    if (existing?.counts) {
      for (const [k, v] of Object.entries(existing.counts)) {
        finalCounts[k] = v;
      }
    }

    for (const meta of visibleFields) {
      const parsed = parseStrictNonNegativeInt(rawCounts[meta.key] ?? '0');
      if (!parsed.ok) {
        newErrors[`counts.${meta.key}`] = parsed.error;
      } else {
        finalCounts[meta.key] = parsed.value;
      }
    }

    const hrsNum = Number(workingHours);
    if (workingHours.trim() === '' || Number.isNaN(hrsNum) || hrsNum < 0 || hrsNum > 24) {
      newErrors.workingHours = 'Enter hours between 0 and 24.';
    }

    const breakParsed = parseStrictNonNegativeInt(breakMinutes);
    if (!breakParsed.ok) {
      newErrors.breakMinutes = breakParsed.error;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSaving(true);
    const result = await saveReport({
      reportId: existing?.id,
      reportDate,
      counts: finalCounts,
      workingHours: hrsNum,
      breakMinutes: breakParsed.ok ? breakParsed.value : 0,
      workDescription,
      otherTasks,
      challenges,
      nextDayPlan,
      notes,
      attachments,
      mode,
    });
    setSaving(false);

    if (!result.ok) {
      setErrors(result.errors);
      toast(result.message, 'error');
      return;
    }

    setErrors({});
    if (mode === 'draft') {
      toast('Draft saved.', 'success', `Report for ${formatDisplayDate(reportDate)} saved to Supabase.`);
    } else {
      toast(
        'Report submitted!',
        'success',
        'Opening your 1600px PNG report card for preview and download.'
      );
      navigate('report-preview', { reportId: result.report.id });
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      {/* Header Control Bar */}
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label htmlFor="report-date" className="block text-[11px] font-semibold text-[#64748B] mb-1">
              Report Date ({tz})
            </label>
            <input
              id="report-date"
              type="date"
              max={today}
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm font-mono font-medium text-[#172554] bg-white focus:border-[#2563EB] outline-none"
            />
          </div>

          <div className="pt-4 flex items-center gap-3">
            {existing ? (
              <>
                <ReportStatusBadge status={existing.status} />
                <span className="font-mono text-xs text-[#64748B]">{existing.reportCode}</span>
              </>
            ) : (
              <span className="text-xs text-[#64748B]">New report for {formatDisplayDate(reportDate)}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-[11px] text-[#64748B]">Outputs</p>
            <p className="font-display text-lg font-bold text-[#172554] tabular-nums">
              {liveTotalOutputs}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#64748B]">Est. Target</p>
            <p className="font-display text-lg font-bold text-[#2563EB] tabular-nums">
              {liveCompletion}%
            </p>
          </div>
        </div>
      </Card>

      {errors.reportDate ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#7F1D1D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
          <span>{errors.reportDate}</span>
        </div>
      ) : null}

      {isLocked && existing ? (
        <div className="rounded-lg border border-blue-200 bg-[#EFF6FF] px-4 py-3 text-sm text-[#1E3A8A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              This report is <strong>{STATUS_LABELS[existing.status]}</strong> and locked from editing.
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('report-preview', { reportId: existing.id })}
          >
            <ImageDown className="w-3.5 h-3.5" />
            View PNG
          </Button>
        </div>
      ) : null}

      {existing?.feedback ? (
        <Card className="p-4 bg-[#FFFBEB] border-amber-200">
          <p className="text-xs font-bold text-[#92400E]">Admin Feedback</p>
          <p className="text-sm text-[#78350F] mt-1">{existing.feedback}</p>
        </Card>
      ) : null}

      {/* Grouped Activity Counts: Video, Posts, Sharing, Engagement, Design */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {ACTIVITY_GROUPS.map((groupName) => {
          const items = visibleFields.filter((m) => m.group === groupName);
          if (items.length === 0) return null;
          return (
            <Card key={groupName} className="p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <h2 className="font-display text-base font-bold text-[#172554]">{groupName}</h2>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {items.reduce((s, m) => s + (parsedCountsPreview[m.key] || 0), 0)} total
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {items.map((meta) => (
                  <NumberField
                    key={meta.key}
                    id={`count-${meta.key}`}
                    label={meta.label}
                    value={rawCounts[meta.key] ?? '0'}
                    target={effectiveTargets[meta.key] ?? meta.defaultTarget}
                    error={errors[`counts.${meta.key}`]}
                    disabled={isLocked}
                    onChange={(next) => handleCountChange(meta.key, next)}
                  />
                ))}
              </div>
            </Card>
          );
        })}

        {/* Time & Hours Card */}
        <Card className="p-5 flex flex-col gap-4">
          <div className="border-b border-[#E2E8F0] pb-2.5">
            <h2 className="font-display text-base font-bold text-[#172554]">Shift Timing</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="working-hours" className="text-xs font-semibold text-[#1E293B]">
                Working Hours (0–24)
              </label>
              <input
                id="working-hours"
                type="number"
                step="0.5"
                min="0"
                max="24"
                inputMode="decimal"
                disabled={isLocked}
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                className={`h-11 px-3 rounded-lg border font-mono text-sm font-semibold tabular-nums outline-none ${
                  errors.workingHours ? 'border-[#DC2626]' : 'border-[#E2E8F0] focus:border-[#2563EB]'
                }`}
              />
              {errors.workingHours ? (
                <p className="text-xs text-[#DC2626]" role="alert">{errors.workingHours}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="break-minutes" className="text-xs font-semibold text-[#1E293B]">
                Break Minutes
              </label>
              <input
                id="break-minutes"
                type="text"
                inputMode="numeric"
                disabled={isLocked}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(e.target.value)}
                className={`h-11 px-3 rounded-lg border font-mono text-sm font-semibold tabular-nums outline-none ${
                  errors.breakMinutes ? 'border-[#DC2626]' : 'border-[#E2E8F0] focus:border-[#2563EB]'
                }`}
              />
              {errors.breakMinutes ? (
                <p className="text-xs text-[#DC2626]" role="alert">{errors.breakMinutes}</p>
              ) : null}
            </div>
          </div>
        </Card>
      </div>

      {/* Summary Section */}
      <Card className="p-6 flex flex-col gap-4">
        <h2 className="font-display text-base font-bold text-[#172554] border-b border-[#E2E8F0] pb-2.5">
          Summary & Notes
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="work-description" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              Work Description <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="work-description"
              rows={3}
              disabled={isLocked}
              value={workDescription}
              onChange={(e) => setWorkDescription(e.target.value)}
              placeholder="Describe the videos, posts, sharing cycles, and engagement completed today..."
              className={`w-full p-3 rounded-lg border text-sm outline-none resize-y ${
                errors.workDescription ? 'border-[#DC2626]' : 'border-[#E2E8F0] focus:border-[#2563EB]'
              }`}
            />
            {errors.workDescription ? (
              <p className="text-xs text-[#DC2626] mt-1" role="alert">{errors.workDescription}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="other-tasks" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              Other Tasks
            </label>
            <textarea
              id="other-tasks"
              rows={2}
              disabled={isLocked}
              value={otherTasks}
              onChange={(e) => setOtherTasks(e.target.value)}
              placeholder="Research, script planning, template cleanup..."
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="challenges" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              Challenges / Blockers
            </label>
            <textarea
              id="challenges"
              rows={2}
              disabled={isLocked}
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
              placeholder="Pending approvals, asset delays, tool issues..."
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="next-day-plan" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              Next Day Plan
            </label>
            <textarea
              id="next-day-plan"
              rows={2}
              disabled={isLocked}
              value={nextDayPlan}
              onChange={(e) => setNextDayPlan(e.target.value)}
              placeholder="Top priorities for tomorrow..."
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="notes" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              Additional Notes
            </label>
            <textarea
              id="notes"
              rows={2}
              disabled={isLocked}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any extra context for admin review..."
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none resize-y"
            />
          </div>
        </div>
      </Card>

      {/* Proof Attachments Section */}
      <Card className="p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
          <div>
            <h2 className="font-display text-base font-bold text-[#172554]">Proof Attachments & Links</h2>
            <p className="text-xs text-[#64748B]">
              Images up to {data.settings.maxImageMb} MB · Videos up to {data.settings.maxVideoMb} MB · Post/reel/portfolio links
            </p>
          </div>
          {!isLocked ? (
            <label className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1E293B] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Upload File
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          ) : null}
        </div>

        {!isLocked ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={linkName}
              onChange={(e) => setLinkName(e.target.value)}
              placeholder="Link label (e.g. Reel Batch)"
              aria-label="Proof link label"
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://www.facebook.com/..."
              aria-label="Proof link URL"
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
            <Button variant="outline" onClick={handleAddLink}>
              <Link2 className="w-4 h-4" />
              Add Link Proof
            </Button>
          </div>
        ) : null}

        {attachError ? (
          <p className="text-xs text-[#DC2626]" role="alert">{attachError}</p>
        ) : null}

        {attachments.length === 0 ? (
          <p className="text-xs text-[#64748B] py-2">
            No proof items attached yet. Adding post links or screenshots helps speed up admin approval.
          </p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] overflow-hidden">
            {attachments.map((att) => (
              <li key={att.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[#F8FAFC]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Paperclip className="w-4 h-4 text-[#64748B] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1E293B] truncate">{att.name}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {att.kind}
                      {att.sizeBytes > 0 ? ` · ${(att.sizeBytes / 1024).toFixed(0)} KB` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {att.kind === 'link' && isSafeHttpUrl(att.url) ? (
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                    >
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                  {!isLocked ? (
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                      aria-label={`Remove ${att.name}`}
                      className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Primary Action Bar */}
      {!isLocked ? (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Button variant="outline" size="lg" onClick={() => void handleSubmit('draft')} disabled={saving || uploading}>
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          <div className="flex items-center gap-3">
            {existing ? (
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('report-preview', { reportId: existing.id })}
                disabled={saving || uploading}
              >
                <ImageDown className="w-4 h-4" />
                Preview PNG
              </Button>
            ) : null}
            <Button variant="primary" size="lg" onClick={() => void handleSubmit('submit')} disabled={saving || uploading}>
              <Send className="w-4 h-4" />
              {saving ? 'Submitting...' : uploading ? 'Uploading Proof...' : 'Submit Report & Generate PNG'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
