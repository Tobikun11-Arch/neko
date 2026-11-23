import {cn} from '@/lib/utils';

function Paw({rotate, lift}: {rotate: number; lift: number}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[0.85em]"
      style={{'--r': `${rotate}deg`, marginTop: lift} as React.CSSProperties}
    >
      <ellipse cx="12" cy="16" rx="5" ry="4.2" fill="currentColor" />
      <circle cx="5.6" cy="10" r="2.2" fill="currentColor" />
      <circle cx="9.6" cy="6.2" r="2.2" fill="currentColor" />
      <circle cx="14.4" cy="6.2" r="2.2" fill="currentColor" />
      <circle cx="18.4" cy="10" r="2.2" fill="currentColor" />
    </svg>
  );
}

/**
 * Neko's loading indicator: three paw prints stepping in turn, like a cat walking.
 * Used inside buttons while something is saving/sending, instead of "Loading…" text.
 */
export function PawLoader({className, label = 'Working'}: {className?: string; label?: string}) {
  return (
    <span role="status" className={cn('neko-paws inline-flex items-center gap-[0.15em]', className)}>
      <Paw rotate={-18} lift={3} />
      <Paw rotate={14} lift={-2} />
      <Paw rotate={-18} lift={3} />
      <span className="sr-only">{label}…</span>
    </span>
  );
}
