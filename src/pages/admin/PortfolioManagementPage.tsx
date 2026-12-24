import React, { useState } from 'react';
import { ExternalLink, FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PortfolioItem, PortfolioStatus } from '../../types';
import { formatDisplayDate, getTodayKarachi } from '../../utils/date';
import { isSafeHttpUrl } from '../../utils/validation';
import { PortfolioStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

export function PortfolioManagementPage() {
  const { visiblePortfolio, profilesById, data, savePortfolioItem, deletePortfolioItem, toast } = useApp();
  const [memberFilter, setMemberFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PortfolioStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioItem | null>(null);

  const members = data.profiles;
  const today = getTodayKarachi(new Date(), data.settings.timezone);

  const [memberId, setMemberId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Video & Reels');
  const [videoUrl, setVideoUrl] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [completionDate, setCompletionDate] = useState(today);
  const [status, setStatus] = useState<PortfolioStatus>('published');
  const [busy, setBusy] = useState(false);

  const filtered = visiblePortfolio.filter((item) => {
    if (memberFilter !== 'all' && item.memberId !== memberFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setMemberId(members.find((m) => m.role === 'member')?.id ?? members[0]?.id ?? '');
    setProjectName('');
    setDescription('');
    setCategory('Video & Reels');
    setVideoUrl('');
    setPostUrl('');
    setSkillsText('');
    setCompletionDate(today);
    setStatus('published');
    setModalOpen(true);
  };

  const openEdit = (item: PortfolioItem) => {
    setEditing(item);
    setMemberId(item.memberId);
    setProjectName(item.projectName);
    setDescription(item.description);
    setCategory(item.category);
    setVideoUrl(item.videoUrl);
    setPostUrl(item.postUrl);
    setSkillsText(item.skills.join(', '));
    setCompletionDate(item.completionDate || today);
    setStatus(item.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (videoUrl.trim() && !isSafeHttpUrl(videoUrl)) {
      toast('Video URL must start with http:// or https://', 'error');
      return;
    }
    if (postUrl.trim() && !isSafeHttpUrl(postUrl)) {
      toast('Post URL must start with http:// or https://', 'error');
      return;
    }
    setBusy(true);
    await savePortfolioItem({
      id: editing?.id,
      memberId: editing ? editing.memberId : memberId,
      projectName,
      description,
      category,
      thumbnailUrl: editing?.thumbnailUrl ?? '',
      videoUrl: videoUrl.trim(),
      postUrl: postUrl.trim(),
      imageUrls: editing?.imageUrls ?? [],
      completionDate,
      skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      status,
    });
    setBusy(false);
    setModalOpen(false);
  };

  const handleQuickStatus = async (item: PortfolioItem, nextStatus: PortfolioStatus) => {
    await savePortfolioItem({
      id: item.id,
      memberId: item.memberId,
      projectName: item.projectName,
      description: item.description,
      category: item.category,
      thumbnailUrl: item.thumbnailUrl,
      videoUrl: item.videoUrl,
      postUrl: item.postUrl,
      imageUrls: item.imageUrls,
      completionDate: item.completionDate,
      skills: item.skills,
      status: nextStatus,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          View, add, edit, feature, publish, or remove portfolio items across the entire team.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            aria-label="Filter portfolios by member"
            className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#1E293B] focus:border-[#2563EB] outline-none"
          >
            <option value="all">All Members</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PortfolioStatus)}
            aria-label="Filter portfolios by status"
            className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#1E293B] focus:border-[#2563EB] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="featured">Featured</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Item
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-5 h-5" />}
          title="No portfolio items yet"
          description="Add a portfolio item for any team member or wait for members to publish case studies."
          actionLabel="Add Portfolio Item"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const member = profilesById[item.memberId];
            return (
              <Card key={item.id} className="p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {member ? <Avatar name={member.fullName} photo={member.profilePhoto} size="sm" /> : null}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#172554] truncate">
                        {member?.fullName ?? 'Unknown'}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {item.category} · {formatDisplayDate(item.completionDate)}
                      </p>
                    </div>
                  </div>
                  <PortfolioStatusBadge status={item.status} />
                </div>

                <h3 className="font-display text-base font-bold text-[#172554]">{item.projectName}</h3>
                <p className="text-sm text-[#475569] flex-1">{item.description}</p>
                {item.skills.length > 0 ? (
                  <p className="text-xs text-[#64748B]">{item.skills.join(' · ')}</p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
                  <div className="flex items-center gap-2.5 text-xs font-semibold">
                    {item.videoUrl && isSafeHttpUrl(item.videoUrl) ? (
                      <a
                        href={item.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2563EB] hover:underline inline-flex items-center gap-1"
                      >
                        Video <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null}
                    {item.postUrl && isSafeHttpUrl(item.postUrl) ? (
                      <a
                        href={item.postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2563EB] hover:underline inline-flex items-center gap-1"
                      >
                        Post <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <select
                      value={item.status}
                      aria-label={`Status for ${item.projectName}`}
                      onChange={(e) => void handleQuickStatus(item, e.target.value as PortfolioStatus)}
                      className="h-8 px-2 rounded-md border border-[#E2E8F0] bg-white text-xs text-[#1E293B] outline-none"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="featured">Featured</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.projectName}`}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172554] hover:bg-slate-100 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deletePortfolioItem(item.id)}
                      aria-label={`Remove ${item.projectName}`}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Portfolio Item' : 'Add Portfolio Item'}
        subtitle="Admin portfolio changes are recorded automatically in the Audit Log."
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3.5">
          {!editing ? (
            <div>
              <label htmlFor="pf-member" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Team Member
              </label>
              <select
                id="pf-member"
                required
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm outline-none"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor="pf-name" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Project Name
            </label>
            <input
              id="pf-name"
              type="text"
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm outline-none focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label htmlFor="pf-desc" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Description
            </label>
            <textarea
              id="pf-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm outline-none focus:border-[#2563EB] resize-y"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="pf-cat" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Category
              </label>
              <input
                id="pf-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm outline-none"
              />
            </div>
            <div>
              <label htmlFor="pf-date" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Completion Date
              </label>
              <input
                id="pf-date"
                type="date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm outline-none"
              />
            </div>
            <div>
              <label htmlFor="pf-status" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Status
              </label>
              <select
                id="pf-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PortfolioStatus)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm outline-none"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="featured">Featured</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pf-video" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Video URL (optional)
              </label>
              <input
                id="pf-video"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm outline-none"
              />
            </div>
            <div>
              <label htmlFor="pf-post" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Post URL (optional)
              </label>
              <input
                id="pf-post"
                type="url"
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pf-skills" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Skills (comma-separated)
            </label>
            <input
              id="pf-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Reels, Copywriting, Canva"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving...' : editing ? 'Save Changes' : 'Create Item'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

