import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTimeKarachi } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export function NotificationsPage() {
  const { visibleNotifications, unreadNotificationCount, markNotificationRead, markAllNotificationsRead, navigate } = useApp();

  return (
    <div className="flex flex-col gap-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B] tabular-nums">
          {unreadNotificationCount} unread notification{unreadNotificationCount === 1 ? '' : 's'}
        </p>
        {unreadNotificationCount > 0 ? (
          <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </Button>
        ) : null}
      </div>

      {visibleNotifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title="You're all caught up"
          description="Notifications for submissions, admin reviews, feedback, targets, and proof items will appear here."
        />
      ) : (
        <Card className="divide-y divide-[#E2E8F0] overflow-hidden">
          {visibleNotifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                n.isRead ? 'bg-white' : 'bg-[#EFF6FF]/40'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#172554]">{n.title}</h3>
                  {!n.isRead ? (
                    <span className="text-[11px] font-semibold text-[#2563EB]">Unread</span>
                  ) : null}
                </div>
                <p className="text-sm text-[#475569] mt-1">{n.message}</p>
                <p className="text-xs text-[#64748B] mt-1.5 font-mono">
                  {n.category} · {formatDateTimeKarachi(n.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.relatedRoute ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      markNotificationRead(n.id);
                      navigate(n.relatedRoute!, n.relatedId ? { reportId: n.relatedId } : undefined);
                    }}
                  >
                    Open
                  </Button>
                ) : null}
                {!n.isRead ? (
                  <Button variant="ghost" size="sm" onClick={() => markNotificationRead(n.id)}>
                    Mark Read
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
