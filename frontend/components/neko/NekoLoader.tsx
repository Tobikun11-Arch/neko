import {cn} from '@/lib/utils';

// Frame-by-frame sprite sheets in /public/animations (one row of square frames each).
export const SHEETS = {
  dream: {src: '/animations/loading1.webp', frames: 14, fps: 8},
  stretch: {src: '/animations/loading2.webp', frames: 18, fps: 8},
  play: {src: '/animations/loading3.webp', frames: 11, fps: 10}
} as const;

export type NekoLoaderVariant = keyof typeof SHEETS;

/** Full-screen / large loading cat. For buttons and toasts keep using PawLoader. */
export function NekoLoader({
  variant = 'dream',
  label = 'Loading',
  className
}: {
  variant?: NekoLoaderVariant;
  label?: string;
  className?: string;
}) {
  const {src, frames, fps} = SHEETS[variant];
  return (
    <span
      role="status"
      className={cn('neko-sprite size-32', className)}
      style={
        {
          backgroundImage: `url(${src})`,
          '--frames': frames,
          '--dur': `${frames / fps}s`
        } as React.CSSProperties
      }
    >
      <span className="sr-only">{label}…</span>
    </span>
  );
}
