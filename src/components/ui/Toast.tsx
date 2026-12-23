import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const toneStyles =
          t.tone === 'success'
            ? 'border-emerald-200 bg-white text-[#14532D]'
            : t.tone === 'error'
            ? 'border-red-200 bg-white text-[#7F1D1D]'
            : 'border-[#E2E8F0] bg-white text-[#1E293B]';
        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'error'
            ? AlertCircle
            : Info;
        const iconColor =
          t.tone === 'success'
            ? 'text-[#16A34A]'
            : t.tone === 'error'
            ? 'text-[#DC2626]'
            : 'text-[#2563EB]';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${toneStyles}`}
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1E293B]">{t.title}</p>
              {t.description ? (
                <p className="text-xs text-[#64748B] mt-0.5">{t.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[#64748B] hover:text-[#1E293B] p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
