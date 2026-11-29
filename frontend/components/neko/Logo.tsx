import Image from 'next/image';
import {cn} from '@/lib/utils';

export function NekoMark({className}: {className?: string}) {
  return <Image src="/neko-logo.png" alt="" aria-hidden="true" width={256} height={256} className={cn('size-8', className)} />;
}

export function NekoLogo({className}: {className?: string}) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-ink', className)}>
      <NekoMark />
      <span className="font-display text-2xl font-semibold leading-none tracking-tight">neko</span>
    </span>
  );
}
