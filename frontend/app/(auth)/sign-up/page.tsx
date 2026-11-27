'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {registerCustomer} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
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
import {GoogleSignInButton} from '@/components/auth/GoogleSignInButton';
import {PasswordChecklist, isPasswordValid} from '@/components/auth/PasswordChecklist';
import {toast} from 'sonner';

export default function SignUpPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!isPasswordValid(password)) {
      setErrorMessage("Your password doesn't meet all the requirements yet.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please try again.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await registerCustomer({firstName, lastName, username, email, password});
      toast.success('Account created', {description: 'We emailed you a 6-digit code.'});
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (error) {
      setErrorMessage(
        getFriendlyErrorMessage(error, 'Unable to create your account. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <AuthHeading title="Become a Pet Guardian">
        Create an account to apply for adoption. After signing up you&apos;ll upload a valid ID so
        we can verify you.
      </AuthHeading>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <AuthField id="firstName" label="First name">
            <AuthInput
              id="firstName"
              autoComplete="given-name"
              placeholder="Juan"
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </AuthField>
          <AuthField id="lastName" label="Last name">
            <AuthInput
              id="lastName"
              autoComplete="family-name"
              placeholder="Dela Cruz"
              value={lastName}
              onChange={e => setLastName(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </AuthField>
        </div>

        <AuthField id="username" label="Username">
          <AuthInput
            id="username"
            autoComplete="username"
            placeholder="juandc"
            value={username}
            onChange={e => setUsername(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </AuthField>

        <AuthField id="email" label="Email" hint="We'll send a 6-digit code to confirm it.">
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

        <AuthField id="password" label="Password">
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-describedby="password-rules"
            value={password}
            onChange={e => setPassword(e.target.value)}
            disabled={isSubmitting}
            required
          />
          <PasswordChecklist id="password-rules" password={password} />
        </AuthField>

        <AuthField id="confirmPassword" label="Confirm password">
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

        <AuthButton type="submit" loading={isSubmitting}>
          Create account
        </AuthButton>
      </form>

      <GoogleSignInButton context="signup" />

      <AuthFooter>
        Already have an account? <AuthLink href="/sign-in">Log in</AuthLink>
      </AuthFooter>
    </div>
  );
}
