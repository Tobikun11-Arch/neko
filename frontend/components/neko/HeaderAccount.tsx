'use client';

import Link from 'next/link';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {getDashboardPath} from '@/lib/auth/redirects';

/** Right side of the public header: Log in + Adopt for guests, the dashboard for signed-in users */
export function HeaderAccount() {
  const {data, isLoading} = useMeQuery();

  if (data) {
    return (
      <Link
        href={getDashboardPath(data.user.type)}
        className="rounded-full bg-ember px-4 py-2 text-[15px] font-semibold text-white transition-colors hover:bg-ink"
      >
        My dashboard
      </Link>
    );
  }

  return (
    <div className={`flex items-center gap-5 transition-opacity ${isLoading ? 'opacity-0' : 'opacity-100'}`}>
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
