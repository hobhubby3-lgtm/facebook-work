import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] shadow-xs border border-transparent',
  secondary: 'bg-[#172554] text-white hover:bg-[#1E3A8A] shadow-xs border border-transparent',
  outline: 'bg-white text-[#1E293B] hover:bg-slate-50 border border-[#E2E8F0]',
  ghost: 'bg-transparent text-[#475569] hover:bg-slate-100 hover:text-[#1E293B] border border-transparent',
  danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent',
  success: 'bg-[#16A34A] text-white hover:bg-[#15803D] border border-transparent',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs',
  md: 'min-h-[42px] px-4 py-2 text-sm',
  lg: 'min-h-[46px] px-5 py-2.5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}
