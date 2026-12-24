import React, { useMemo, useState } from 'react';
import { Download, Search, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { downloadAuditLogsCsv } from '../../utils/csv';
import { formatDateTimeKarachi, getTodayKarachi } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

const ENTITY_LABELS: Record<string, string> = {
  all: 'All Categories',
  report: 'Reports',
  member: 'Team Members',
  target: 'Targets',
  weight: 'Scoring Weights',
  weights: 'Scoring Weights',
  portfolio: 'Portfolios',
  announcement: 'Announcements',
  settings: 'Settings',
  facebook: 'Facebook Pages',
};

export function AuditLogPage() {
  const { data, toast } = useApp();
  const tz = data.settings.timezone;

  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const actors = useMemo(() => {
    const map = new Map<string, string>();
    for (const log of data.auditLogs) {
      if (log.actorName) map.set(log.actorName, log.actorName);
    }
    return Array.from(map.values()).sort();
  }, [data.auditLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.auditLogs.filter((log) => {
      if (entityFilter !== 'all') {
        if (entityFilter === 'weight') {
          if (log.entityType !== 'weight' && log.entityType !== 'weights') return false;
        } else if (log.entityType !== entityFilter) {
          return false;
        }
      }
      if (actorFilter !== 'all' && log.actorName !== actorFilter) return false;
      const day = log.createdAt.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      if (q) {
        const hay = `${log.actorName} ${log.action} ${log.entityType} ${log.entityId} ${log.details}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.auditLogs, entityFilter, actorFilter, dateFrom, dateTo, search]);

  const hasFilters = Boolean(search || entityFilter !== 'all' || actorFilter !== 'all' || dateFrom || dateTo);

  const handleExport = () => {
    downloadAuditLogsCsv(filtered, `admin-audit-log-${getTodayKarachi(new Date(), tz)}.csv`);
    toast('Audit log CSV exported.', 'success');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[#64748B]">
            Append-only history of every administrator change recorded directly by PostgreSQL triggers and server actions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} disabled={filtered.length === 0}>
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-white p-4 rounded-xl border border-[#E2E8F0]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action or details..."
            aria-label="Search audit log"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
          />
        </div>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          aria-label="Filter by category"
          className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
        >
          <option value="all">All Categories</option>
          <option value="report">Reports</option>
          <option value="member">Team Members</option>
          <option value="target">Targets</option>
          <option value="weight">Scoring Weights</option>
          <option value="portfolio">Portfolios</option>
          <option value="announcement">Announcements</option>
          <option value="settings">Settings</option>
          <option value="facebook">Facebook Pages</option>
        </select>

        <select
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          aria-label="Filter by administrator"
          className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
        >
          <option value="all">All Admins</option>
          {actors.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="From date"
          className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="To date"
          className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:border-[#2563EB] outline-none"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
        <span className="tabular-nums">
          Showing {filtered.length} of {data.auditLogs.length} audit event{data.auditLogs.length === 1 ? '' : 's'} · {tz}
        </span>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setEntityFilter('all');
              setActorFilter('all');
              setDateFrom('');
              setDateTo('');
            }}
            className="text-[#2563EB] font-semibold hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-5 h-5" />}
          title="No audit events found"
          description="Every admin action — invites, edits, reviews, targets, weights, portfolios, announcements, and settings — is logged here automatically."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Admin</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-xs text-[#64748B] tabular-nums">
                      {formatDateTimeKarachi(log.createdAt, tz)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-semibold text-[#172554]">
                      {log.actorName || 'System'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-[#475569]">
                      {ENTITY_LABELS[log.entityType] || log.entityType}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#1E293B]">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748B] max-w-md break-words">
                      {log.details || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
