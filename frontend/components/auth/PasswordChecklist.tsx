import {Check, X} from 'lucide-react';
import {cn} from '@/lib/utils';

/** Same rules as the backend's passwordSchema (backend/api/dtos/auth.dto.ts) */
export const PASSWORD_RULES = [
  {label: 'At least 8 characters', test: (p: string) => p.length >= 8},
  {label: 'One uppercase letter (A-Z)', test: (p: string) => /[A-Z]/.test(p)},
  {label: 'One lowercase letter (a-z)', test: (p: string) => /[a-z]/.test(p)},
  {label: 'One number (0-9)', test: (p: string) => /[0-9]/.test(p)},
  {label: 'One special character (!@#$%^&*()-_+=)', test: (p: string) => /[^A-Za-z0-9\s]/.test(p)},
  {label: 'No spaces', test: (p: string) => p.length > 0 && !/\s/.test(p)}
] as const;

export function isPasswordValid(password: string) {
  return PASSWORD_RULES.every(rule => rule.test(password));
}

const LEVELS = [
  {max: 3, label: 'Weak', bar: 'bg-red-500', text: 'text-red-700'},
  {max: 5, label: 'Fair', bar: 'bg-amber-500', text: 'text-amber-700'},
  {max: 6, label: 'Strong', bar: 'bg-leaf', text: 'text-leaf'}
];

/** Live password requirements plus a strength bar. */
export function PasswordChecklist({password, id}: {password: string; id?: string}) {
  const results = PASSWORD_RULES.map(rule => ({label: rule.label, met: rule.test(password)}));
  const score = results.filter(r => r.met).length;
  const level = LEVELS.find(l => score <= l.max) ?? LEVELS[LEVELS.length - 1];
  const empty = password.length === 0;

  return (
    <div id={id} className="pt-1">
      <ul className="space-y-1" aria-label="Password requirements">
        {results.map(rule => (
          <li
            key={rule.label}
            className={cn(
              'flex items-center gap-2 text-[14px]',
              rule.met ? 'text-leaf' : 'text-ink-soft'
            )}
          >
            {rule.met ? (
              <Check aria-hidden="true" size={15} strokeWidth={2.5} className="shrink-0" />
            ) : (
              <X
                aria-hidden="true"
                size={15}
                strokeWidth={2.5}
                className={cn('shrink-0', empty ? 'text-ink-soft/60' : 'text-red-600')}
              />
            )}
            <span>{rule.label}</span>
            <span className="sr-only">{rule.met ? '(done)' : '(not yet)'}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center gap-3">
        <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
          <div
            className={cn('h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none', level.bar)}
            style={{width: `${(score / PASSWORD_RULES.length) * 100}%`}}
          />
        </div>
        <p aria-live="polite" className={cn('w-14 text-right text-[14px] font-semibold', empty ? 'text-ink-soft' : level.text)}>
          {empty ? '' : level.label}
        </p>
      </div>
    </div>
  );
}
