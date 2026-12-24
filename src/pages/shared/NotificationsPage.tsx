import React, { useState } from 'react';
import { Bell, CheckCheck, Megaphone, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Announcement, AnnouncementAudience, AnnouncementPriority } from '../../types';
import { formatDateTimeKarachi } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

const PRIORITY_STYLES: Record<AnnouncementPriority, string> = {
  normal: 'text-[#475569]',
  important: 'text-[#2563EB]',
  urgent: 'text-[#DC2626]',
};

export function NotificationsPage() {
  const {
    currentUser,
    data,
    visibleNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    saveAnnouncement,
    deleteAnnouncement,
    navigate,
  } = useApp();

  const isAdmin = currentUser?.role === 'admin';
  const tz = data.settings.timezone;
  const [tab, setTab] = useState<'announcements' | 'inbox'>(isAdmin ? 'announcements' : 'inbox');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('normal');
  const [targetAudience, setTargetAudience] = useState<AnnouncementAudience>('all');
  const [isPinned, setIsPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setMessage('');
    setPriority('normal');
    setTargetAudience('all');
    setIsPinned(false);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (ann: Announcement) => {
    setEditing(ann);
    setTitle(ann.title);
    setMessage(ann.message);
    setPriority(ann.priority);
    setTargetAudience(ann.targetAudience);
    setIsPinned(ann.isPinned);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await saveAnnouncement({
      id: editing?.id,
      title,
      message,
      priority,
      targetAudience,
      isPinned,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setModalOpen(false);
  };

  const handleTogglePin = async (ann: Announcement) => {
    await saveAnnouncement({
      id: ann.id,
      title: ann.title,
      message: ann.message,
      priority: ann.priority,
      targetAudience: ann.targetAudience,
      isPinned: !ann.isPinned,
    });
  };

  return (
    <div className="flex flex-col gap-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isAdmin ? (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('announcements')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                tab === 'announcements' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              Announcements ({data.announcements.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                tab === 'inbox' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              Inbox ({unreadNotificationCount})
            </button>
          </div>
        ) : (
          <p className="text-sm text-[#64748B] tabular-nums">
            {unreadNotificationCount} unread notification{unreadNotificationCount === 1 ? '' : 's'}
          </p>
        )}

        <div className="flex items-center gap-2">
          {tab === 'inbox' && unreadNotificationCount > 0 ? (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </Button>
          ) : null}
          {isAdmin && tab === 'announcements' ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4" />
              New Announcement
            </Button>
          ) : null}
        </div>
      </div>

      {/* Member view shows active/pinned announcements banner above inbox */}
      {!isAdmin && data.announcements.length > 0 ? (
        <div className="flex flex-col gap-3">
          {data.announcements.slice(0, 3).map((ann) => (
            <Card key={ann.id} className="p-4 border-blue-200 bg-[#EFF6FF]/40">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#2563EB] shrink-0" />
                <h3 className="text-sm font-bold text-[#172554]">{ann.title}</h3>
                {ann.isPinned ? <Pin className="w-3.5 h-3.5 text-[#2563EB]" /> : null}
                <span className={`ml-auto text-[11px] font-semibold uppercase ${PRIORITY_STYLES[ann.priority]}`}>
                  {ann.priority}
                </span>
              </div>
              <p className="text-sm text-[#334155] mt-1.5 whitespace-pre-line">{ann.message}</p>
              <p className="text-[11px] text-[#64748B] mt-2 font-mono">
                {formatDateTimeKarachi(ann.createdAt, tz)}
              </p>
            </Card>
          ))}
        </div>
      ) : null}

      {isAdmin && tab === 'announcements' ? (
        data.announcements.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="w-5 h-5" />}
            title="No announcements published"
            description="Publish team updates, deadlines, or policy notes. PostgreSQL automatically notifies the selected audience."
            actionLabel="New Announcement"
            onAction={openCreate}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {data.announcements.map((ann) => (
              <Card key={ann.id} className="p-5 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {ann.isPinned ? <Pin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" /> : null}
                      <h3 className="font-display text-base font-bold text-[#172554]">{ann.title}</h3>
                      <span className={`text-[11px] font-semibold uppercase ${PRIORITY_STYLES[ann.priority]}`}>
                        {ann.priority}
                      </span>
                      <span className="text-[11px] text-[#64748B] capitalize">
                        · {ann.targetAudience}
                      </span>
                    </div>
                    <p className="text-sm text-[#334155] mt-1.5 whitespace-pre-line">{ann.message}</p>
                    <p className="text-[11px] text-[#64748B] mt-2 font-mono">
                      Posted {formatDateTimeKarachi(ann.createdAt, tz)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleTogglePin(ann)}
                      title={ann.isPinned ? 'Unpin' : 'Pin'}
                      aria-label={ann.isPinned ? `Unpin ${ann.title}` : `Pin ${ann.title}`}
                    >
                      <Pin className={`w-3.5 h-3.5 ${ann.isPinned ? 'text-[#2563EB]' : ''}`} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(ann)}
                      aria-label={`Edit ${ann.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void deleteAnnouncement(ann.id)}
                      aria-label={`Delete ${ann.title}`}
                      className="text-[#64748B] hover:text-[#DC2626] hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : visibleNotifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title="You're all caught up"
          description="Notifications for submissions, admin reviews, feedback, targets, announcements, and proof items will appear here."
        />
      ) : (
        <Card className="divide-y divide-[#E2E8F0] overflow-hidden">
          {visibleNotifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                n.isRead ? 'bg-white' : 'bg-[#EFF6FF]/40'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#172554]">{n.title}</h3>
                  {!n.isRead ? (
                    <span className="text-[11px] font-semibold text-[#2563EB]">Unread</span>
                  ) : null}
                </div>
                <p className="text-sm text-[#475569] mt-1">{n.message}</p>
                <p className="text-xs text-[#64748B] mt-1.5 font-mono">
                  {n.category} · {formatDateTimeKarachi(n.createdAt, tz)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.relatedRoute ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      markNotificationRead(n.id);
                      const targetRoute =
                        String(n.relatedRoute) === 'notifications'
                          ? isAdmin
                            ? 'admin-notifications'
                            : 'member-notifications'
                          : n.relatedRoute!;
                      navigate(
                        targetRoute,
                        n.relatedId && String(n.relatedRoute) !== 'notifications'
                          ? { reportId: n.relatedId }
                          : undefined
                      );
                    }}
                  >
                    Open
                  </Button>
                ) : null}
                {!n.isRead ? (
                  <Button variant="ghost" size="sm" onClick={() => markNotificationRead(n.id)}>
                    Mark Read
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Announcement' : 'Publish Announcement'}
        subtitle="New announcements automatically notify all active users in the target audience."
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          {error ? (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <label htmlFor="ann-title" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Title
            </label>
            <input
              id="ann-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label htmlFor="ann-msg" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Message
            </label>
            <textarea
              id="ann-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none resize-y"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ann-priority" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Priority
              </label>
              <select
                id="ann-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm outline-none"
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label htmlFor="ann-aud" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Audience
              </label>
              <select
                id="ann-aud"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value as AnnouncementAudience)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm outline-none"
              >
                <option value="all">All Active Users</option>
                <option value="members">Members Only</option>
                <option value="admins">Admins Only</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="accent-[#2563EB]"
            />
            Pin this announcement to the top
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving...' : editing ? 'Save Announcement' : 'Publish'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

