'use client';

import {useState} from 'react';
import {useRouter, useSearchParams} from 'next/navigation';
import {resetPassword} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {
  AuthButton,
  AuthField,
  AuthFooter,
  AuthHeading,
  AuthLink,
  AuthMessage,
  PasswordInput
} from '@/components/auth/AuthUI';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailFromQuery = searchParams.get('email') ?? '';
  const codeFromQuery = searchParams.get('code') ?? '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please try again.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await resetPassword({
        email: emailFromQuery.trim(),
        code: codeFromQuery.trim(),
        newPassword: password
      });
      router.push('/sign-in');
    } catch (error) {
      setErrorMessage(
        getFriendlyErrorMessage(error, 'Unable to reset password. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <AuthHeading title="Set a new password">
        {emailFromQuery ? (
          <>
            For <span className="text-ink">{emailFromQuery}</span>.
          </>
        ) : (
          'Choose a new password for your account.'
        )}
      </AuthHeading>

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          id="password"
          label="New password"
          hint="8+ characters with an uppercase letter, a number and a symbol."
        >
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </AuthField>

        <AuthField id="confirmPassword" label="Confirm new password">
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </AuthField>

        {errorMessage ? <AuthMessage tone="error">{errorMessage}</AuthMessage> : null}

        <AuthButton type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save new password'}
        </AuthButton>
      </form>

      <AuthFooter>
        Remembered it? <AuthLink href="/sign-in">Log in</AuthLink>
      </AuthFooter>
    </div>
  );
}
