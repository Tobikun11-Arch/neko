'use client';

import {useMemo, useState, type FormEvent} from 'react';
import {useRouter, useSearchParams} from 'next/navigation';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator
} from '@/components/ui/input-otp';
import {
  resendPasswordResetCode,
  resendVerificationCode,
  verifyCustomerEmail,
  verifyPasswordResetCode
} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {
  AuthButton,
  AuthFooter,
  AuthHeading,
  AuthLink,
  AuthMessage
} from '@/components/auth/AuthUI';

const slotClass =
  'size-12 border-ink/20 bg-white text-lg font-semibold text-ink first:rounded-l-lg last:rounded-r-lg data-[active=true]:border-ember data-[active=true]:ring-2 data-[active=true]:ring-ember/20 sm:size-14';

export default function VerifyEmailClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailFromQuery = searchParams.get('email') ?? '';
  const isResetMode = searchParams.get('mode') === 'reset';

  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => emailFromQuery.trim().length > 0 && code.trim().length === 6,
    [emailFromQuery, code]
  );

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (isResetMode) {
        await verifyPasswordResetCode({email: emailFromQuery.trim(), code: code.trim()});
        router.push(
          `/reset-password?email=${encodeURIComponent(emailFromQuery.trim())}&code=${code.trim()}`
        );
      } else {
        await verifyCustomerEmail({email: emailFromQuery.trim(), code: code.trim()});
        setSuccessMessage('Your email is verified. You can now log in.');
        router.push('/sign-in');
      }
    } catch (error) {
      setErrorMessage(getFriendlyErrorMessage(error, 'Verification failed.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (isResending) return;

    setIsResending(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (isResetMode) {
        await resendPasswordResetCode({email: emailFromQuery.trim()});
      } else {
        await resendVerificationCode({email: emailFromQuery.trim()});
      }
      setSuccessMessage('We sent a new code. Check your inbox (and spam folder).');
    } catch (error) {
      setErrorMessage(getFriendlyErrorMessage(error, 'Failed to resend code.'));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-8">
      <AuthHeading title={isResetMode ? 'Check your email' : 'Confirm your email'}>
        Enter the 6-digit code we sent to{' '}
        <span className="text-ink">{emailFromQuery || 'your email'}</span>.
        {isResetMode ? ' Then you can set a new password.' : ' It expires in 10 minutes.'}
      </AuthHeading>

      <form onSubmit={handleVerify} className="space-y-5">
        <div className="flex justify-center">
          <InputOTP
            id="otp"
            aria-label="6-digit code"
            maxLength={6}
            value={code}
            onChange={(value: string) => setCode(value.replace(/\D/g, '').slice(0, 6))}
            disabled={isSubmitting}
            autoComplete="one-time-code"
            containerClassName="gap-2"
          >
            <InputOTPGroup>
              {[0, 1, 2].map(i => (
                <InputOTPSlot key={i} index={i} className={slotClass} />
              ))}
            </InputOTPGroup>
            <InputOTPSeparator className="text-ink-soft" />
            <InputOTPGroup>
              {[3, 4, 5].map(i => (
                <InputOTPSlot key={i} index={i} className={slotClass} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        {errorMessage ? <AuthMessage tone="error">{errorMessage}</AuthMessage> : null}
        {successMessage ? <AuthMessage tone="success">{successMessage}</AuthMessage> : null}

        <AuthButton type="submit" disabled={isSubmitting || !canSubmit}>
          {isSubmitting ? 'Checking…' : isResetMode ? 'Continue' : 'Confirm email'}
        </AuthButton>

        <AuthButton
          type="button"
          variant="secondary"
          onClick={handleResend}
          disabled={isResending || emailFromQuery.trim().length === 0}
        >
          {isResending ? 'Sending…' : 'Send a new code'}
        </AuthButton>
      </form>

      <AuthFooter>
        {isResetMode ? 'Remembered it?' : 'Already confirmed?'}{' '}
        <AuthLink href="/sign-in">Log in</AuthLink>
      </AuthFooter>
    </div>
  );
}
