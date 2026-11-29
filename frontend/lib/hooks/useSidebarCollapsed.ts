'use client';

import {useSyncExternalStore} from 'react';

const KEY = 'neko:sidebar-collapsed';
const listeners = new Set<() => void>();

const read = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Desktop sidebar collapsed state, remembered per browser */
export function useSidebarCollapsed() {
  // server renders expanded; the client switches to the saved state after hydration
  const collapsed = useSyncExternalStore(subscribe, read, () => false);

  const toggle = () => {
    try {
      localStorage.setItem(KEY, collapsed ? '0' : '1');
    } catch {}
    listeners.forEach(l => l());
  };

  return {collapsed, toggle};
}
