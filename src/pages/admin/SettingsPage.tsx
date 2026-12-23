import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function SettingsPage() {
  const { data, updateSettings } = useApp();
  const [maxImageMb, setMaxImageMb] = useState(String(data.settings.maxImageMb));
  const [maxVideoMb, setMaxVideoMb] = useState(String(data.settings.maxVideoMb));
  const [maxBackdateDays, setMaxBackdateDays] = useState(String(data.settings.maxBackdateDays));
  const [allowEditWhileSubmitted, setAllowEditWhileSubmitted] = useState(
    data.settings.allowEditWhileSubmitted
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMaxImageMb(String(data.settings.maxImageMb));
    setMaxVideoMb(String(data.settings.maxVideoMb));
    setMaxBackdateDays(String(data.settings.maxBackdateDays));
    setAllowEditWhileSubmitted(data.settings.allowEditWhileSubmitted);
  }, [data.settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await updateSettings({
      maxImageMb: Math.max(1, Math.min(25, Number(maxImageMb) || 5)),
      maxVideoMb: Math.max(5, Math.min(500, Number(maxVideoMb) || 50)),
      maxBackdateDays: Math.max(0, Math.min(365, Math.floor(Number(maxBackdateDays) || 0))),
      allowEditWhileSubmitted,
    });
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-[#172554] mb-1">Workspace Policy</h2>
        <p className="text-xs text-[#64748B] mb-5">
          Brand: {data.settings.organizationName} · {data.settings.tagline} · Timezone: {data.settings.timezone}
        </p>

        <form onSubmit={handleSave} className="flex flex-col gap-4">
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
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving...' : 'Save Workspace Settings'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-[#172554]">Data & Access Controls</h2>
          <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
            Workspace records are stored in Supabase PostgreSQL with Row Level Security enabled on
            every table. Proof files, avatars, and 1600px PNG report cards are stored in private
            Storage buckets scoped to each member folder and served via short-lived signed URLs.
          </p>
        </div>
      </Card>
    </div>
  );
}
