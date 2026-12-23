import React, { useState } from 'react';
import { Briefcase, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PortfolioItem, PortfolioStatus } from '../../types';
import { formatDisplayDate, getTodayKarachi } from '../../utils/date';
import { isSafeHttpUrl } from '../../utils/validation';
import { PortfolioStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

export function PortfolioPage() {
  const { visiblePortfolio, savePortfolioItem, deletePortfolioItem } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioItem | null>(null);

  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Video & Reels');
  const [videoUrl, setVideoUrl] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [completionDate, setCompletionDate] = useState(getTodayKarachi());
  const [skillsRaw, setSkillsRaw] = useState('');
  const [status, setStatus] = useState<PortfolioStatus>('published');
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setProjectName('');
    setDescription('');
    setCategory('Video & Reels');
    setVideoUrl('');
    setPostUrl('');
    setCompletionDate(getTodayKarachi());
    setSkillsRaw('');
    setStatus('published');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (item: PortfolioItem) => {
    setEditing(item);
    setProjectName(item.projectName);
    setDescription(item.description);
    setCategory(item.category);
    setVideoUrl(item.videoUrl);
    setPostUrl(item.postUrl);
    setCompletionDate(item.completionDate);
    setSkillsRaw(item.skills.join(', '));
    setStatus(item.status);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!projectName.trim()) {
      setError('Project name is required.');
      return;
    }
    if (videoUrl.trim() && !isSafeHttpUrl(videoUrl)) {
      setError('Video URL must start with http:// or https://.');
      return;
    }
    if (postUrl.trim() && !isSafeHttpUrl(postUrl)) {
      setError('Post URL must start with http:// or https://.');
      return;
    }

    savePortfolioItem({
      id: editing?.id,
      projectName,
      description,
      category,
      thumbnailUrl: editing?.thumbnailUrl ?? '',
      videoUrl,
      postUrl,
      imageUrls: editing?.imageUrls ?? [],
      completionDate,
      skills: skillsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status,
    });
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          Keep your best videos, carousel designs, and campaign links organized for admin review.
        </p>
        <Button onClick={openNew}>
          <Plus className="w-4 h-4" />
          Add Portfolio Item
        </Button>
      </div>

      {visiblePortfolio.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="Your portfolio is empty"
          description="Add your strongest Facebook reels, posts, or design systems to showcase your growth."
          actionLabel="Add Portfolio Item"
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePortfolio.map((item) => (
            <Card key={item.id} className="p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#64748B]">
                    {item.category} · {formatDisplayDate(item.completionDate)}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#172554] mt-1">
                    {item.projectName}
                  </h3>
                </div>
                <PortfolioStatusBadge status={item.status} />
              </div>

              <p className="text-sm text-[#475569] leading-relaxed flex-1">{item.description}</p>

              {item.skills.length > 0 ? (
                <p className="text-xs text-[#64748B]">
                  {item.skills.join(' · ')}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
                <div className="flex items-center gap-3 text-xs font-semibold">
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
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${item.projectName}`}
                    className="p-2 rounded-lg text-[#64748B] hover:text-[#172554] hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePortfolioItem(item.id)}
                    aria-label={`Delete ${item.projectName}`}
                    className="p-2 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Portfolio Item' : 'Add Portfolio Item'}
        subtitle="Only valid http:// or https:// URLs are accepted."
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          {error ? (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <label htmlFor="port-name" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Project Name
            </label>
            <input
              id="port-name"
              type="text"
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="port-cat" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Category
              </label>
              <select
                id="port-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
              >
                <option>Video & Reels</option>
                <option>Design Systems</option>
                <option>Community Growth</option>
                <option>Copywriting</option>
                <option>Campaign Launch</option>
              </select>
            </div>
            <div>
              <label htmlFor="port-status" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Status
              </label>
              <select
                id="port-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PortfolioStatus)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
              >
                <option value="published">Published</option>
                <option value="featured">Featured</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="port-desc" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Description
            </label>
            <textarea
              id="port-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="port-video" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Video URL (optional)
              </label>
              <input
                id="port-video"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="port-post" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Post URL (optional)
              </label>
              <input
                id="port-post"
                type="url"
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="port-date" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Completion Date
              </label>
              <input
                id="port-date"
                type="date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="port-skills" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Skills (comma-separated)
              </label>
              <input
                id="port-skills"
                type="text"
                value={skillsRaw}
                onChange={(e) => setSkillsRaw(e.target.value)}
                placeholder="Editing, Captions, Design"
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editing ? 'Save Changes' : 'Add Item'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
