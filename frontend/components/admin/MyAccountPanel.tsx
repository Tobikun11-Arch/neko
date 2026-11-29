'use client';

import {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {Camera} from 'lucide-react';
import {useQueryClient} from '@tanstack/react-query';
import {Input} from '@/components/ui/input';
import {changePassword, removeAvatar, uploadAvatar} from '@/lib/api/authApi';
import type {MeUser} from '@/lib/api/authApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {meQueryKey, useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import {PasswordChecklist, isPasswordValid} from '@/components/auth/PasswordChecklist';
import {Field, NekoButton, Notice, PageHeader, Panel, fieldClass} from '@/components/admin/ui';
import {toast} from 'sonner';
import {Avatar} from '@/components/neko/Avatar';
import {cn} from '@/lib/utils';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO = 5 * 1024 * 1024;

/** My account for every role: profile card with photo, then password */
export function MyAccountPanel() {
  const {data: me} = useMeQuery();
  if (!me) return null;
  const user = me.user;

  const details = [
    {label: 'Email', value: user.email},
    {label: 'Role', value: ROLE_LABELS[user.role]},
    ...(user.department ? [{label: 'Department', value: DEPARTMENT_LABELS[user.department]}] : [])
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="My account" description="Your photo, how you sign in, and your password." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel>
          <div className="flex flex-col items-center px-6 pt-8 pb-6 text-center">
            <ProfilePhoto user={user} />
            <h2 className="mt-4 font-display text-2xl font-semibold">
              {user.firstName} {user.lastName}
            </h2>
            <p className="mt-0.5 text-[14px] text-ink-soft">
              {ROLE_LABELS[user.role]}
              {user.department ? ` · ${DEPARTMENT_LABELS[user.department]}` : ''}
            </p>
          </div>
          <dl className="divide-y divide-ink/10 border-t border-ink/10">
            {details.map(r => (
              <div key={r.label} className="flex justify-between gap-4 px-5 py-3.5">
                <dt className="text-[14px] text-ink-soft">{r.label}</dt>
                <dd className="text-right text-[15px] font-medium break-all">{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-ink/10 px-5 py-3.5 text-[13px] text-ink-soft">
            {user.role === 'super_admin' ? (
              'Your name and email come from the seed settings in the backend .env.'
            ) : user.role === 'pet_guardian' ? (
              <>
                Update your name, contact details and household in{' '}
                <Link href="/dashboard?tab=profile" className="font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                  Profile
                </Link>
                .
              </>
            ) : (
              'Ask your Super Admin if your name, email or role needs to change.'
            )}
          </p>
        </Panel>
        <ChangePasswordPanel />
      </div>
    </div>
  );
}

/** Photo with change and remove. Shows the chosen file right away while it uploads. */
function ProfilePhoto({user}: {user: MeUser}) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);

  // the preview is a blob URL: free it when it is replaced or the card goes away
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const refresh = () => queryClient.invalidateQueries({queryKey: meQueryKey});

  const choose = async (file: File | undefined) => {
    if (input.current) input.current.value = ''; // picking the same file again still fires
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return toast.error('Choose a JPG, PNG or WEBP photo.');
    if (file.size > MAX_PHOTO) return toast.error('That photo is over 5 MB. Choose a smaller one.');
    setPreview(URL.createObjectURL(file));
    setBusy('upload');
    try {
      await uploadAvatar(file);
      await refresh();
      toast.success('Photo updated');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not upload your photo.'));
    } finally {
      setPreview(null);
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy('remove');
    try {
      await removeAvatar();
      await refresh();
      toast.success('Photo removed');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not remove your photo.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="relative">
        <Avatar user={{...user, avatar: preview ?? user.avatar}} className={cn('size-28 text-3xl', busy && 'opacity-60')} />
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy !== null}
          aria-label={user.avatar ? 'Change photo' : 'Add a photo'}
          className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-white bg-ember text-white transition-colors hover:bg-ink disabled:opacity-60"
        >
          <Camera size={16} strokeWidth={2} />
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={e => choose(e.target.files?.[0])}
      />
      <div className="mt-3 flex items-center gap-4 text-[13px]">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy !== null}
          className="font-medium text-ember underline-offset-4 hover:underline disabled:opacity-60"
        >
          {busy === 'upload' ? 'Uploading…' : user.avatar ? 'Change photo' : 'Add a photo'}
        </button>
        {user.avatar ? (
          <button
            type="button"
            onClick={remove}
            disabled={busy !== null}
            className="text-ink-soft underline-offset-4 hover:text-ink hover:underline disabled:opacity-60"
          >
            {busy === 'remove' ? 'Removing…' : 'Remove'}
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-[12px] text-ink-muted">JPG, PNG or WEBP, up to 5 MB</p>
    </>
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
