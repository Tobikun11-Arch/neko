import {NekoLoader, type NekoLoaderVariant} from '@/components/neko/NekoLoader';

export default function Loading({variant = 'dream'}: {variant?: NekoLoaderVariant}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <NekoLoader variant={variant} className="size-40" />
    </div>
  );
}
