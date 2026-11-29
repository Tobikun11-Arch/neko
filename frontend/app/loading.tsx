import {NekoLoader, type NekoLoaderVariant} from '@/components/neko/NekoLoader';

export default function Loading({variant = 'dream'}: {variant?: NekoLoaderVariant}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-paper font-body text-ink-soft">
      <NekoLoader variant={variant} className="size-40" />
      <p className="text-[14px]">Loading…</p>
    </div>
  );
}
