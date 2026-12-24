import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  Facebook,
  FolderKanban,
  History,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Target,
  Trash2,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ACTIVITY_GROUPS,
  getDefaultReportFields,
  getEffectiveReportFields,
  type ActivityGroup,
  type ReportFormField,
} from '../../types';
import { COMMON_TIMEZONES } from '../../utils/date';
import { isSafeHttpUrl } from '../../utils/validation';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

function toFieldKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

export function SettingsPage() {
  const { data, updateSettings, uploadBrandLogo, navigate, toast } = useApp();

  // Brand & Localization
  const [organizationName, setOrganizationName] = useState(data.settings.organizationName);
  const [tagline, setTagline] = useState(data.settings.tagline);
  const [logoUrl, setLogoUrl] = useState(data.settings.logoUrl || '');
  const [logoPath, setLogoPath] = useState<string | null>(data.settings.logoPath ?? null);
  const [timezone, setTimezone] = useState(data.settings.timezone || 'Asia/Karachi');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  // Upload & Editing Policy
  const [maxImageMb, setMaxImageMb] = useState(String(data.settings.maxImageMb));
  const [maxVideoMb, setMaxVideoMb] = useState(String(data.settings.maxVideoMb));
  const [maxBackdateDays, setMaxBackdateDays] = useState(String(data.settings.maxBackdateDays));
  const [allowEditWhileSubmitted, setAllowEditWhileSubmitted] = useState(
    data.settings.allowEditWhileSubmitted
  );

  // Report Form Fields
  const [fields, setFields] = useState<ReportFormField[]>(() =>
    getEffectiveReportFields(data.settings)
  );
  const [newLabel, setNewLabel] = useState('');
  const [newShortLabel, setNewShortLabel] = useState('');
  const [newGroup, setNewGroup] = useState<ActivityGroup>('Posts');
  const [newTarget, setNewTarget] = useState('1');
  const [newWeight, setNewWeight] = useState('1');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const [busyBrand, setBusyBrand] = useState(false);
  const [busyPolicy, setBusyPolicy] = useState(false);
  const [busyFields, setBusyFields] = useState(false);

  useEffect(() => {
    setOrganizationName(data.settings.organizationName);
    setTagline(data.settings.tagline);
    setLogoUrl(data.settings.logoUrl || '');
    setLogoPath(data.settings.logoPath ?? null);
    setTimezone(data.settings.timezone || 'Asia/Karachi');
    setMaxImageMb(String(data.settings.maxImageMb));
    setMaxVideoMb(String(data.settings.maxVideoMb));
    setMaxBackdateDays(String(data.settings.maxBackdateDays));
    setAllowEditWhileSubmitted(data.settings.allowEditWhileSubmitted);
    setFields(getEffectiveReportFields(data.settings));
  }, [data.settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setLogoError('Upload a PNG, JPEG, or WebP logo image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo image must be 2 MB or smaller.');
      return;
    }

    setUploadingLogo(true);
    const res = await uploadBrandLogo(file);
    setUploadingLogo(false);
    if (!res.ok) {
      setLogoError(res.error);
      return;
    }
    setLogoUrl(res.publicUrl);
    setLogoPath(res.filePath);
    await updateSettings({ logoUrl: res.publicUrl, logoPath: res.filePath });
  };

  const handleClearLogo = async () => {
    setLogoError(null);
    setLogoUrl('');
    setLogoPath(null);
    await updateSettings({ logoUrl: '', logoPath: null });
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogoError(null);
    const trimmedName = organizationName.trim();
    if (!trimmedName) {
      setLogoError('App name cannot be empty.');
      return;
    }
    const trimmedLogo = logoUrl.trim();
    if (trimmedLogo && !isSafeHttpUrl(trimmedLogo)) {
      setLogoError('Logo URL must start with https:// or http://.');
      return;
    }
    setBusyBrand(true);
    await updateSettings({
      organizationName: trimmedName,
      tagline: tagline.trim() || 'CREATE • TRACK • GROW',
      logoUrl: trimmedLogo,
      logoPath: trimmedLogo ? logoPath : null,
      timezone,
    });
    setBusyBrand(false);
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyPolicy(true);
    await updateSettings({
      maxImageMb: Math.max(1, Math.min(25, Number(maxImageMb) || 5)),
      maxVideoMb: Math.max(5, Math.min(500, Number(maxVideoMb) || 50)),
      maxBackdateDays: Math.max(0, Math.min(365, Math.floor(Number(maxBackdateDays) || 0))),
      allowEditWhileSubmitted,
    });
    setBusyPolicy(false);
  };

  const updateField = (key: string, patch: Partial<ReportFormField>) => {
    setFields((prev) => prev.map((f) => (f.key === key ? { ...f, ...patch } : f)));
  };

  const handleAddField = () => {
    setFieldError(null);
    const label = newLabel.trim();
    if (label.length < 2) {
      setFieldError('Enter a field label (at least 2 characters).');
      return;
    }
    let key = toFieldKey(label);
    if (!key) {
      setFieldError('Field label must include letters or numbers.');
      return;
    }
    if (fields.some((f) => f.key === key)) {
      key = `${key}_${fields.length + 1}`;
    }
    const targetNum = Number(newTarget);
    const weightNum = Number(newWeight);
    const created: ReportFormField = {
      key,
      label,
      shortLabel: newShortLabel.trim() || label.slice(0, 18),
      group: newGroup,
      defaultTarget: Number.isFinite(targetNum) ? Math.max(0, Math.floor(targetNum)) : 0,
      defaultWeight: Number.isFinite(weightNum) ? Math.max(0, weightNum) : 1,
      hidden: false,
      isCustom: true,
    };
    setFields((prev) => [...prev, created]);
    setNewLabel('');
    setNewShortLabel('');
    setNewTarget('1');
    setNewWeight('1');
  };

  const handleDeleteCustomField = (key: string) => {
    setFields((prev) => prev.filter((f) => !(f.key === key && f.isCustom)));
  };

  const handleResetFields = () => {
    setFieldError(null);
    setFields(getDefaultReportFields());
    toast('Loaded default report fields.', 'info', 'Click Save Report Fields to apply.');
  };

  const handleSaveFields = async () => {
    setFieldError(null);
    const visibleCount = fields.filter((f) => !f.hidden).length;
    if (visibleCount === 0) {
      setFieldError('Keep at least one report field visible.');
      return;
    }
    const normalized = fields.map((f) => ({
      ...f,
      label: f.label.trim() || f.key,
      shortLabel: f.shortLabel.trim() || f.label.trim() || f.key,
      defaultTarget: Number.isFinite(Number(f.defaultTarget)) ? Math.max(0, Math.floor(Number(f.defaultTarget))) : 0,
      defaultWeight: Number.isFinite(Number(f.defaultWeight)) ? Math.max(0, Number(f.defaultWeight)) : 1,
    }));
    setBusyFields(true);
    await updateSettings({ reportFormFields: normalized });
    setBusyFields(false);
  };

  const tzOptions = COMMON_TIMEZONES.includes(timezone)
    ? COMMON_TIMEZONES
    : [timezone, ...COMMON_TIMEZONES];

  const brandInitials = (organizationName || 'IF')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      {/* Compact Admin Control Center Shortcuts */}
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2563EB]">
            Workspace configuration
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-[#172554]">
            Settings & Control Center
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Configure branding, timezone, upload rules, and daily report form fields. Every save is recorded in the PostgreSQL audit log.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { route: 'admin-dashboard' as const, title: 'Overview', icon: Activity },
            { route: 'team-members' as const, title: 'Team', icon: Users },
            { route: 'admin-reports' as const, title: 'Reports', icon: ClipboardList },
            { route: 'daily-targets' as const, title: 'Targets', icon: Target },
            { route: 'portfolio-management' as const, title: 'Portfolios', icon: FolderKanban },
            { route: 'performance-analytics' as const, title: 'Analytics', icon: BarChart3 },
            { route: 'leaderboard' as const, title: 'Leaderboard', icon: Trophy },
            { route: 'exports' as const, title: 'Exports', icon: Download },
            { route: 'facebook-integration' as const, title: 'FB Pages', icon: Facebook },
            { route: 'audit-log' as const, title: 'Audit Log', icon: History },
          ].map(({ route, title, icon: Icon }) => (
            <button
              key={route}
              type="button"
              onClick={() => navigate(route)}
              className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left transition hover:border-blue-200 hover:bg-blue-50/40 cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold text-[#172554] truncate">{title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 1. Branding & Timezone */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-display text-lg font-bold text-[#172554]">Branding & Timezone</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Displayed across the sidebar, login screen, PNG report cards, and daily report date checks.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('audit-log')}>
            <History className="w-3.5 h-3.5" />
            View Audit Log
          </Button>
        </div>

        <form onSubmit={handleSaveBrand} className="flex flex-col gap-5">
          {logoError ? (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              {logoError}
            </p>
          ) : null}

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            {logoUrl && isSafeHttpUrl(logoUrl) ? (
              <img
                src={logoUrl}
                alt={organizationName || 'Workspace logo'}
                className="w-14 h-14 rounded-xl object-cover border border-[#E2E8F0] bg-white shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-[#2563EB] text-white flex items-center justify-center font-display text-lg font-extrabold shrink-0">
                {brandInitials || 'IF'}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#172554]">Workspace Logo</p>
              <p className="text-xs text-[#64748B] mt-0.5">
                PNG, JPEG, or WebP up to 2 MB. Stored in the Supabase <span className="font-mono">brand</span> bucket.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <label className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1E293B] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingLogo}
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
                {logoUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleClearLogo()}
                    className="text-[#64748B] hover:text-[#DC2626]"
                  >
                    Remove Logo
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-org-name" className="block text-xs font-semibold text-[#1E293B] mb-1">
                App Name
              </label>
              <input
                id="set-org-name"
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="INSPIRE FACEBOOK"
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="set-tagline" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Tagline
              </label>
              <input
                id="set-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="CREATE • TRACK • GROW"
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="set-logo-url" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Logo URL (optional)
              </label>
              <div className="relative">
                <ImageIcon className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="set-logo-url"
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="set-timezone" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Workspace Timezone
              </label>
              <select
                id="set-timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm font-mono focus:border-[#2563EB] outline-none"
              >
                {tzOptions.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={busyBrand || uploadingLogo}>
              {busyBrand ? 'Saving...' : 'Save Branding & Timezone'}
            </Button>
          </div>
        </form>
      </Card>

      {/* 2. Upload & Editing Policy */}
      <Card className="p-6">
        <h3 className="font-display text-lg font-bold text-[#172554] mb-1">Upload & Report Policy</h3>
        <p className="text-xs text-[#64748B] mb-5">
          Controls proof attachment size limits and backdating rules enforced on report submission.
        </p>

        <form onSubmit={handleSavePolicy} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="set-img" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Max Image Upload (MB)
              </label>
              <input
                id="set-img"
                type="number"
                min="1"
                max="25"
                value={maxImageMb}
                onChange={(e) => setMaxImageMb(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] font-mono text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="set-vid" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Max Video Upload (MB)
              </label>
              <input
                id="set-vid"
                type="number"
                min="5"
                max="500"
                value={maxVideoMb}
                onChange={(e) => setMaxVideoMb(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] font-mono text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="set-back" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Max Backdate Days (0 = no limit)
              </label>
              <input
                id="set-back"
                type="number"
                min="0"
                max="365"
                value={maxBackdateDays}
                onChange={(e) => setMaxBackdateDays(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] font-mono text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] cursor-pointer">
            <input
              type="checkbox"
              checked={allowEditWhileSubmitted}
              onChange={(e) => setAllowEditWhileSubmitted(e.target.checked)}
              className="mt-1 accent-[#2563EB]"
            />
            <div>
              <p className="text-sm font-semibold text-[#1E293B]">
                Allow members to edit submitted reports before review starts
              </p>
              <p className="text-xs text-[#64748B]">
                Reports marked Under Review or Approved remain locked in PostgreSQL regardless of this toggle.
              </p>
            </div>
          </label>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={busyPolicy}>
              {busyPolicy ? 'Saving...' : 'Save Policy'}
            </Button>
          </div>
        </form>
      </Card>

      {/* 3. Report Form Fields Manager */}
      <Card className="p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#172554]">Report Form Fields</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Rename labels, change groups or defaults, hide fields from the daily form, or add custom metrics. Changes apply immediately to daily reports, reviews, PNG cards, and CSV exports.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleResetFields} disabled={busyFields}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </Button>
            <Button size="sm" onClick={() => void handleSaveFields()} disabled={busyFields}>
              {busyFields ? 'Saving...' : 'Save Report Fields'}
            </Button>
          </div>
        </div>

        {fieldError ? (
          <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
            {fieldError}
          </p>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                <th className="py-2.5 px-3">Field Key</th>
                <th className="py-2.5 px-3">Label</th>
                <th className="py-2.5 px-3">Short Label</th>
                <th className="py-2.5 px-3">Group</th>
                <th className="py-2.5 px-3 w-24">Target</th>
                <th className="py-2.5 px-3 w-24">Weight</th>
                <th className="py-2.5 px-3 text-right w-32">Visibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {fields.map((field) => (
                <tr
                  key={field.key}
                  className={field.hidden ? 'bg-slate-50/70 opacity-70' : 'bg-white'}
                >
                  <td className="py-2 px-3 font-mono text-xs text-[#64748B]">
                    {field.key}
                    {field.isCustom ? (
                      <span className="block text-[10px] font-sans font-semibold text-[#2563EB]">
                        Custom
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      aria-label={`Label for ${field.key}`}
                      value={field.label}
                      onChange={(e) => updateField(field.key, { label: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#1E293B] bg-white focus:border-[#2563EB] outline-none"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      aria-label={`Short label for ${field.key}`}
                      value={field.shortLabel}
                      onChange={(e) => updateField(field.key, { shortLabel: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] text-xs text-[#1E293B] bg-white focus:border-[#2563EB] outline-none"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <select
                      aria-label={`Group for ${field.key}`}
                      value={field.group}
                      onChange={(e) =>
                        updateField(field.key, { group: e.target.value as ActivityGroup })
                      }
                      className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#1E293B] focus:border-[#2563EB] outline-none"
                    >
                      {ACTIVITY_GROUPS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      aria-label={`Default target for ${field.key}`}
                      value={field.defaultTarget}
                      onChange={(e) =>
                        updateField(field.key, { defaultTarget: Number(e.target.value) })
                      }
                      className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] font-mono text-xs tabular-nums bg-white focus:border-[#2563EB] outline-none"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      aria-label={`Default weight for ${field.key}`}
                      value={field.defaultWeight}
                      onChange={(e) =>
                        updateField(field.key, { defaultWeight: Number(e.target.value) })
                      }
                      className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] font-mono text-xs tabular-nums bg-white focus:border-[#2563EB] outline-none"
                    />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateField(field.key, { hidden: !field.hidden })}
                        aria-label={field.hidden ? `Show ${field.label}` : `Hide ${field.label}`}
                        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          field.hidden
                            ? 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#172554]'
                            : 'border-blue-200 bg-[#EFF6FF] text-[#2563EB] hover:bg-blue-100/70'
                        }`}
                      >
                        {field.hidden ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            Hidden
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            Shown
                          </>
                        )}
                      </button>
                      {field.isCustom ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomField(field.key)}
                          aria-label={`Delete custom field ${field.label}`}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Custom Field Bar */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col gap-3">
          <p className="text-xs font-bold text-[#172554]">Add Custom Report Field</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
            <div className="lg:col-span-2">
              <label htmlFor="new-field-label" className="block text-[11px] font-semibold text-[#64748B] mb-1">
                Field Label
              </label>
              <input
                id="new-field-label"
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Live Streams Hosted"
                className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-field-short" className="block text-[11px] font-semibold text-[#64748B] mb-1">
                Short Label
              </label>
              <input
                id="new-field-short"
                type="text"
                value={newShortLabel}
                onChange={(e) => setNewShortLabel(e.target.value)}
                placeholder="e.g. Live Streams"
                className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-field-group" className="block text-[11px] font-semibold text-[#64748B] mb-1">
                Group
              </label>
              <select
                id="new-field-group"
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value as ActivityGroup)}
                className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] bg-white text-xs focus:border-[#2563EB] outline-none"
              >
                {ACTIVITY_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label htmlFor="new-field-target" className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Target
                </label>
                <input
                  id="new-field-target"
                  type="number"
                  min="0"
                  step="1"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] bg-white font-mono text-xs outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-field-weight" className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Weight
                </label>
                <input
                  id="new-field-weight"
                  type="number"
                  min="0"
                  step="0.1"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] bg-white font-mono text-xs outline-none"
                />
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleAddField} className="h-9">
              <Plus className="w-3.5 h-3.5" />
              Add Field
            </Button>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Remember to click <strong>Save Report Fields</strong> above after adding, renaming, hiding, or deleting fields.
          </p>
        </div>
      </Card>

      {/* Security Note */}
      <Card className="p-6 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-base font-bold text-[#172554]">Database-Enforced Access Controls</h3>
          <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
            Admin-only operations (workspace settings, announcements, targets, weights, member roles, report reviews, and audit logs) are enforced directly by Supabase PostgreSQL Row Level Security policies and triggers using <span className="font-mono">public.is_admin()</span>, not only by hiding UI menus.
          </p>
        </div>
      </Card>
    </div>
  );
}
