'use client';

import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {Input} from '@/components/ui/input';
import {changePassword} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import {PasswordChecklist, isPasswordValid} from '@/components/auth/PasswordChecklist';
import {Field, NekoButton, Notice, PageHeader, Panel, fieldClass} from '@/components/admin/ui';
import {toast} from 'sonner';

export function MyAccountPanel() {
  const {data: me} = useMeQuery();
  if (!me) return null;
  const user = me.user;

  const rows = [
    {label: 'Name', value: `${user.firstName} ${user.lastName}`},
    {label: 'Email', value: user.email},
    {label: 'Role', value: ROLE_LABELS[user.role]},
    ...(user.department ? [{label: 'Department', value: DEPARTMENT_LABELS[user.department]}] : [])
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="My account" />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel title="Profile">
          <dl className="divide-y divide-ink/10">
            {rows.map(r => (
              <div key={r.label} className="flex justify-between gap-4 px-5 py-3.5">
                <dt className="text-[14px] text-ink-soft">{r.label}</dt>
                <dd className="text-right text-[15px] font-medium break-all">{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-ink/10 px-5 py-3.5 text-[13px] text-ink-soft">
            {user.role === 'super_admin'
              ? 'Your name and email come from the seed settings in the backend .env.'
              : user.role === 'pet_guardian'
                ? 'Update your name, contact details and household in Profile.'
                : 'Ask your Super Admin if your name, email or role needs to change.'}
          </p>
        </Panel>
        <ChangePasswordPanel />
      </div>
    </div>
  );
}

function ChangePasswordPanel() {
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

    setSaving(true);
    setError(null);
    try {
      await changePassword({currentPassword, newPassword});
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password changed', {description: 'Use it the next time you log in.'});
      await queryClient.invalidateQueries({queryKey: ['super-admin']}).catch(() => undefined);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not change your password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel title="Change password">
      <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
        <Field id="currentPassword" label="Current password">
          <Input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            className={fieldClass}
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            required
          />
        </Field>
        <Field id="newPassword" label="New password">
          <Input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            aria-describedby="password-rules"
            className={fieldClass}
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            required
          />
          <PasswordChecklist id="password-rules" password={newPassword} />
        </Field>
        <Field id="confirmPassword" label="Confirm new password">
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            className={fieldClass}
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            required
          />
        </Field>

        {error ? <Notice tone="error">{error}</Notice> : null}

        <NekoButton type="submit" loading={saving}>
          Change password
        </NekoButton>
      </form>
    </Panel>
  );
}
