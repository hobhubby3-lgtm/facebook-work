import React, { useState } from 'react';
import { Info, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

export function FacebookIntegrationPage() {
  const { data, addFacebookPage, assignFacebookPage, removeFacebookPage } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [pageId, setPageId] = useState('');
  const [pageName, setPageName] = useState('');
  const [category, setCategory] = useState('Media / Content');
  const [assignedMemberId, setAssignedMemberId] = useState<string>('');

  const members = data.profiles.filter((p) => p.role === 'member' && p.status === 'active');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageId.trim() || !pageName.trim()) return;
    addFacebookPage({
      pageId: pageId.trim(),
      pageName: pageName.trim(),
      category: category.trim(),
      assignedMemberId: assignedMemberId || null,
    });
    setPageId('');
    setPageName('');
    setCategory('Media / Content');
    setAssignedMemberId('');
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      {/* Honest Meta Graph API Status Banner */}
      <Card className="p-6 bg-[#F8FAFC] border-blue-200 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#172554]">
              Official Meta Graph API Integration — Not Connected
            </h2>
            <p className="text-sm text-[#475569] mt-1 leading-relaxed">
              This workspace never stores Facebook passwords, never scrapes private accounts, and never displays fabricated Page insights. Manual daily reporting works fully independent of Meta API approval.
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-white border border-[#E2E8F0] p-4 flex items-start gap-2.5 text-xs text-[#475569]">
          <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <p className="font-semibold text-[#172554]">Required to enable live syncing (Phase 7):</p>
            <p className="mt-1">
              1. Register a Meta Developer App with server-side OAuth (`pages_show_list`, `pages_read_engagement`, `read_insights`). ·
              2. Store long-lived Page tokens strictly server-side (never in the browser). ·
              3. Synced Meta Page metrics remain separated from manually self-reported team counts.
            </p>
          </div>
        </div>
      </Card>

      {/* Page Assignment Registry */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#172554]">Managed Facebook Pages</h3>
          <p className="text-xs text-[#64748B]">
            Pre-register Pages and assign responsible team members ahead of OAuth setup.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" />
          Register Page
        </Button>
      </div>

      {data.facebookPages.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-5 h-5" />}
          title="No Facebook Pages registered yet"
          description="Register your team's official Page IDs to map ownership across members while keeping Meta OAuth tokens strictly server-side."
          actionLabel="Register Page"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Page Name</th>
                  <th className="py-3 px-4">Page ID</th>
                  <th className="py-3 px-4">Assigned Member</th>
                  <th className="py-3 px-4">Sync Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {data.facebookPages.map((pg) => (
                  <tr key={pg.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#172554]">{pg.pageName}</p>
                      <p className="text-xs text-[#64748B]">{pg.category}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569]">{pg.pageId}</td>
                    <td className="py-3 px-4">
                      <select
                        value={pg.assignedMemberId ?? ''}
                        onChange={(e) => assignFacebookPage(pg.id, e.target.value || null)}
                        aria-label={`Assign member for ${pg.pageName}`}
                        className="h-9 px-2.5 rounded-md border border-[#E2E8F0] bg-white text-xs text-[#1E293B]"
                      >
                        <option value="">Unassigned</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.fullName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                        Pending OAuth Setup
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => removeFacebookPage(pg.id)}
                        aria-label={`Remove ${pg.pageName}`}
                        className="p-2 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Facebook Page"
        subtitle="Only Page metadata is stored here—never personal credentials or tokens."
      >
        <form onSubmit={handleAdd} className="flex flex-col gap-4">
          <div>
            <label htmlFor="fb-name" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Page Name
            </label>
            <input
              id="fb-name"
              type="text"
              required
              value={pageName}
              onChange={(e) => setPageName(e.target.value)}
              placeholder="e.g. Inspire Daily Clips"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label htmlFor="fb-id" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Numeric Page ID
            </label>
            <input
              id="fb-id"
              type="text"
              required
              value={pageId}
              onChange={(e) => setPageId(e.target.value)}
              placeholder="e.g. 104928374615"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] font-mono text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="fb-cat" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Category
              </label>
              <input
                id="fb-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
              />
            </div>
            <div>
              <label htmlFor="fb-mem" className="block text-xs font-semibold text-[#1E293B] mb-1">
                Assign Member
              </label>
              <select
                id="fb-mem"
                value={assignedMemberId}
                onChange={(e) => setAssignedMemberId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Register Page</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
