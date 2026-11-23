import Image from 'next/image';
import {cn} from '@/lib/utils';

type PolaroidProps = {
  src: string;
  alt: string;
  caption?: React.ReactNode;
  /** degrees, keep between -2 and 2 (see DESIGN.md) */
  tilt?: number;
  sizes?: string;
  priority?: boolean;
  /** for photos served by our backend (Next can't optimise localhost images) */
  unoptimized?: boolean;
  className?: string;
  imageClassName?: string;
  children?: React.ReactNode;
};

/** The one layout primitive of the Neko site: a taped photo. */
export function Polaroid({
  src,
  alt,
  caption,
  tilt = 0,
  sizes = '(min-width: 1024px) 25vw, 50vw',
  priority,
  unoptimized,
  className,
  imageClassName,
  children
}: PolaroidProps) {
  return (
    <figure
      style={{'--tilt': `${tilt}deg`} as React.CSSProperties}
      className={cn(
        'relative bg-white p-2.5 pb-3 shadow-[0_1px_2px_rgba(42,36,32,0.12),0_8px_24px_-12px_rgba(42,36,32,0.25)]',
        'rotate-[var(--tilt)] transition-transform duration-300 ease-out motion-reduce:transition-none',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-2 bg-cream/90 shadow-sm"
      />
      <div className={cn('relative aspect-[4/5] overflow-hidden bg-cream', imageClassName)}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={unoptimized} className="object-cover" />
      </div>
      {caption ? (
        <figcaption className="mt-2.5 font-hand text-[17px] leading-snug text-ink">{caption}</figcaption>
      ) : null}
      {children}
    </figure>
  );
}
