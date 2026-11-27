'use client';

import {confirmDialog} from '@/components/neko/ConfirmDialog';
import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type {Department} from '@/lib/api/authApi';
import type {AssignableRole, StaffAccount} from '@/lib/api/staffApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import {
  useCreateStaff,
  useResetStaffPassword,
  useStaffQuery,
  useUpdateStaff
} from '@/lib/hooks/staff/useStaff';
import {Field, NekoButton, Notice, PageHeader, Panel, StatusDot, fieldClass, SkeletonRows} from '@/components/admin/ui';
import {toast} from 'sonner';

const ROLE_ITEMS = [
  {value: 'staff', label: 'Staff'},
  {value: 'admin', label: 'Admin'}
];
const DEPARTMENT_ITEMS = (Object.keys(DEPARTMENT_LABELS) as Department[]).map(value => ({
  value,
  label: DEPARTMENT_LABELS[value]
}));

/** Shown once after creating an account or resetting a password */
type IssuedPassword = {email: string; password: string; reason: 'created' | 'reset'};

export function AccountsPanel() {
  const {data: accounts, isLoading, error: listError} = useStaffQuery();
  const [issued, setIssued] = useState<IssuedPassword | null>(null);
  const [showForm, setShowForm] = useState(false);

  const team = accounts?.filter(a => a.role !== 'super_admin') ?? [];
  const owners = accounts?.filter(a => a.role === 'super_admin') ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Accounts"
        description="Admins and Staff can't sign up. Create their account here and hand them the temporary password; they set their own the first time they log in."
        actions={
          showForm ? null : <NekoButton onClick={() => setShowForm(true)}>New account</NekoButton>
        }
      />

      {issued ? <IssuedPasswordNotice issued={issued} onDone={() => setIssued(null)} /> : null}

      {showForm ? (
        <CreateAccountForm
          onCreated={result => {
            setIssued(result);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : null}

      <Panel title={`Shelter team${accounts ? ` · ${team.length}` : ''}`}>
        {isLoading ? (
          <SkeletonRows media={false} />
        ) : listError ? (
          <div className="p-5">
            <Notice tone="error">{getFriendlyErrorMessage(listError, 'Could not load accounts.')}</Notice>
          </div>
        ) : team.length === 0 ? (
          <p className="px-5 py-6 text-[15px] text-ink-soft">
            No Admin or Staff accounts yet. Use <span className="font-semibold">New account</span>{' '}
            to add the first one.
          </p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {team.map(account => (
              <AccountRow key={account._id} account={account} onPasswordReset={setIssued} />
            ))}
          </ul>
        )}
      </Panel>

      {owners.length ? (
        <Panel title="Super Admin">
          <ul className="divide-y divide-ink/10">
            {owners.map(o => (
              <li key={o._id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <div>
                  <p className="text-[15px] font-semibold">
                    {o.firstName} {o.lastName}
                  </p>
                  <p className="text-[13px] text-ink-soft">{o.email}</p>
                </div>
                <p className="text-[13px] text-ink-soft">Created by the seed script · can&apos;t be changed here</p>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}

function RoleSelect({value, onChange}: {value: AssignableRole; onChange: (v: AssignableRole) => void}) {
  return (
    <Select items={ROLE_ITEMS} value={value} onValueChange={v => v && onChange(v as AssignableRole)}>
      <SelectTrigger className={`${fieldClass} w-full`} aria-label="Role">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLE_ITEMS.map(item => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DepartmentSelect({
  value,
  onChange
}: {
  value: Department | null;
  onChange: (v: Department | null) => void;
}) {
  return (
    <Select
      items={DEPARTMENT_ITEMS}
      value={value}
      onValueChange={v => onChange((v as Department | null) ?? null)}
    >
      <SelectTrigger className={`${fieldClass} w-full`} aria-label="Department">
        <SelectValue placeholder="Choose a department" />
      </SelectTrigger>
      <SelectContent>
        {DEPARTMENT_ITEMS.map(item => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function CreateAccountForm({
  onCreated,
  onCancel
}: {
  onCreated: (issued: IssuedPassword) => void;
  onCancel: () => void;
}) {
  const createStaff = useCreateStaff();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AssignableRole>('staff');
  const [department, setDepartment] = useState<Department | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'staff' && !department) {
      setError('Pick the department this staff member works in.');
      return;
    }
    setError(null);
    try {
      const result = await createStaff.mutateAsync({
        firstName,
        lastName,
        email,
        role,
        department: role === 'staff' ? department : null
      });
      onCreated({email: result.account.email, password: result.temporaryPassword, reason: 'created'});
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not create the account.'));
    }
  };

  return (
    <Panel title="New account">
      <form onSubmit={handleSubmit} className="px-5 py-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field id="firstName" label="First name">
            <Input id="firstName" className={fieldClass} value={firstName} onChange={e => setFirstName(e.target.value)} required />
          </Field>
          <Field id="lastName" label="Last name">
            <Input id="lastName" className={fieldClass} value={lastName} onChange={e => setLastName(e.target.value)} required />
          </Field>
          <Field id="email" label="Email">
            <Input id="email" type="email" className={fieldClass} value={email} onChange={e => setEmail(e.target.value)} required />
          </Field>
          <Field label="Role">
            <RoleSelect value={role} onChange={setRole} />
          </Field>
          {role === 'staff' ? (
            <Field label="Department">
              <DepartmentSelect value={department} onChange={setDepartment} />
            </Field>
          ) : (
            <p className="self-end pb-2.5 text-[13px] text-ink-soft">Admins oversee every department.</p>
          )}
        </div>

        {error ? (
          <div className="mt-4">
            <Notice tone="error">{error}</Notice>
          </div>
        ) : null}

        <div className="mt-5 flex gap-3">
          <NekoButton type="submit" loading={createStaff.isPending}>
            Create account
          </NekoButton>
          <NekoButton type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </NekoButton>
        </div>
      </form>
    </Panel>
  );
}

function AccountRow({
  account,
  onPasswordReset
}: {
  account: StaffAccount;
  onPasswordReset: (issued: IssuedPassword) => void;
}) {
  const updateStaff = useUpdateStaff();
  const resetPassword = useResetStaffPassword();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [role, setRole] = useState<AssignableRole>(account.role === 'admin' ? 'admin' : 'staff');
  const [department, setDepartment] = useState<Department | null>(account.department);

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setError(null);
    try {
      await action();
      return true;
    } catch (err) {
      setError(getFriendlyErrorMessage(err, fallback));
      return false;
    }
  };

  const save = async () => {
    if (role === 'staff' && !department) {
      setError('Pick a department for this staff member.');
      return;
    }
    const ok = await run(
      () =>
        updateStaff.mutateAsync({
          id: account._id,
          data: {role, department: role === 'staff' ? department : null}
        }),
      'Could not save the changes.'
    );
    if (ok) {
      setEditing(false);
      toast.success(`${account.firstName}'s role updated`);
    }
  };

  const toggleActive = async () => {
    if (
      account.isActive &&
      !(await confirmDialog({
        title: `Deactivate ${account.firstName}?`,
        description: "They're logged out everywhere and can't log in until you reactivate them.",
        confirmLabel: 'Deactivate',
        tone: 'danger'
      }))
    ) {
      return;
    }
    run(
      () => updateStaff.mutateAsync({id: account._id, data: {isActive: !account.isActive}}),
      'Could not update the account.'
    ).then(ok => {
      if (ok) {
        toast.success(account.isActive ? `${account.firstName} is deactivated` : `${account.firstName} is active again`, {
          description: account.isActive ? 'They were logged out everywhere.' : undefined
        });
      }
    });
  };

  const reset = async () => {
    if (
      !(await confirmDialog({
        title: `Reset ${account.firstName}'s password?`,
        description: 'They get a new temporary password and their current one stops working.',
        confirmLabel: 'Reset password'
      }))
    ) {
      return;
    }
    run(async () => {
      const result = await resetPassword.mutateAsync(account._id);
      onPasswordReset({email: account.email, password: result.temporaryPassword, reason: 'reset'});
    }, 'Could not reset the password.');
  };

  return (
    <li className="px-5 py-4">
      <div className="grid gap-3 md:grid-cols-[1.3fr_1fr_auto] md:items-center">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">
            {account.firstName} {account.lastName}
          </p>
          <p className="truncate text-[13px] text-ink-soft">{account.email}</p>
        </div>

        {editing ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <RoleSelect value={role} onChange={setRole} />
            {role === 'staff' ? <DepartmentSelect value={department} onChange={setDepartment} /> : null}
          </div>
        ) : (
          <div>
            <p className="text-[15px]">
              {ROLE_LABELS[account.role]}
              {account.department ? (
                <span className="text-ink-soft"> · {DEPARTMENT_LABELS[account.department]}</span>
              ) : null}
            </p>
            {!account.isActive ? (
              <StatusDot tone="off">Deactivated</StatusDot>
            ) : account.mustChangePassword ? (
              <StatusDot tone="warn">Hasn&apos;t logged in yet</StatusDot>
            ) : (
              <StatusDot tone="ok">Active</StatusDot>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2 md:justify-end">
          {editing ? (
            <>
              <NekoButton size="sm" onClick={save} disabled={updateStaff.isPending}>
                Save
              </NekoButton>
              <NekoButton
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditing(false);
                  setRole(account.role === 'admin' ? 'admin' : 'staff');
                  setDepartment(account.department);
                  setError(null);
                }}
              >
                Cancel
              </NekoButton>
            </>
          ) : (
            <>
              <NekoButton size="sm" variant="secondary" onClick={() => setEditing(true)}>
                Edit role
              </NekoButton>
              <NekoButton size="sm" variant="secondary" onClick={reset} loading={resetPassword.isPending}>
                Reset password
              </NekoButton>
              <NekoButton
                size="sm"
                variant={account.isActive ? 'danger' : 'secondary'}
                onClick={toggleActive}
                loading={updateStaff.isPending}
              >
                {account.isActive ? 'Deactivate' : 'Reactivate'}
              </NekoButton>
            </>
          )}
        </div>
      </div>
      {error ? (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}
    </li>
  );
}

function IssuedPasswordNotice({issued, onDone}: {issued: IssuedPassword; onDone: () => void}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issued.password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section role="status" className="rounded-xl border border-ink/10 bg-white px-5 py-5">
      <p className="text-[15px] font-semibold">
        {issued.reason === 'created' ? 'Account created' : 'Password reset'} for {issued.email}
      </p>
      <p className="mt-1 text-[14px] text-ink-soft">
        Give them this temporary password. It&apos;s shown only once, and they&apos;ll be asked to
        change it when they log in.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <code className="rounded-lg bg-white px-3.5 py-2 font-mono text-[15px]">{issued.password}</code>
        <NekoButton size="sm" variant="secondary" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </NekoButton>
        <NekoButton size="sm" variant="ghost" onClick={onDone}>
          Done
        </NekoButton>
      </div>
    </section>
  );
}
