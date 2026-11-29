import Link from 'next/link';
import {cn} from '@/lib/utils';
import {PawLoader} from '@/components/neko/PawLoader';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';

/** Building blocks for the shelter dashboard, in the Neko style (see DESIGN.md) */

export function PageHeader({
  title,
  description,
  actions
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.01em]">{title}</h1>
        {description ? (
          <div className="mt-1 max-w-2xl text-[15px] leading-relaxed text-ink-soft">{description}</div>
        ) : null}
      </div>
      {actions}
    </header>
  );
}

export function Panel({
  title,
  action,
  tone = 'default',
  className,
  children
}: {
  title?: string;
  action?: React.ReactNode;
  /** 'attention': the one panel per screen that holds work waiting on the user */
  tone?: 'default' | 'attention';
  className?: string;
  children: React.ReactNode;
}) {
  const attention = tone === 'attention';
  return (
    <section
      className={cn(
        'rounded-xl border',
        attention ? 'border-amber-200 bg-amber-50' : 'border-ink/10 bg-white',
        className
      )}
    >
      {title ? (
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h2 className={cn('text-[15px] font-semibold', attention && 'text-amber-950')}>{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 aria-busy:cursor-progress aria-busy:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember motion-reduce:active:scale-100';

const buttonVariants = {
  primary: 'bg-ember text-white hover:bg-ink',
  secondary: 'border border-ink/20 bg-white text-ink hover:border-ink/50',
  ghost: 'text-ink-soft hover:bg-cream hover:text-ink',
  danger: 'border border-red-200 bg-white text-red-700 hover:border-red-400'
};

const buttonSizes = {
  sm: 'h-8 px-3.5 text-[13px]',
  md: 'h-10 px-5 text-[14px]'
};

export function NekoButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  children,
  ...props
}: React.ComponentProps<'button'> & {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
  /** shows walking paw prints and blocks repeat clicks */
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], loading && 'neko-busy', className)}
    >
      {loading ? <PawLoader /> : null}
      {children}
    </button>
  );
}

export function TextLink({href, children}: {href: string; children: React.ReactNode}) {
  return (
    <Link
      href={href}
      className="text-[14px] font-medium text-ink underline decoration-ink/25 underline-offset-4 transition-colors hover:decoration-ink"
    >
      {children}
    </Link>
  );
}

/** Same look as the auth inputs, for shadcn Input / SelectTrigger */
export const fieldClass =
  'h-10 rounded-lg border-ink/20 bg-white px-3 text-[14px] text-ink md:text-[14px] placeholder:text-ink-soft/60 focus-visible:border-ember focus-visible:ring-2 focus-visible:ring-ember/20';

export function Field({
  id,
  label,
  children
}: {
  id?: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-ink">
        {label}
      </label>
      {children}
    </div>
  );
}

export function Notice({
  tone,
  children
}: {
  tone: 'error' | 'success' | 'info';
  children: React.ReactNode;
}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg px-3.5 py-2.5 text-[14px]',
        tone === 'error' && 'bg-red-50 text-red-800',
        tone === 'success' && 'bg-leaf/10 text-leaf',
        tone === 'info' && 'bg-cream text-ink'
      )}
    >
      {children}
    </p>
  );
}

/** Small status label, e.g. "Deactivated". Plain text with a dot, not a pill. */
export function StatusDot({tone, children}: {tone: 'ok' | 'warn' | 'off'; children: React.ReactNode}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-soft">
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          tone === 'ok' && 'bg-leaf',
          tone === 'warn' && 'bg-amber-500',
          tone === 'off' && 'bg-red-500'
        )}
      />
      {children}
    </span>
  );
}

export const textareaClass =
  'min-h-24 rounded-lg border-ink/20 bg-white px-3 py-2 text-[14px] text-ink md:text-[14px] placeholder:text-ink-soft/60 focus-visible:border-ember focus-visible:ring-2 focus-visible:ring-ember/20';

/** Filter dropdown (status / type), labelled so it reads "Status: All" */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange
}: {
  label: string;
  options: {value: T; label: string; count?: number}[];
  value: T;
  onChange: (v: T) => void;
}) {
  const items = options.map(o => ({value: o.value, label: o.count !== undefined ? `${o.label} (${o.count})` : o.label}));
  return (
    <Select items={items} value={value} onValueChange={v => v && onChange(v as T)}>
      <SelectTrigger aria-label={label} className={cn(fieldClass, 'w-auto min-w-44 gap-2')}>
        <span className="text-ink-soft">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map(o => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function BackLink({href, children}: {href: string; children: React.ReactNode}) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-[14px] text-ink-soft hover:text-ink">
      ← {children}
    </Link>
  );
}

/** Label / value rows inside a Panel */
export function DetailList({rows}: {rows: {label: string; value: React.ReactNode}[]}) {
  return (
    <dl className="divide-y divide-ink/10">
      {rows.map(r => (
        <div key={r.label} className="grid grid-cols-[9rem_1fr] gap-4 px-5 py-3">
          <dt className="text-[14px] text-ink-soft">{r.label}</dt>
          <dd className="text-[15px] break-words whitespace-pre-line">{r.value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Placeholder rows shown while a list loads (shaped like the real rows, with a soft shimmer) */
export function SkeletonRows({rows = 4, media = false}: {rows?: number; media?: boolean}) {
  return (
    <div role="status" aria-label="Loading" className="divide-y divide-ink/10">
      {Array.from({length: rows}).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          {media ? <div className="neko-skeleton size-12 shrink-0 rounded-lg" /> : null}
          <div className="flex-1 space-y-2">
            <div className="neko-skeleton h-3.5 rounded-full" style={{width: `${55 - (i % 3) * 10}%`}} />
            <div className="neko-skeleton h-3 w-1/3 rounded-full" />
          </div>
          <div className="neko-skeleton hidden h-3 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

/** Full-page placeholder: header + a panel of rows */
export function SkeletonPage({media = false}: {media?: boolean}) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="neko-skeleton h-8 w-64 rounded-full" />
        <div className="neko-skeleton h-3.5 w-96 max-w-full rounded-full" />
      </div>
      <Panel>
        <SkeletonRows media={media} />
      </Panel>
    </div>
  );
}
