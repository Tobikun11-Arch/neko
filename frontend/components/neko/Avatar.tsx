import {assetUrl} from '@/lib/neko/labels';
import {cn} from '@/lib/utils';

/** Profile photo, or the person's initials on cream when there is none */
export function Avatar({
  user,
  className
}: {
  user: {firstName: string; lastName: string; avatar: string | null};
  /** set the size here, e.g. "size-9 text-[13px]" */
  className?: string;
}) {
  const src = assetUrl(user.avatar);
  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary or API-host URL, sized by CSS
    <img src={src} alt="" className={cn('shrink-0 rounded-full object-cover', className)} />
  ) : (
    <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full bg-cream font-semibold text-ink-soft', className)}>
      {initials}
    </span>
  );
}
