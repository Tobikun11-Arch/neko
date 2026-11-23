'use client';

import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {changePassword, type MeUser} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {meQueryKey} from '@/lib/hooks/auth/useMeQuery';
import {NekoLogo} from '@/components/neko/Logo';
import {NekoButton} from '@/components/admin/ui';
import {PasswordChecklist, isPasswordValid} from '@/components/auth/PasswordChecklist';
import {toast} from 'sonner';

/**
 * Shown instead of the dashboard when a shelter account still has the
 * temporary password the Super Admin gave them.
 */
export function ChangeTemporaryPassword({user}: {user: MeUser}) {
  const queryClient = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!isPasswordValid(newPassword)) {
      setError("Your new password doesn't meet all the requirements yet.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choose a password different from the temporary one.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await changePassword({currentPassword, newPassword});
      toast.success(`Welcome to Neko, ${user.firstName}!`, {description: 'Your new password is set.'});
      await queryClient.invalidateQueries({queryKey: meQueryKey});
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not change your password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-6 font-body text-ink">
      <div className="w-full max-w-sm">
        <NekoLogo />
        <h1 className="mt-8 font-display text-3xl font-semibold tracking-tight">
          Welcome, {user.firstName}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
          You signed in with a temporary password. Set your own password before using the
          dashboard.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="current">Temporary password</Label>
            <Input
              id="current"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new">New password</Label>
            <Input
              id="new"
              type="password"
              autoComplete="new-password"
              aria-describedby="password-rules"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              required
            />
            <PasswordChecklist id="password-rules" password={newPassword} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <NekoButton type="submit" loading={saving} className="w-full">
            Set my password
          </NekoButton>
        </form>
      </div>
    </div>
  );
}
