'use client';

import {Toaster} from 'sonner';
import {CircleAlert, CircleCheck, Info} from 'lucide-react';
import {PawLoader} from '@/components/neko/PawLoader';

/**
 * App-wide toasts (Sonner), styled for Neko: cream card, soft shadow, colored icon,
 * stacked and swipe-to-dismiss. Use `toast.success(...)`, `toast.error(...)`,
 * or `toast.promise(...)` from 'sonner' anywhere.
 */
export function NekoToaster() {
  return (
    <Toaster
      position="bottom-right"
      gap={10}
      visibleToasts={4}
      icons={{
        success: <CircleCheck size={20} className="text-leaf" />,
        error: <CircleAlert size={20} className="text-red-600" />,
        info: <Info size={20} className="text-ember" />,
        loading: <PawLoader className="text-[18px] text-ember-bright" />
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-start gap-3 rounded-xl border border-ink/10 bg-paper px-4 py-3.5 font-body text-ink shadow-[0_2px_4px_rgba(42,36,32,0.06),0_16px_40px_-12px_rgba(42,36,32,0.35)] sm:w-[360px]',
          title: 'text-[15px] font-semibold leading-snug',
          description: 'mt-0.5 text-[14px] leading-snug text-ink-soft',
          icon: 'mt-0.5 shrink-0',
          actionButton: 'ml-auto shrink-0 rounded-full bg-ember px-3 py-1 text-[13px] font-semibold text-white',
          closeButton: 'text-ink-soft'
        }
      }}
    />
  );
}
