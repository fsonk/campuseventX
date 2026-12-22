import { X } from 'lucide-react';
import { AppNotification, NavSection } from '../types/campus';
import { formatTimestampReadable } from '../utils/formatting';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (section: NavSection) => void;
}

export default function NotificationsDrawer({
  open,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}: NotificationsDrawerProps) {
  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-navy-950/35"
      role="dialog"
      aria-modal="true"
      aria-label="In-app notifications"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white h-full border-l border-line flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <h2 className="text-sm font-semibold text-ink">Notifications</h2>
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
              {unreadCount} unread
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-xs font-medium text-navy-700 hover:text-navy-900 cursor-pointer"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-ink-muted hover:text-ink rounded cursor-pointer"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin divide-y divide-line">
          {notifications.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs text-ink-muted">
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`px-5 py-4 transition-colors ${n.read ? 'bg-white' : 'bg-navy-50/70'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className={`text-xs ${n.read ? 'font-medium text-ink' : 'font-semibold text-navy-900'}`}>
                    {n.title}
                  </p>
                  {!n.read && (
                    <span className="text-[11px] font-medium text-navy-700 shrink-0">New</span>
                  )}
                </div>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">{n.message}</p>
                <div className="flex items-center justify-between gap-2 mt-2.5 text-[11px] text-ink-subtle">
                  <span className="tabular-nums">{formatTimestampReadable(n.timestamp)}</span>
                  <div className="flex items-center gap-3">
                    {n.targetSection && (
                      <button
                        type="button"
                        onClick={() => {
                          onMarkRead(n.id);
                          onNavigate(n.targetSection!);
                          onClose();
                        }}
                        className="font-medium text-navy-700 hover:underline cursor-pointer"
                      >
                        Open view
                      </button>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(n.id)}
                        className="hover:text-ink cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
