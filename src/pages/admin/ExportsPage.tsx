import React, { useState } from 'react';
import { Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { downloadMemberSummaryCsv, downloadReportsCsv } from '../../utils/csv';
import { getMonthPrefix, getTodayKarachi } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function ExportsPage() {
  const { data, visibleReports, profilesById, toast } = useApp();
  const today = getTodayKarachi();
  const [month, setMonth] = useState(getMonthPrefix(today));
  const [memberId, setMemberId] = useState('all');

  const members = data.profiles.filter((p) => p.role === 'member');

  const handleMonthlyCsv = () => {
    const filtered = visibleReports.filter((r) => getMonthPrefix(r.reportDate) === month);
    if (filtered.length === 0) {
      toast(`No reports found for ${month}.`, 'info');
      return;
    }
    downloadReportsCsv(filtered, profilesById, data.weights, `inspire-fb-reports-${month}.csv`);
    toast('Monthly CSV downloaded.', 'success');
  };

  const handleMemberCsv = () => {
    if (memberId === 'all') {
      downloadMemberSummaryCsv(data.profiles, visibleReports, data.weights, `inspire-fb-member-summary-${today}.csv`);
      toast('Member summary CSV downloaded.', 'success');
      return;
    }
    const filtered = visibleReports.filter((r) => r.memberId === memberId);
    if (filtered.length === 0) {
      toast('No reports found for the selected member.', 'info');
      return;
    }
    const name = profilesById[memberId]?.fullName.toLowerCase().replace(/\s+/g, '-') ?? 'member';
    downloadReportsCsv(filtered, profilesById, data.weights, `inspire-fb-${name}-${today}.csv`);
    toast('Member report CSV downloaded.', 'success');
  };

  const handleJsonBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inspire-fb-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast('JSON workspace backup exported.', 'success');
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <p className="text-sm text-[#64748B]">
        All CSV exports sanitize every cell to prevent spreadsheet formula injection.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="p-6 flex flex-col gap-4">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#172554]">Monthly Report Export</h2>
            <p className="text-xs text-[#64748B] mt-1">
              Download every submitted and draft report for a selected calendar month.
            </p>
          </div>
          <div>
            <label htmlFor="exp-month" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Select Month
            </label>
            <input
              id="exp-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] font-mono text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <Button onClick={handleMonthlyCsv} className="mt-auto">
            <Download className="w-4 h-4" />
            Download Monthly CSV
          </Button>
        </Card>

        <Card className="p-6 flex flex-col gap-4">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#172554]">Member-wise Export</h2>
            <p className="text-xs text-[#64748B] mt-1">
              Export a team-wide summary table or individual member report log.
            </p>
          </div>
          <div>
            <label htmlFor="exp-member" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Scope
            </label>
            <select
              id="exp-member"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm focus:border-[#2563EB] outline-none"
            >
              <option value="all">All Members (Summary CSV)</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} (Full Report Log)
                </option>
              ))}
            </select>
          </div>
          <Button onClick={handleMemberCsv} className="mt-auto">
            <Download className="w-4 h-4" />
            Download Member CSV
          </Button>
        </Card>
      </div>

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#172554] flex items-center justify-center shrink-0">
            <FileJson className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#172554]">Full Workspace Backup (JSON)</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Export all profiles, reports, revisions, targets, weights, portfolios, and audit logs stored in this workspace.
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={handleJsonBackup}>
          <Download className="w-4 h-4" />
          Export JSON Backup
        </Button>
      </Card>
    </div>
  );
}
