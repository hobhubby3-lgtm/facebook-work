import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMemberCode, getEffectiveReportFields, type UserRole } from '../../types';
import { aggregateCounts, calculateWeightedScore, sumTotalOutputs } from '../../utils/scoring';
import { UserStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, Card, StatCard } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ReportTable } from '../../components/reports/ReportTable';

export function MemberDetailsPage() {
  const {
    data,
    selectedMemberId,
    profilesById,
    visibleReports,
    setMemberStatus,
    updateMemberDetailsAdmin,
    navigate,
    currentUser,
  } = useApp();

  const fields = useMemo(() => getEffectiveReportFields(data.settings).filter((f) => !f.hidden), [data.settings]);
  const member = selectedMemberId ? profilesById[selectedMemberId] : null;
  const [fullName, setFullName] = useState(member?.fullName ?? '');
  const [title, setTitle] = useState(member?.title ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [role, setRole] = useState<UserRole>(member?.role ?? 'member');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(member?.fullName ?? '');
    setTitle(member?.title ?? '');
    setPhone(member?.phone ?? '');
    setRole(member?.role ?? 'member');
  }, [member]);

  if (!member) {
    return (
      <EmptyState
        icon={<Users className="w-5 h-5" />}
        title="No member selected"
        description="Select a team member from Team to inspect their details and report history."
        actionLabel="Go to Team"
        onAction={() => navigate('team-members')}
      />
    );
  }

  const mReports = visibleReports.filter((r) => r.memberId === member.id);
  const submitted = mReports.filter((r) => r.status !== 'draft');
  const agg = aggregateCounts(submitted, fields);
  const avgTarget =
    submitted.length > 0
      ? Math.round((submitted.reduce((s, r) => s + r.targetCompletion, 0) / submitted.length) * 10) / 10
      : 0;

  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={() => navigate('team-members')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748B] hover:text-[#172554] w-fit cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Team
      </button>

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={member.fullName} photo={member.profilePhoto} size="lg" />
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-[#172554]">{member.fullName}</h2>
              <UserStatusBadge status={member.status} />
            </div>
            <p className="text-xs font-mono text-[#64748B] mt-0.5">
              {formatMemberCode(member.memberNo)} · {member.email} · {member.role}
            </p>
          </div>
        </div>

        {member.id !== currentUser?.id ? (
          <Button
            variant={member.status === 'active' ? 'outline' : 'success'}
            onClick={() =>
              setMemberStatus(member.id, member.status === 'active' ? 'inactive' : 'active')
            }
          >
            {member.status === 'active' ? 'Deactivate Account' : 'Activate Account'}
          </Button>
        ) : null}
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Submitted Reports" value={submitted.length} sublabel={`${submitted.filter((r) => r.status === 'approved').length} approved`} />
        <StatCard label="Total Outputs" value={sumTotalOutputs(agg, fields)} />
        <StatCard label="Weighted Score" value={calculateWeightedScore(agg, data.weights, fields)} tone="primary" />
        <StatCard label="Avg Target Completion" value={`${avgTarget}%`} />
      </div>

      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-[#172554] mb-4">Edit Member Profile</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            await updateMemberDetailsAdmin(member.id, {
              fullName,
              title,
              phone,
              role: member.id === currentUser?.id ? undefined : role,
            });
            setSaving(false);
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">Role Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">Access Role</label>
            <select
              value={role}
              disabled={member.id === currentUser?.id}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white disabled:opacity-60 focus:border-[#2563EB] outline-none"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <Button type="submit" className="self-end" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Card>

      <div>
        <h3 className="font-display text-base font-bold text-[#172554] mb-3">Member Report History</h3>
        <ReportTable
          reports={mReports}
          profilesById={profilesById}
          viewerRole="admin"
          fields={fields}
          onView={(r) => navigate('report-details', { reportId: r.id })}
          onReview={(r) => navigate('report-review', { reportId: r.id })}
          onPreviewPng={(r) => navigate('report-preview', { reportId: r.id })}
        />
      </div>
    </div>
  );
}

