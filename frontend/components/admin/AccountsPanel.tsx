'use client';

import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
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

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Shelter accounts</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Admins and Staff can&apos;t sign up. Create their accounts here and give them the
          temporary password; they set their own on first login.
        </p>
      </div>

      {issued ? <IssuedPasswordNotice issued={issued} onDone={() => setIssued(null)} /> : null}

      <CreateAccountForm onCreated={setIssued} />

      <section className="rounded-lg border bg-white">
        <h2 className="border-b px-5 py-3 text-sm font-semibold">All shelter accounts</h2>
        {isLoading ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">Loading accounts…</p>
        ) : listError ? (
          <p className="px-5 py-6 text-sm text-destructive">
            {getFriendlyErrorMessage(listError, 'Could not load accounts.')}
          </p>
        ) : (
          <ul className="divide-y">
            {accounts?.map(account => (
              <AccountRow key={account._id} account={account} onPasswordReset={setIssued} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CreateAccountForm({onCreated}: {onCreated: (issued: IssuedPassword) => void}) {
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
      setFirstName('');
      setLastName('');
      setEmail('');
      setDepartment(null);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not create the account.'));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border bg-white p-5">
      <h2 className="text-sm font-semibold">Create an account</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" value={firstName} onChange={e => setFirstName(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" value={lastName} onChange={e => setLastName(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label>Role</Label>
          <Select
            items={ROLE_ITEMS}
            value={role}
            onValueChange={value => value && setRole(value as AssignableRole)}
          >
            <SelectTrigger className="w-full" aria-label="Role">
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
        </div>
        {role === 'staff' ? (
          <div className="space-y-1.5">
            <Label>Department</Label>
            <Select
              items={DEPARTMENT_ITEMS}
              value={department}
              onValueChange={value => setDepartment((value as Department | null) ?? null)}
            >
              <SelectTrigger className="w-full" aria-label="Department">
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
          </div>
        ) : (
          <p className="self-end pb-1.5 text-xs text-muted-foreground">
            Admins oversee every department.
          </p>
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={createStaff.isPending} className="mt-5 h-9 px-4">
        {createStaff.isPending ? 'Creating…' : 'Create account'}
      </Button>
    </form>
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
  const locked = account.role === 'super_admin';

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, fallback));
    }
  };

  const toggleActive = () =>
    run(
      () => updateStaff.mutateAsync({id: account._id, data: {isActive: !account.isActive}}),
      'Could not update the account.'
    );

  const reset = () => {
    if (!window.confirm(`Give ${account.firstName} a new temporary password? Their current password stops working.`)) {
      return;
    }
    run(async () => {
      const result = await resetPassword.mutateAsync(account._id);
      onPasswordReset({email: account.email, password: result.temporaryPassword, reason: 'reset'});
    }, 'Could not reset the password.');
  };

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
      <div className="min-w-48 flex-1">
        <p className="text-sm font-semibold">
          {account.firstName} {account.lastName}
          {!account.isActive ? (
            <span className="ml-2 text-xs font-normal text-destructive">Deactivated</span>
          ) : account.mustChangePassword ? (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              Hasn&apos;t logged in yet
            </span>
          ) : null}
        </p>
        <p className="text-xs text-muted-foreground">{account.email}</p>
      </div>
      <p className="w-44 text-sm">
        {ROLE_LABELS[account.role]}
        {account.department ? (
          <span className="text-muted-foreground"> · {DEPARTMENT_LABELS[account.department]}</span>
        ) : null}
      </p>
      {locked ? (
        <p className="w-56 text-right text-xs text-muted-foreground">Seeded account</p>
      ) : (
        <div className="flex w-56 justify-end gap-2">
          <Button variant="outline" size="sm" onClick={reset} disabled={resetPassword.isPending}>
            Reset password
          </Button>
          <Button variant="outline" size="sm" onClick={toggleActive} disabled={updateStaff.isPending}>
            {account.isActive ? 'Deactivate' : 'Reactivate'}
          </Button>
        </div>
      )}
      {error ? (
        <p role="alert" className="w-full text-xs text-destructive">
          {error}
        </p>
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
    <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-5">
      <p className="text-sm font-semibold">
        {issued.reason === 'created' ? 'Account created' : 'Password reset'} for {issued.email}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Give them this temporary password. It is shown only once; they will be asked to change it
        when they log in.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <code className="rounded bg-white px-3 py-1.5 font-mono text-sm">{issued.password}</code>
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
