'use client';

import {useEffect, useSyncExternalStore} from 'react';
import Link from 'next/link';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {getDashboardPath} from '@/lib/auth/redirects';
import {Avatar} from '@/components/neko/Avatar';

/**
 * Remembers which dashboard the last signed-in visit used, so the header can render the right
 * buttons at once instead of waiting for /auth/me. It only picks a label; the session check still
 * runs and corrects it, and the dashboard itself is protected by the backend.
 */
export const HINT_KEY = 'neko:dashboard';
const listeners = new Set<() => void>();

function readHint(): string | null {
  try {
    return localStorage.getItem(HINT_KEY);
  } catch {
    return null;
  }
}

function writeHint(value: string | null) {
  try {
    if (value) localStorage.setItem(HINT_KEY, value);
    else localStorage.removeItem(HINT_KEY);
  } catch {
    // storage blocked: the header just falls back to the guest buttons
  }
  listeners.forEach(l => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Right side of the public header: Log in + Adopt for guests, the dashboard for signed-in users */
export function HeaderAccount() {
  const {data, isError} = useMeQuery();
  const hint = useSyncExternalStore(subscribe, readHint, () => null);

  const dashboard = data ? getDashboardPath(data.user.type) : null;

  useEffect(() => {
    if (dashboard) writeHint(dashboard);
    else if (isError) writeHint(null);
  }, [dashboard, isError]);

  const href = dashboard ?? (isError ? null : hint);

  if (href) {
    return (
      <Link
        href={href}
        className={`flex items-center gap-2 rounded-full bg-ember py-2 pr-4 text-[15px] font-semibold text-white transition-colors hover:bg-ink ${data ? 'pl-1.5' : 'pl-4'}`}
      >
        {data ? <Avatar user={data.user} className="-my-1 size-7 text-[11px]" /> : null}
        My dashboard
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-5">
      <Link href="/sign-in" className="text-[15px] text-ink-soft transition-colors hover:text-ink">
        Log in
      </Link>
      <Link
        href="/sign-up"
        className="rounded-full bg-ember px-4 py-2 text-[15px] font-semibold text-white transition-colors hover:bg-ink"
      >
        Adopt
      </Link>
    </div>
  );
}
