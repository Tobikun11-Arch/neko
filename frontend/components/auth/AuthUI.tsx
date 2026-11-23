'use client';

import {useState} from 'react';
import Link from 'next/link';
import {Eye, EyeOff} from 'lucide-react';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {cn} from '@/lib/utils';
import {PawLoader} from '@/components/neko/PawLoader';

/** Shared Neko styling for the auth screens (see DESIGN.md) */

export const authInputClass =
  'h-11 rounded-lg border-ink/20 bg-white px-3.5 text-[15px] text-ink placeholder:text-ink-soft/60 md:text-[15px] focus-visible:border-ember focus-visible:ring-2 focus-visible:ring-ember/20';

export function AuthHeading({title, children}: {title: string; children?: React.ReactNode}) {
  return (
    <div>
      <h1 className="font-display text-[34px] leading-tight font-semibold tracking-tight text-ink">
        {title}
      </h1>
      {children ? (
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{children}</p>
      ) : null}
    </div>
  );
}

export function AuthField({
  id,
  label,
  hint,
  aside,
  children
}: {
  id: string;
  label: string;
  hint?: string;
  /** Something on the right of the label, e.g. "Forgot password?" */
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="text-[14px] font-medium text-ink">
          {label}
        </Label>
        {aside}
      </div>
      {children}
      {hint ? <p className="text-[13px] text-ink-soft">{hint}</p> : null}
    </div>
  );
}

export function AuthInput(props: React.ComponentProps<typeof Input>) {
  return <Input {...props} className={cn(authInputClass, props.className)} />;
}

export function PasswordInput(props: Omit<React.ComponentProps<typeof Input>, 'type'>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <AuthInput {...props} type={visible ? 'text' : 'password'} className="pr-11" />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        disabled={props.disabled}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-soft transition-colors hover:text-ink"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function AuthButton({
  variant = 'primary',
  loading = false,
  className,
  disabled,
  children,
  ...props
}: React.ComponentProps<'button'> & {variant?: 'primary' | 'secondary'; loading?: boolean}) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'flex h-11 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 aria-busy:cursor-progress aria-busy:opacity-100 motion-reduce:active:scale-100',
        variant === 'primary'
          ? 'bg-ember text-white hover:bg-ink'
          : 'border border-ink/20 bg-white text-ink hover:border-ink/50',
        loading && 'neko-busy',
        className
      )}
    >
      {loading ? <PawLoader /> : null}
      {children}
    </button>
  );
}

export function AuthMessage({tone, children}: {tone: 'error' | 'success'; children: React.ReactNode}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg px-3.5 py-2.5 text-[14px]',
        tone === 'error' ? 'bg-red-50 text-red-800' : 'bg-leaf/10 text-leaf'
      )}
    >
      {children}
    </p>
  );
}

export function AuthFooter({children}: {children: React.ReactNode}) {
  return <p className="text-center text-[15px] text-ink-soft">{children}</p>;
}

export function AuthLink({href, children}: {href: string; children: React.ReactNode}) {
  return (
    <Link
      href={href}
      className="font-semibold text-ember underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}
