'use client';

import {useEffect, useState} from 'react';
import {useRouter, useSearchParams} from 'next/navigation';
import {Popover} from '@base-ui/react/popover';
import {Bell} from 'lucide-react';
import {useMarkNotificationsRead, useNotifications} from '@/lib/hooks/notifications/useNotifications';
import type {NotificationItem} from '@/lib/api/notificationApi';
import {cn} from '@/lib/utils';

const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h ago`;
  return new Date(iso).toLocaleDateString('en-PH', {month: 'short', day: 'numeric'});
};

/**
 * After a notification click (?highlight=<id>): scroll to the row marked
 * data-highlight=<id> and flash it. Waits for the list to load (up to 10s).
 */
export function useNotificationHighlight() {
  const target = useSearchParams().get('highlight');
  useEffect(() => {
    if (!target) return;
    const flash = () => {
      const el = document.querySelector<HTMLElement>(`[data-highlight="${CSS.escape(target)}"]`);
      if (!el) return false;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'center'});
      el.classList.remove('neko-highlight');
      void el.offsetWidth; // restart the animation
      el.classList.add('neko-highlight');
      return true;
    };
    if (flash()) return;
    const observer = new MutationObserver(() => flash() && observer.disconnect());
    observer.observe(document.body, {childList: true, subtree: true});
    const stop = setTimeout(() => observer.disconnect(), 10_000);
    return () => {
      observer.disconnect();
      clearTimeout(stop);
    };
  }, [target]);
}

/** Bell with unread count; clicking a notification opens the dashboard tab it is about */
export function NotificationBell({hrefFor, className}: {hrefFor: (tab: string | null) => string; className?: string}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const {data} = useNotifications();
  const markRead = useMarkNotificationsRead();
  const unread = data?.unread ?? 0;

  const openItem = (n: NotificationItem) => {
    if (!n.read) markRead.mutate([n.id]);
    setOpen(false);
    const href = hrefFor(n.tab);
    router.push(n.targetId ? `${href}${href.includes('?') ? '&' : '?'}highlight=${encodeURIComponent(n.targetId)}` : href);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className={cn('relative flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-cream/70 hover:text-ink', className)}
      >
        <Bell size={18} strokeWidth={1.75} />
        {unread ? (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ember px-1 text-[10px] leading-none font-semibold text-white tabular-nums">
            {unread > 99 ? '99+' : unread}
          </span>
        ) : null}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup className="neko-dash w-[min(360px,calc(100vw-24px))] rounded-xl border border-ink/10 bg-white text-ink shadow-lg">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <Popover.Title className="text-[15px] font-medium">Notifications</Popover.Title>
              {unread ? (
                <button
                  type="button"
                  onClick={() => markRead.mutate(undefined)}
                  disabled={markRead.isPending}
                  className="text-[13px] text-ink-soft hover:text-ink disabled:opacity-50"
                >
                  Mark all read
                </button>
              ) : null}
            </div>
            {data?.items.length ? (
              <ul className="max-h-[60vh] overflow-y-auto py-1">
                {data.items.map(n => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openItem(n)}
                      className="flex w-full gap-3 px-4 py-2.5 text-left hover:bg-cream/70"
                    >
                      <span
                        aria-hidden
                        className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-ember')}
                      />
                      <span className="min-w-0">
                        <span className={cn('block text-[14px]', !n.read && 'font-medium')}>
                          {n.title}
                          {!n.read ? <span className="sr-only"> (unread)</span> : null}
                        </span>
                        {n.body ? <span className="block truncate text-[13px] text-ink-muted">{n.body}</span> : null}
                        <span className="block text-[12px] text-ink-muted">{timeAgo(n.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-[14px] text-ink-muted">You&apos;re all caught up.</p>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
