import React, { useState } from 'react';
import { ExternalLink, FolderKanban, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDisplayDate } from '../../utils/date';
import { isSafeHttpUrl } from '../../utils/validation';
import { PortfolioStatusBadge } from '../../components/ui/Badge';
import { Avatar, Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export function PortfolioManagementPage() {
  const { visiblePortfolio, profilesById, data, deletePortfolioItem } = useApp();
  const [memberFilter, setMemberFilter] = useState('all');

  const members = data.profiles.filter((p) => p.role === 'member');
  const filtered = visiblePortfolio.filter((item) =>
    memberFilter === 'all' ? true : item.memberId === memberFilter
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          View and manage portfolio items published by team members.
        </p>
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
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-5 h-5" />}
          title="No portfolio items yet"
          description="Team member case studies, reel series, and design kits will appear here once added."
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

                <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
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
                  <button
                    type="button"
                    onClick={() => deletePortfolioItem(item.id)}
                    aria-label={`Remove ${item.projectName}`}
                    className="p-2 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
