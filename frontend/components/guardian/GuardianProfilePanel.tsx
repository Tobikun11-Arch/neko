'use client';

import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {Checkbox} from '@/components/ui/checkbox';
import {useMyProfile, useSubmitVerification, useUpdateMyProfile} from '@/lib/hooks/guardian/useGuardian';
import {fetchMyDocument} from '@/lib/api/guardianApi';
import type {GuardianProfile, LivingSpace} from '@/lib/api/shelterApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {LIVING_SPACE_LABELS, VERIFICATION_LABELS, formatDateTime} from '@/lib/neko/labels';
import {SimpleSelect} from '@/components/admin/SimpleSelect';
import {DocumentPreview} from '@/components/admin/DocumentPreview';
import {Dropzone} from '@/components/neko/Dropzone';

const DOC_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
import {verificationTone} from '@/components/admin/GuardiansPanel';
import {Field, NekoButton, Notice, PageHeader, Panel, StatusDot, fieldClass, textareaClass, SkeletonPage} from '@/components/admin/ui';
import {toast} from 'sonner';

export function GuardianProfilePanel() {
  const {data: profile, isLoading, error} = useMyProfile();
  if (isLoading) return <SkeletonPage />;
  if (error || !profile) return <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load your profile.')}</Notice>;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Profile"
        description="Our Adoption team uses this to match animals with the right home. Only shelter staff can see it."
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <ProfileForm key={profile.id} profile={profile} />
        <VerificationPanel profile={profile} />
      </div>
    </div>
  );
}

function ProfileForm({profile}: {profile: GuardianProfile}) {
  const update = useUpdateMyProfile();
  const [livingSpace, setLivingSpace] = useState<LivingSpace | null>(profile.livingSpace);
  const [hasOtherPets, setHasOtherPets] = useState(profile.hasOtherPets);
  const [hasChildren, setHasChildren] = useState(profile.hasChildren);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!livingSpace) return setError('Choose the type of home you live in.');
    setError(null);
    const f = new FormData(e.currentTarget);
    update.mutate(
      {
        firstName: String(f.get('firstName') ?? ''),
        lastName: String(f.get('lastName') ?? ''),
        phone: String(f.get('phone') ?? '').replace(/\s/g, ''),
        address: String(f.get('address') ?? ''),
        householdNotes: String(f.get('householdNotes') ?? ''),
        livingSpace,
        hasOtherPets,
        hasChildren
      },
      {
        onSuccess: () => toast.success('Profile saved'),
        onError: err => setError(getFriendlyErrorMessage(err, 'Could not save your profile.'))
      }
    );
  };

  return (
    <Panel title="Your details">
      <form onSubmit={submit} className="grid gap-4 px-5 py-5 sm:grid-cols-2">
        <Field id="firstName" label="First name">
          <Input id="firstName" name="firstName" className={fieldClass} defaultValue={profile.firstName} required />
        </Field>
        <Field id="lastName" label="Last name">
          <Input id="lastName" name="lastName" className={fieldClass} defaultValue={profile.lastName} required />
        </Field>
        <Field id="phone" label="Mobile number">
          <Input
            id="phone"
            name="phone"
            inputMode="tel"
            pattern="(\+63|0)9[0-9]{9}"
            title="PH mobile number like 09171234567 or +639171234567"
            className={fieldClass}
            placeholder="09171234567"
            defaultValue={profile.phone}
            onChange={e => {
              // digits plus one leading "+"; 13 chars for +639XXXXXXXXX, 11 for 09XXXXXXXXX
              const v = e.currentTarget.value.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
              e.currentTarget.value = v.slice(0, v.startsWith('+') ? 13 : 11);
            }}
            required
          />
        </Field>
        <Field label="Type of home">
          <SimpleSelect
            label="Type of home"
            value={livingSpace}
            onChange={setLivingSpace}
            placeholder="Choose one"
            options={(Object.keys(LIVING_SPACE_LABELS) as LivingSpace[]).map(v => ({value: v, label: LIVING_SPACE_LABELS[v]}))}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field id="address" label="Full address">
            <Input id="address" name="address" className={fieldClass} placeholder="House no., street, barangay, city" defaultValue={profile.address} required />
          </Field>
        </div>
        <label className="flex items-center gap-3 text-[15px]">
          <Checkbox checked={hasOtherPets} onCheckedChange={v => setHasOtherPets(Boolean(v))} />
          I have other pets
        </label>
        <label className="flex items-center gap-3 text-[15px]">
          <Checkbox checked={hasChildren} onCheckedChange={v => setHasChildren(Boolean(v))} />
          Children live with me
        </label>
        <div className="sm:col-span-2">
          <Field id="householdNotes" label="Anything else about your household (optional)">
            <Textarea id="householdNotes" name="householdNotes" className={textareaClass} defaultValue={profile.householdNotes} />
          </Field>
        </div>
        <div className="space-y-3 sm:col-span-2">
          {error ? <Notice tone="error">{error}</Notice> : null}
          <NekoButton type="submit" loading={update.isPending}>
            Save profile
          </NekoButton>
        </div>
      </form>
    </Panel>
  );
}

function VerificationPanel({profile}: {profile: GuardianProfile}) {
  const submit = useSubmitVerification();
  const [error, setError] = useState<string | null>(null);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [incomeFile, setIncomeFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const status = profile.verificationStatus;
  const canUpload = status === 'not_submitted' || status === 'rejected';

  const upload = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!idFile || !incomeFile) return setError('Add both files before submitting.');
    const form = new FormData();
    form.set('idDocument', idFile);
    form.set('incomeDocument', incomeFile);
    setProgress(0);
    submit.mutate({form, onProgress: setProgress}, {
      onSettled: () => setProgress(null),
      onSuccess: () =>
        toast.success('Documents sent', {description: "Our Adoption team will check them and email you."}),
      onError: err => setError(getFriendlyErrorMessage(err, 'Could not upload your documents.'))
    });
  };


  return (
    <div id="verification" data-highlight="verification" className="scroll-mt-6">
      <Panel title="Verification">
        <div className="space-y-4 px-5 py-5">
          <StatusDot tone={verificationTone(status)}>
            {VERIFICATION_LABELS[status]}
            {profile.verificationSubmittedAt && status === 'pending' ? ` · sent ${formatDateTime(profile.verificationSubmittedAt)}` : ''}
          </StatusDot>

          {status === 'verified' ? (
            <p className="text-[15px]">You&apos;re verified. You can apply for any animal marked Available.</p>
          ) : status === 'pending' ? (
            <p className="text-[15px]">Our Adoption team is checking your documents. We&apos;ll email you when it&apos;s done.</p>
          ) : null}
          {status === 'rejected' && profile.verificationNote ? (
            <Notice tone="error">What to fix: {profile.verificationNote}</Notice>
          ) : null}

          {canUpload ? (
            profile.profileComplete ? (
              <form onSubmit={upload} className="space-y-4">
                <Dropzone
                  label="Valid ID (UMID, driver's license, passport, national ID…)"
                  hint="JPG, PNG, WEBP or PDF · up to 5 MB"
                  accept={DOC_TYPES}
                  value={idFile}
                  onChange={setIdFile}
                  progress={progress}
                />
                <Dropzone
                  label="Proof of occupation or income (payslip, COE, business permit…)"
                  hint="JPG, PNG, WEBP or PDF · up to 5 MB"
                  accept={DOC_TYPES}
                  value={incomeFile}
                  onChange={setIncomeFile}
                  progress={progress}
                />
                <p className="text-[13px] text-ink-soft">Only Neko&apos;s Adoption team can see these files.</p>
                {error ? <Notice tone="error">{error}</Notice> : null}
                <NekoButton type="submit" loading={submit.isPending}>
                  Submit for verification
                </NekoButton>
              </form>
            ) : (
              <Notice tone="info">Save your profile details first, then upload your documents here.</Notice>
            )
          ) : null}

          {!canUpload && profile.documents.id && profile.documents.income ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <DocumentPreview key={`id-${profile.verificationSubmittedAt}`} label="Valid ID" fetcher={() => fetchMyDocument('id')} />
              <DocumentPreview key={`inc-${profile.verificationSubmittedAt}`} label="Proof of income" fetcher={() => fetchMyDocument('income')} />
            </div>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}
