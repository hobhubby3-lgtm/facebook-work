import React, { useState } from 'react';
import { Eye, Pencil, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMemberCode, type Profile, type UserRole } from '../../types';
import { formatDisplayDate } from '../../utils/date';
import { UserStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';

export function TeamMembersPage() {
  const { data, currentUser, inviteMember, setMemberStatus, updateMemberDetailsAdmin, navigate } = useApp();
  const [inviteOpen, setInviteOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('Content Team Member');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Edit member modal
  const [editing, setEditing] = useState<Profile | null>(null);
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('member');
  const [editBusy, setEditBusy] = useState(false);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await inviteMember({ fullName, email, title, phone, role });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setFullName('');
    setEmail('');
    setTitle('Content Team Member');
    setPhone('');
    setRole('member');
    setInviteOpen(false);
  };

  const openEdit = (p: Profile) => {
    setEditing(p);
    setEditName(p.fullName);
    setEditTitle(p.title);
    setEditPhone(p.phone);
    setEditRole(p.role);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setEditBusy(true);
    await updateMemberDetailsAdmin(editing.id, {
      fullName: editName,
      title: editTitle,
      phone: editPhone,
      role: editing.id === currentUser?.id ? undefined : editRole,
    });
    setEditBusy(false);
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B] tabular-nums">
          {data.profiles.length} total accounts · {data.profiles.filter((p) => p.status === 'active').length} active
        </p>
        <Button onClick={() => setInviteOpen(true)}>
          <UserPlus className="w-4 h-4" />
          Invite Member
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Member ID</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Reports</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {data.profiles.map((p) => {
                const count = data.reports.filter((r) => r.memberId === p.id).length;
                return (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.fullName} photo={p.profilePhoto} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#172554] truncate">{p.fullName}</p>
                          <p className="text-xs text-[#64748B] truncate">{p.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569]">
                      {formatMemberCode(p.memberNo)}
                    </td>
                    <td className="py-3 px-4 capitalize text-[#475569]">{p.role}</td>
                    <td className="py-3 px-4">
                      <UserStatusBadge status={p.status} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#172554]">
                      {count}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748B]">
                      {formatDisplayDate(p.createdAt.slice(0, 10))}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(p)}
                          aria-label={`Edit ${p.fullName}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate('member-details', { memberId: p.id })}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </Button>
                        {p.id !== currentUser?.id ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setMemberStatus(p.id, p.status === 'active' ? 'inactive' : 'active')
                            }
                          >
                            {p.status === 'active' ? 'Deactivate' : 'Activate'}
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        subtitle="Sends a real invite email via Supabase Auth. Public sign-ups remain disabled."
      >
        <form onSubmit={handleInvite} className="flex flex-col gap-4">
          {error ? (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <label htmlFor="inv-name" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Full Name
            </label>
            <input
              id="inv-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label htmlFor="inv-email" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Work Email
            </label>
            <input
              id="inv-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-title" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Title
              </label>
              <input
                id="inv-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="inv-role" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Role
              </label>
              <select
                id="inv-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="inv-phone" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Phone (optional)
            </label>
            <input
              id="inv-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <p className="text-[11px] text-[#64748B]">
            The invited member will receive an email link to set their own password on first sign-in.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setInviteOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Sending...' : 'Send Invite'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Member"
        subtitle={editing ? `${editing.email} · Changes are enforced by PostgreSQL RLS and logged in Audit Log.` : undefined}
      >
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="ed-name" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Full Name
            </label>
            <input
              id="ed-name"
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-title" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Role Title
              </label>
              <input
                id="ed-title"
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="ed-role" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Access Role
              </label>
              <select
                id="ed-role"
                value={editRole}
                disabled={editing?.id === currentUser?.id}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white disabled:opacity-60 focus:border-[#2563EB] outline-none"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ed-phone" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Phone
            </label>
            <input
              id="ed-phone"
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditing(null)} disabled={editBusy}>
              Cancel
            </Button>
            <Button type="submit" disabled={editBusy}>
              {editBusy ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

