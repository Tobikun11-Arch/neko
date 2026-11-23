import {NekoMark} from '@/components/neko/Logo';

export default function Loading() {
  return (
    <div
      role="status"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper font-body text-ink-soft"
    >
      <NekoMark className="size-10 text-ember" />
      <p className="text-[15px]">Loading…</p>
    </div>
  );
}
