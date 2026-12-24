import React, { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getEffectiveReportFields } from '../../types';
import { getTodayKarachi } from '../../utils/date';
import { getEffectiveTargetsForMember, getWeightMap } from '../../utils/scoring';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function TargetsPage() {
  const { data, saveDailyTarget, saveAllDailyTargets, saveScoringWeights } = useApp();
  const [tab, setTab] = useState<'targets' | 'weights'>('targets');

  const fields = useMemo(() => getEffectiveReportFields(data.settings), [data.settings]);
  const visibleFields = useMemo(() => fields.filter((f) => !f.hidden), [fields]);

  const members = useMemo(
    () => data.profiles.filter((p) => p.role === 'member'),
    [data.profiles]
  );

  const [selectedMember, setSelectedMember] = useState<string>(members[0]?.id ?? '');
  const [effectiveDate, setEffectiveDate] = useState<string>(() =>
    getTodayKarachi(new Date(), data.settings.timezone)
  );
  const [targetEdits, setTargetEdits] = useState<Record<string, string>>({});
  const [weightEdits, setWeightEdits] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!selectedMember && members.length > 0) {
      setSelectedMember(members[0].id);
    }
  }, [members, selectedMember]);

  useEffect(() => {
    const map = getWeightMap(data.weights, fields);
    const out: Record<string, string> = {};
    for (const f of fields) {
      out[f.key] = String(map[f.key] ?? f.defaultWeight);
    }
    setWeightEdits(out);
  }, [data.weights, fields]);

  const currentTargets = useMemo(
    () =>
      selectedMember
        ? getEffectiveTargetsForMember(selectedMember, effectiveDate, data.targets, fields)
        : null,
    [selectedMember, effectiveDate, data.targets, fields]
  );

  const handleSaveTargetRow = async (activityType: string) => {
    if (!selectedMember || !currentTargets) return;
    const raw = targetEdits[activityType] ?? String(currentTargets[activityType] ?? 0);
    const parsed = Math.max(0, Math.floor(Number(raw) || 0));
    setBusy(true);
    await saveDailyTarget(selectedMember, activityType, parsed, effectiveDate);
    setBusy(false);
  };

  const handleSaveAllTargets = async () => {
    if (!selectedMember || !currentTargets) return;
    setBusy(true);
    const payload = visibleFields.map((meta) => ({
      activityType: meta.key,
      targetCount: Math.max(
        0,
        Math.floor(Number(targetEdits[meta.key] ?? currentTargets[meta.key] ?? meta.defaultTarget) || 0)
      ),
    }));
    await saveAllDailyTargets(selectedMember, payload, effectiveDate);
    setTargetEdits({});
    setBusy(false);
  };

  const handleSaveWeights = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const next = fields.map((m) => ({
      activityType: m.key,
      weight: Math.max(0, Number(weightEdits[m.key]) || 0),
    }));
    await saveScoringWeights(next);
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          Completion formula: done ÷ target × 100. Scoring weights drive the team leaderboard.
        </p>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('targets')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'targets' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Daily Targets
          </button>
          <button
            type="button"
            onClick={() => setTab('weights')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'weights' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Scoring Weights
          </button>
        </div>
      </div>

      {tab === 'targets' ? (
        <Card className="p-6 flex flex-col gap-5">
          {members.length === 0 ? (
            <p className="text-sm text-[#64748B]">Invite at least one team member to configure daily targets.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 min-w-[260px]">
                  <div>
                    <label htmlFor="tgt-member" className="block text-xs font-semibold text-[#1E293B] mb-1">
                      Member
                    </label>
                    <select
                      id="tgt-member"
                      value={selectedMember}
                      onChange={(e) => {
                        setSelectedMember(e.target.value);
                        setTargetEdits({});
                      }}
                      className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
                    >
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tgt-date" className="block text-xs font-semibold text-[#1E293B] mb-1">
                      Effective Date
                    </label>
                    <input
                      id="tgt-date"
                      type="date"
                      value={effectiveDate}
                      onChange={(e) => {
                        setEffectiveDate(e.target.value);
                        setTargetEdits({});
                      }}
                      className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm font-mono focus:border-[#2563EB] outline-none"
                    />
                  </div>
                </div>
                <Button onClick={() => void handleSaveAllTargets()} disabled={busy}>
                  <Save className="w-4 h-4" />
                  {busy ? 'Saving...' : 'Save All Targets'}
                </Button>
              </div>

              <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2.5 px-4">Group</th>
                      <th className="py-2.5 px-4">Activity</th>
                      <th className="py-2.5 px-4 text-right">Daily Target</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-sm">
                    {visibleFields.map((meta) => {
                      const val =
                        targetEdits[meta.key] ??
                        String(currentTargets?.[meta.key] ?? meta.defaultTarget);
                      return (
                        <tr key={meta.key}>
                          <td className="py-2.5 px-4 text-xs text-[#64748B]">{meta.group}</td>
                          <td className="py-2.5 px-4 font-medium text-[#1E293B]">
                            {meta.label}
                            {meta.isCustom ? (
                              <span className="ml-2 text-[10px] font-semibold text-[#2563EB]">Custom</span>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={val}
                              aria-label={`${meta.label} target`}
                              onChange={(e) =>
                                setTargetEdits((prev) => ({ ...prev, [meta.key]: e.target.value }))
                              }
                              className="w-24 h-9 px-2 text-right font-mono text-sm border border-[#E2E8F0] rounded-md focus:border-[#2563EB] outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => void handleSaveTargetRow(meta.key)}
                            >
                              Save
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>
      ) : (
        <Card className="p-6">
          <form onSubmit={handleSaveWeights} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {fields.map((meta) => (
                <div key={meta.key} className="rounded-lg border border-[#E2E8F0] p-3.5 bg-[#F8FAFC]">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`wt-${meta.key}`} className="block text-xs font-semibold text-[#172554]">
                      {meta.label}
                    </label>
                    {meta.hidden ? (
                      <span className="text-[10px] text-[#64748B]">Hidden</span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-[#64748B] mb-2">{meta.group}</p>
                  <input
                    id={`wt-${meta.key}`}
                    type="number"
                    min="0"
                    step="0.1"
                    value={weightEdits[meta.key] ?? String(meta.defaultWeight)}
                    onChange={(e) =>
                      setWeightEdits((prev) => ({ ...prev, [meta.key]: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-md border border-[#E2E8F0] bg-white font-mono text-sm font-semibold tabular-nums focus:border-[#2563EB] outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving...' : 'Save Scoring Weights'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

