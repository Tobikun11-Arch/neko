'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {sendPasswordResetCode} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {
  AuthButton,
  AuthField,
  AuthFooter,
  AuthHeading,
  AuthInput,
  AuthLink,
  AuthMessage
} from '@/components/auth/AuthUI';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await sendPasswordResetCode({email: email.trim()});
      router.push(`/verify-email?email=${encodeURIComponent(email.trim())}&mode=reset`);
    } catch (error) {
      setErrorMessage(
        getFriendlyErrorMessage(error, 'Unable to send reset code. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <AuthHeading title="Forgot your password?">
        Enter the email on your Pet Guardian account and we&apos;ll send a 6-digit code to reset
        it.
      </AuthHeading>

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField id="email" label="Email">
          <AuthInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </AuthField>

        {errorMessage ? <AuthMessage tone="error">{errorMessage}</AuthMessage> : null}

        <AuthButton type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending code…' : 'Send code'}
        </AuthButton>
      </form>

      <AuthFooter>
        Remembered it? <AuthLink href="/sign-in">Log in</AuthLink>
      </AuthFooter>
      <p className="text-center text-[13px] text-ink-soft">
        Shelter staff: ask your Super Admin to reset your password.
      </p>
    </div>
  );
}
