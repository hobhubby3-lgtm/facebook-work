import React, { useCallback, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Download, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  formatMemberCode,
  getEffectiveReportFields,
  type DailyReport,
  type Profile,
  type WorkspaceSettings,
} from '../../types';
import { formatDisplayDate, formatTimeKarachi } from '../../utils/date';
import { sumTotalOutputs } from '../../utils/scoring';
import { isSafeHttpUrl } from '../../utils/validation';
import { ReportStatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function ReportCardVisual({
  report,
  member,
  settings,
  cardRef,
}: {
  report: DailyReport;
  member: Profile;
  settings?: WorkspaceSettings;
  cardRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const allFields = getEffectiveReportFields(settings);
  const visibleFields = allFields.filter((f) => !f.hidden || (report.counts[f.key] ?? 0) > 0);
  const totalOutputs = sumTotalOutputs(report.counts, allFields);
  const tz = settings?.timezone || 'Asia/Karachi';
  const orgName = settings?.organizationName || 'INSPIRE FACEBOOK';
  const tagline = settings?.tagline || 'CREATE • TRACK • GROW';
  const logoUrl = settings?.logoUrl && isSafeHttpUrl(settings.logoUrl) ? settings.logoUrl : '';
  const orgInitials = orgName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  const clampedCompletion = Math.min(100, Math.max(0, report.targetCompletion));

  const initials = member.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      ref={cardRef}
      style={{ width: 800, backgroundColor: '#FFFFFF' }}
      className="bg-white text-[#1E293B] border border-[#CBD5E1] rounded-2xl overflow-hidden font-sans"
    >
      {/* Header Band */}
      <div className="bg-[#172554] text-white px-8 py-6 flex items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={orgName}
                className="w-10 h-10 rounded-lg object-cover bg-white shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center font-display font-extrabold text-sm tracking-tight shrink-0">
                {orgInitials || 'IF'}
              </div>
            )}
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight leading-tight">
                {orgName}
              </h2>
              <p className="text-[11px] font-medium tracking-[0.18em] text-blue-200 mt-0.5">
                {tagline}
              </p>
            </div>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium text-blue-200">Daily Work Report</p>
          <p className="font-mono text-sm font-semibold tabular-nums mt-0.5">
            {report.reportCode}
          </p>
          <p className="text-[11px] text-blue-200 tabular-nums mt-0.5">
            {formatDisplayDate(report.reportDate)}
          </p>
        </div>
      </div>

      {/* Member Info & Status Bar */}
      <div className="px-8 py-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {member.profilePhoto ? (
            <img
              src={member.profilePhoto}
              alt={member.fullName}
              className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#EFF6FF] border-2 border-[#2563EB]/25 text-[#172554] flex items-center justify-center font-display text-lg font-extrabold">
              {initials || 'IF'}
            </div>
          )}
          <div>
            <p className="font-display text-lg font-bold text-[#172554] leading-tight">
              {member.fullName}
            </p>
            <div className="flex items-center gap-2 text-xs text-[#64748B] mt-1">
              <span className="font-mono font-medium text-[#1E293B]">
                {formatMemberCode(member.memberNo)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{member.title || 'Content Team Member'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-[11px] text-[#64748B]">Submitted Time</p>
            <p className="font-mono text-xs font-semibold text-[#172554] tabular-nums mt-0.5">
              {report.submittedAt ? formatTimeKarachi(report.submittedAt, tz) : 'Not submitted'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#64748B]">Work / Break</p>
            <p className="font-mono text-xs font-semibold text-[#172554] tabular-nums mt-0.5">
              {report.workingHours}h / {report.breakMinutes}m
            </p>
          </div>
          <div>
            <ReportStatusBadge status={report.status} />
          </div>
        </div>
      </div>

      {/* 12 Stat Cards Grid */}
      <div className="px-8 py-6">
        <div className="flex items-baseline justify-between mb-3.5">
          <h3 className="font-display text-sm font-bold text-[#172554]">
            Activity Breakdown
          </h3>
          <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
            Total Outputs: {totalOutputs}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {visibleFields.map((meta) => (
            <div
              key={meta.key}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3"
            >
              <p className="text-[10px] font-semibold text-[#64748B] leading-tight">
                {meta.group}
              </p>
              <p className="font-display text-xl font-bold text-[#172554] tabular-nums mt-1">
                {report.counts[meta.key] ?? 0}
              </p>
              <p className="text-[11px] text-[#475569] truncate mt-0.5">
                {meta.shortLabel}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Target Completion Bar */}
      <div className="px-8 pb-5">
        <div className="rounded-xl bg-[#EFF6FF] border border-blue-100 px-5 py-3.5 flex items-center justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#172554]">
                Daily Target Completion
              </span>
              <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums">
                {report.targetCompletion}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white overflow-hidden border border-blue-100">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${clampedCompletion}%`,
                  backgroundColor:
                    report.targetCompletion >= 100
                      ? '#16A34A'
                      : report.targetCompletion >= 70
                      ? '#2563EB'
                      : '#F59E0B',
                }}
              />
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] text-[#64748B]">Proof Items</p>
            <p className="font-mono text-sm font-bold text-[#172554] tabular-nums">
              {report.attachments.length}
            </p>
          </div>
        </div>
      </div>

      {/* Text Sections */}
      <div className="px-8 pb-6 grid grid-cols-2 gap-4">
        <div className="col-span-2 rounded-lg border border-[#E2E8F0] p-4">
          <h4 className="text-[11px] font-bold text-[#172554] mb-1">Work Description</h4>
          <p className="text-xs leading-relaxed text-[#334155]">
            {report.workDescription || 'No work description provided.'}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] p-4">
          <h4 className="text-[11px] font-bold text-[#172554] mb-1">Other Tasks</h4>
          <p className="text-xs leading-relaxed text-[#334155]">
            {report.otherTasks || 'None listed.'}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] p-4">
          <h4 className="text-[11px] font-bold text-[#172554] mb-1">Next Day Plan</h4>
          <p className="text-xs leading-relaxed text-[#334155]">
            {report.nextDayPlan || 'Not specified.'}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="px-8 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#64748B]">
        <span>{orgName} · Team Performance Record</span>
        <span className="font-mono tabular-nums">1600px Export · {tz}</span>
      </div>
    </div>
  );
}

export function ReportCardPngExporter({
  report,
  member,
  settings,
  onPngSaved,
  getSignedPngUrl,
  autoGenerate = false,
}: {
  report: DailyReport;
  member: Profile;
  settings?: WorkspaceSettings;
  onPngSaved?: (dataUrl: string) => Promise<void> | void;
  getSignedPngUrl?: (pngPath: string) => Promise<string | null>;
  autoGenerate?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUrl, setLastUrl] = useState<string | null>(null);
  const [hasSavedPng, setHasSavedPng] = useState<boolean>(Boolean(report.pngPath));

  React.useEffect(() => {
    setHasSavedPng(Boolean(report.pngPath));
    if (report.pngPath && getSignedPngUrl) {
      void getSignedPngUrl(report.pngPath).then((signed) => {
        if (signed) setLastUrl(signed);
      });
    }
  }, [report.pngPath, getSignedPngUrl]);

  const generatePng = useCallback(async (): Promise<string | null> => {
    if (!cardRef.current) return null;
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2, // 800px × 2 = 1600px wide crisp PNG
        backgroundColor: '#FFFFFF',
        cacheBust: true,
      });
      setLastUrl(dataUrl);
      await onPngSaved?.(dataUrl);
      setHasSavedPng(true);
      return dataUrl;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not render or upload PNG image.';
      setError(`PNG export issue (${message}). Your report data remains safely saved.`);
      return null;
    } finally {
      setBusy(false);
    }
  }, [onPngSaved]);

  React.useEffect(() => {
    if (autoGenerate && !report.pngPath) {
      void generatePng();
    }
  }, [autoGenerate, report.pngPath, generatePng]);

  const handleDownload = async () => {
    let url = lastUrl;
    if (!url && report.pngPath && getSignedPngUrl) {
      url = await getSignedPngUrl(report.pngPath);
      if (url) setLastUrl(url);
    }
    if (!url) {
      url = await generatePng();
    }
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `${report.reportCode}.png`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          {hasSavedPng || lastUrl ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              <span>PNG card ready (1600px wide · private storage)</span>
            </>
          ) : (
            <span>Click Generate or Download to render the 1600px PNG card.</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={generatePng} disabled={busy}>
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            {busy ? 'Generating...' : 'Regenerate PNG'}
          </Button>
          <Button variant="primary" size="sm" onClick={handleDownload} disabled={busy}>
            <Download className="w-3.5 h-3.5" />
            Download PNG
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-xs text-[#7F1D1D]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Responsive Preview Wrapper */}
      <div className="overflow-x-auto pb-2 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-4 flex justify-start xl:justify-center">
        <div className="shrink-0 shadow-sm rounded-2xl overflow-hidden">
          <ReportCardVisual report={report} member={member} settings={settings} cardRef={cardRef} />
        </div>
      </div>
    </div>
  );
}
