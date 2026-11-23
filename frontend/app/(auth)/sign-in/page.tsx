'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {login} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {getDashboardPath} from '@/lib/auth/redirects';
import {
  AuthButton,
  AuthField,
  AuthFooter,
  AuthHeading,
  AuthInput,
  AuthLink,
  AuthMessage,
  PasswordInput
} from '@/components/auth/AuthUI';

export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const result = await login({email, password});
      router.push(getDashboardPath(result.user.type));
    } catch (error) {
      setErrorMessage(getFriendlyErrorMessage(error, 'Failed to sign in'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <AuthHeading title="Welcome back">
        Pet Guardians and shelter staff both log in here.
      </AuthHeading>

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField id="email" label="Email">
          <AuthInput
            id="email"
            type="text"
            autoComplete="username"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </AuthField>

        <AuthField
          id="password"
          label="Password"
          aside={
            <Link
              href="/forgot-password"
              className="text-[14px] text-ink-soft underline-offset-4 hover:text-ember hover:underline"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </AuthField>

        {errorMessage ? <AuthMessage tone="error">{errorMessage}</AuthMessage> : null}

        <AuthButton type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </AuthButton>
      </form>

      <AuthFooter>
        Want to adopt? <AuthLink href="/sign-up">Become a Pet Guardian</AuthLink>
      </AuthFooter>
    </div>
  );
}
