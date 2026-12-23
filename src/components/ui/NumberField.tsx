import React from 'react';
import { Minus, Plus } from 'lucide-react';

export function NumberField({
  id,
  label,
  value,
  target,
  error,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  target?: number;
  error?: string;
  disabled?: boolean;
  onChange: (nextRaw: string) => void;
}) {
  const numeric = /^\d+$/.test(value.trim()) ? Number(value.trim()) : 0;

  const step = (delta: number) => {
    if (disabled) return;
    const next = Math.max(0, Math.min(999999, numeric + delta));
    onChange(String(next));
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[#1E293B]">
          {label}
        </label>
        {typeof target === 'number' && target > 0 ? (
          <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
            Target {target}
          </span>
        ) : null}
      </div>
      <div
        className={`flex items-center rounded-lg border bg-white transition-colors ${
          error
            ? 'border-[#DC2626] ring-1 ring-red-200'
            : 'border-[#E2E8F0] focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-blue-100'
        } ${disabled ? 'bg-slate-50 opacity-75' : ''}`}
      >
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={disabled || numeric <= 0}
          aria-label={`Decrease ${label}`}
          className="h-11 w-10 flex items-center justify-center text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50 rounded-l-lg disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-11 px-2 text-center font-mono text-sm font-semibold tabular-nums text-[#172554] bg-transparent outline-none"
        />
        <button
          type="button"
          onClick={() => step(1)}
          disabled={disabled}
          aria-label={`Increase ${label}`}
          className="h-11 w-10 flex items-center justify-center text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50 rounded-r-lg disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
      {error ? (
        <p className="text-xs text-[#DC2626]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
