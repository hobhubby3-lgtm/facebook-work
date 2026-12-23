import React, { useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMemberCode } from '../../types';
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

  const member = selectedMemberId ? profilesById[selectedMemberId] : null;
  const [fullName, setFullName] = useState(member?.fullName ?? '');
  const [title, setTitle] = useState(member?.title ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');

  if (!member) {
    return (
      <EmptyState
        icon={<Users className="w-5 h-5" />}
        title="No member selected"
        description="Select a team member from Team Members to inspect their details and report history."
        actionLabel="Go to Team Members"
        onAction={() => navigate('team-members')}
      />
    );
  }

  const mReports = visibleReports.filter((r) => r.memberId === member.id);
  const submitted = mReports.filter((r) => r.status !== 'draft');
  const agg = aggregateCounts(submitted);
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
        Back to Team Members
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
        <StatCard label="Total Outputs" value={sumTotalOutputs(agg)} />
        <StatCard label="Weighted Score" value={calculateWeightedScore(agg, data.weights)} tone="primary" />
        <StatCard label="Avg Target Completion" value={`${avgTarget}%`} />
      </div>

      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-[#172554] mb-4">Edit Member Profile</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMemberDetailsAdmin(member.id, { fullName, title, phone });
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">Full Name</label>
            <input
              type="text"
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
            <Button type="submit" className="self-end">Save</Button>
          </div>
        </form>
      </Card>

      <div>
        <h3 className="font-display text-base font-bold text-[#172554] mb-3">Member Report History</h3>
        <ReportTable
          reports={mReports}
          profilesById={profilesById}
          viewerRole="admin"
          onView={(r) => navigate('report-details', { reportId: r.id })}
          onReview={(r) => navigate('report-review', { reportId: r.id })}
          onPreviewPng={(r) => navigate('report-preview', { reportId: r.id })}
        />
      </div>
    </div>
  );
}
