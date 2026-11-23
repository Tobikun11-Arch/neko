import {NekoMark} from '@/components/neko/Logo';
import {PawLoader} from '@/components/neko/PawLoader';

export default function Loading() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper font-body text-ink-soft"
    >
      <NekoMark className="size-10 text-ember" />
      <PawLoader className="text-[22px] text-ember-bright" label="Loading" />
    </div>
  );
}
