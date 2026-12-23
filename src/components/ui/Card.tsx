import React from 'react';

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl bg-white border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
}) {
  const valueTone =
    tone === 'primary'
      ? 'text-[#2563EB]'
      : tone === 'success'
      ? 'text-[#16A34A]'
      : tone === 'warning'
      ? 'text-[#D97706]'
      : tone === 'danger'
      ? 'text-[#DC2626]'
      : 'text-[#172554]';

  return (
    <Card className="p-5 flex flex-col gap-1.5">
      <span className="text-xs font-medium text-[#64748B] truncate">{label}</span>
      <span className={`font-display text-2xl font-bold tracking-tight tabular-nums ${valueTone}`}>
        {value}
      </span>
      {sublabel ? (
        <span className="text-xs text-[#64748B] tabular-nums">{sublabel}</span>
      ) : null}
    </Card>
  );
}

export function Avatar({
  name,
  photo,
  size = 'md',
}: {
  name: string;
  photo?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
      ? 'w-12 h-12 text-base'
      : size === 'xl'
      ? 'w-20 h-20 text-2xl'
      : 'w-9 h-9 text-xs';

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  if (photo) {
    return (
      <img
        src={photo}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover shrink-0 border border-[#E2E8F0]`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-[#EFF6FF] text-[#172554] border border-blue-200 flex items-center justify-center font-display font-bold shrink-0 select-none`}
      aria-hidden="true"
    >
      {initials || 'IF'}
    </div>
  );
}
