import {cn} from '@/lib/utils';

export function NekoMark({className}: {className?: string}) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn('size-8', className)}>
      <path
        d="M6 15 L8.5 3.5 L17 10.2 Q20 9.6 23 10.2 L31.5 3.5 L34 15 Q37 21 34 27.5 Q29.5 36.5 20 36.5 Q10.5 36.5 6 27.5 Q3 21 6 15 Z"
        fill="currentColor"
      />
      <ellipse cx="14.2" cy="22" rx="2.1" ry="2.6" fill="var(--color-paper)" />
      <ellipse cx="25.8" cy="22" rx="2.1" ry="2.6" fill="var(--color-paper)" />
      <path d="M18.4 27.2 h3.2 l-1.6 1.9 z" fill="var(--color-paper)" />
    </svg>
  );
}

export function NekoLogo({className}: {className?: string}) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-ink', className)}>
      <NekoMark className="text-ember" />
      <span className="font-display text-2xl font-semibold leading-none tracking-tight">neko</span>
    </span>
  );
}
