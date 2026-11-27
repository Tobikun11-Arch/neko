'use client';

import {useEffect, useRef, useState} from 'react';
import Script from 'next/script';
import {useRouter} from 'next/navigation';
import {useQueryClient} from '@tanstack/react-query';
import {loginWithGoogle} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {getDashboardPath} from '@/lib/auth/redirects';
import {meQueryKey} from '@/lib/hooks/auth/useMeQuery';
import {AuthMessage} from '@/components/auth/AuthUI';

/** The parts of Google Identity Services (accounts.google.com/gsi/client) we use */
type GoogleId = {
  initialize: (opts: {
    client_id: string;
    callback: (res: {credential?: string}) => void;
    ux_mode?: 'popup';
    context?: 'signin' | 'signup';
  }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: {accounts: {id: GoogleId}};
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/**
 * "Continue with Google" for Pet Guardians. Google gives the browser a signed ID
 * token; the backend checks it and starts our normal cookie session.
 * Hidden when NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set.
 */
export function GoogleSignInButton({context = 'signin'}: {context?: 'signin' | 'signup'}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!ready || !CLIENT_ID || !ref.current || !window.google) return;
    const gid = window.google.accounts.id;
    gid.initialize({
      client_id: CLIENT_ID,
      ux_mode: 'popup',
      context,
      callback: async ({credential}) => {
        if (!credential) return;
        setBusy(true);
        setError(null);
        try {
          const result = await loginWithGoogle(credential);
          await queryClient.invalidateQueries({queryKey: meQueryKey});
          router.push(getDashboardPath(result.user.type));
        } catch (err) {
          setError(getFriendlyErrorMessage(err, 'Google sign-in failed. Please try again.'));
          setBusy(false);
        }
      }
    });
    gid.renderButton(ref.current, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      text: context === 'signup' ? 'signup_with' : 'continue_with',
      logo_alignment: 'center',
      width: Math.min(ref.current.offsetWidth || 360, 400)
    });
  }, [ready, context, router, queryClient]);

  if (!CLIENT_ID) return null;

  return (
    <div className="space-y-4">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setReady(true)} /* also runs on every remount once loaded */ />
      <div className="flex items-center gap-3 text-[13px] text-ink-soft" aria-hidden>
        <span className="h-px flex-1 bg-ink/15" />
        or
        <span className="h-px flex-1 bg-ink/15" />
      </div>
      <div
        ref={ref}
        aria-busy={busy || undefined}
        className={busy ? 'pointer-events-none flex min-h-11 justify-center opacity-60' : 'flex min-h-11 justify-center'}
      />
      {error ? <AuthMessage tone="error">{error}</AuthMessage> : null}
    </div>
  );
}
