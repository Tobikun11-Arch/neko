'use client';

import {useEffect, useRef, useState} from 'react';
import {usePathname, useSearchParams} from 'next/navigation';

/**
 * Feedback between clicking a dashboard link and the next tab showing: a thin bar at the
 * top of the screen, and the clicked link dims with a busy cursor (styled by [data-pending]
 * in globals.css). One listener covers every <Link> in the dashboard.
 */
export function NavPending() {
  const url = `${usePathname()}?${useSearchParams().toString()}`;
  // pending while we are still on the URL the click happened on
  const [from, setFrom] = useState<string | null>(null);
  const clicked = useRef<HTMLAnchorElement | null>(null);
  const urlRef = useRef(url);
  const pending = from !== null && from === url;

  useEffect(() => {
    urlRef.current = url;
    clicked.current?.removeAttribute('data-pending');
    clicked.current = null;
  }, [url]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || a.target || a.hasAttribute('download') || a.origin !== window.location.origin) return;
      const next = `${a.pathname}?${a.search.replace(/^\?/, '')}`;
      if (next === urlRef.current) return; // same page: nothing will load
      clicked.current?.removeAttribute('data-pending');
      a.setAttribute('data-pending', '');
      clicked.current = a;
      setFrom(urlRef.current);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // safety net: never spin forever (e.g. navigation failed)
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => {
      clicked.current?.removeAttribute('data-pending');
      setFrom(null);
    }, 10_000);
    return () => clearTimeout(t);
  }, [pending]);

  return pending ? (
    <div role="progressbar" aria-label="Loading page" className="neko-nav-bar fixed inset-x-0 top-0 z-[60] h-0.5" />
  ) : null;
}
