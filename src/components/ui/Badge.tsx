import React from 'react';
import type { PortfolioStatus, ReportStatus, UserStatus } from '../../types';
import { STATUS_LABELS } from '../../utils/validation';

const REPORT_STATUS_STYLES: Record<ReportStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  submitted: 'bg-blue-50 text-blue-800 border-blue-200',
  under_review: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  changes_requested: 'bg-amber-50 text-amber-800 border-amber-200',
};

export function ReportStatusBadge({ status, className = '' }: { status: ReportStatus; className?: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold tracking-tight ${REPORT_STATUS_STYLES[status]} ${className}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const styles =
    status === 'active'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : 'bg-red-50 text-red-800 border-red-200';
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${styles}`}>
      {status === 'active' ? 'Active' : 'Inactive'}
    </span>
  );
}

export function PortfolioStatusBadge({ status }: { status: PortfolioStatus }) {
  const map: Record<PortfolioStatus, { label: string; style: string }> = {
    featured: { label: 'Featured', style: 'bg-blue-50 text-blue-800 border-blue-200' },
    published: { label: 'Published', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    draft: { label: 'Draft', style: 'bg-slate-100 text-slate-700 border-slate-200' },
  };
  const cfg = map[status];
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${cfg.style}`}>
      {cfg.label}
    </span>
  );
}
