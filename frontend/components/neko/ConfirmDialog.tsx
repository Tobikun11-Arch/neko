'use client';

import {useSyncExternalStore} from 'react';
import {AlertDialog} from '@base-ui/react/alert-dialog';
import {cn} from '@/lib/utils';

/**
 * Neko's replacement for window.confirm(). Works like sonner's toast():
 *
 *   if (!(await confirmDialog({title: 'Withdraw?', confirmLabel: 'Withdraw', tone: 'danger'}))) return;
 *
 * <ConfirmHost /> (mounted once in the root layout) renders the modal.
 */
export type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  /** verb for the main button, e.g. "Mark adopted" (never just "OK") */
  confirmLabel: string;
  cancelLabel?: string;
  /** 'danger' for actions that take something away (deactivate, withdraw) */
  tone?: 'default' | 'danger';
};

type Pending = ConfirmOptions & {resolve: (ok: boolean) => void};

let pending: Pending | null = null;
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  // a second request while one is open answers the first with "cancel"
  pending?.resolve(false);
  return new Promise(resolve => {
    pending = {...options, resolve};
    open = true;
    emit();
  });
}

function settle(ok: boolean) {
  pending?.resolve(ok);
  // keep the text while the closing animation plays; it is replaced on the next open
  if (pending) pending = {...pending, resolve: () => {}};
  open = false;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => (open ? pending : null);
const serverSnapshot = () => null;

const buttonBase =
  'inline-flex h-10 items-center justify-center rounded-full px-5 text-[14px] font-semibold transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember motion-reduce:active:scale-100';

export function ConfirmHost() {
  const current = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  // the last options stay rendered during the exit animation
  const shown = current ?? pending;
  const danger = shown?.tone === 'danger';

  return (
    <AlertDialog.Root open={Boolean(current)} onOpenChange={next => !next && settle(false)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink/35 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <AlertDialog.Popup
          className={cn(
            'fixed top-1/2 left-1/2 z-50 w-[calc(100vw-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-ink/10 bg-paper p-6 font-body text-ink',
            'shadow-[0_2px_4px_rgba(42,36,32,0.06),0_24px_60px_-16px_rgba(42,36,32,0.45)]',
            'transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none'
          )}
        >
          <AlertDialog.Title className="text-[19px] leading-snug font-semibold tracking-[-0.01em]">
            {shown?.title}
          </AlertDialog.Title>
          {shown?.description ? (
            <AlertDialog.Description className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              {shown.description}
            </AlertDialog.Description>
          ) : null}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Close className={cn(buttonBase, 'border border-ink/20 bg-white text-ink hover:border-ink/50')}>
              {shown?.cancelLabel ?? 'Cancel'}
            </AlertDialog.Close>
            <button
              type="button"
              onClick={() => settle(true)}
              className={cn(
                buttonBase,
                danger ? 'bg-red-700 text-white hover:bg-red-800' : 'bg-ember text-white hover:bg-ink'
              )}
            >
              {shown?.confirmLabel}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
