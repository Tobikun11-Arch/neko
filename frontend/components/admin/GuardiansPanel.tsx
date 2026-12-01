'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Textarea} from '@/components/ui/textarea';
import {useDecideGuardian, useGuardian, useGuardians} from '@/lib/hooks/shelter/useShelter';
import type {VerificationStatus} from '@/lib/api/shelterApi';
import {fetchGuardianDocument} from '@/lib/api/shelterApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {LIVING_SPACE_LABELS, VERIFICATION_LABELS, formatDate, formatDateTime} from '@/lib/neko/labels';
import {DocumentPreview} from '@/components/admin/DocumentPreview';
import {BackLink, DetailList, Field, FilterChips, NekoButton, Notice, PageHeader, Panel, StatusDot, textareaClass, SkeletonRows, SkeletonPage} from '@/components/admin/ui';
import {toast} from 'sonner';

const BASE = '/admin/dashboard?tab=guardians';

export const verificationTone = (s: VerificationStatus) =>
  s === 'verified' ? 'ok' : s === 'pending' ? 'warn' : 'off';

export function GuardiansPanel() {
  const id = useSearchParams().get('id');
  return id ? <GuardianDetail id={id} /> : <GuardianList />;
}

function GuardianList() {
  const [status, setStatus] = useState<VerificationStatus | 'all'>('pending');
  const {data, isLoading, error} = useGuardians(status === 'all' ? undefined : status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pet Guardian verification"
        description="Check each guardian's valid ID and proof of income. Only verified guardians can apply to adopt."
      />
      <FilterChips
        label="Verification status"
        value={status}
        onChange={setStatus}
        options={[
          {value: 'pending', label: 'Waiting for review'},
          {value: 'verified', label: 'Verified'},
          {value: 'rejected', label: 'Needs new documents'},
          {value: 'not_submitted', label: 'Not submitted'},
          {value: 'all', label: 'All'}
        ]}
      />
      <Panel>
        {isLoading ? (
          <SkeletonRows media={false} />
        ) : error ? (
          <div className="p-5">
            <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load guardians.')}</Notice>
          </div>
        ) : !data?.length ? (
          <p className="px-5 py-6 text-[15px] text-ink-soft">
            {status === 'pending' ? 'No one is waiting for verification.' : 'No guardians here.'}
          </p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {data.map(g => (
              <li key={g.id} data-highlight={g.id}>
                <Link
                  href={`${BASE}&id=${g.id}`}
                  className="grid gap-2 px-5 py-3.5 hover:bg-cream/50 sm:grid-cols-[1.3fr_1fr_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{g.name}</p>
                    <p className="truncate text-[13px] text-ink-soft">{g.email}</p>
                  </div>
                  <p className="text-[14px] text-ink-soft">
                    {g.submittedAt ? `Submitted ${formatDate(g.submittedAt)}` : `Joined ${formatDate(g.joinedAt)}`}
                  </p>
                  <StatusDot tone={verificationTone(g.verificationStatus)}>
                    {VERIFICATION_LABELS[g.verificationStatus]}
                  </StatusDot>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function GuardianDetail({id}: {id: string}) {
  const {data, isLoading, error} = useGuardian(id);
  const decide = useDecideGuardian();
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (isLoading) return <SkeletonPage />;
  if (error || !data) return <Notice tone="error">{getFriendlyErrorMessage(error, 'Guardian not found.')}</Notice>;
  const g = data.guardian;

  const submit = (decision: 'approve' | 'reject') => {
    if (decision === 'reject' && !note.trim()) {
      setFormError('Write the reason so the guardian knows what to fix.');
      return;
    }
    setFormError(null);
    decide.mutate(
      {id, decision, note: note.trim()},
      {
        onSuccess: () =>
          toast.success(decision === 'approve' ? `${g.firstName} is verified` : `Asked ${g.firstName} for new documents`, {
            description: 'We emailed them about it.'
          }),
        onError: err => setFormError(getFriendlyErrorMessage(err, 'Could not save the decision.'))}
    );
  };

  return (
    <div className="space-y-6">
      <BackLink href={BASE}>All guardians</BackLink>
      <PageHeader
        title={`${g.firstName} ${g.lastName}`}
        description={
          <StatusDot tone={verificationTone(g.verificationStatus)}>
            {VERIFICATION_LABELS[g.verificationStatus]}
            {g.verificationSubmittedAt ? ` · submitted ${formatDateTime(g.verificationSubmittedAt)}` : ''}
          </StatusDot>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel title="Profile">
          <DetailList
            rows={[
              {label: 'Email', value: g.email},
              {label: 'Mobile', value: g.phone},
              {label: 'Address', value: g.address},
              {label: 'Home', value: g.livingSpace ? LIVING_SPACE_LABELS[g.livingSpace] : null},
              {label: 'Other pets', value: g.hasOtherPets ? 'Yes' : 'No'},
              {label: 'Children', value: g.hasChildren ? 'Yes' : 'No'},
              {label: 'Notes', value: g.householdNotes},
              {label: 'Applications', value: String(data.applicationCount)}
            ]}
          />
        </Panel>

        <div className="space-y-6">
          <Panel title="Documents">
            {g.documents.id && g.documents.income ? (
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <DocumentPreview key={`id-${g.verificationSubmittedAt}`} label="Valid ID" fetcher={() => fetchGuardianDocument(id, 'id')} />
                <DocumentPreview
                  key={`income-${g.verificationSubmittedAt}`}
                  label="Proof of income / occupation"
                  fetcher={() => fetchGuardianDocument(id, 'income')}
                />
              </div>
            ) : (
              <p className="px-5 py-6 text-[15px] text-ink-soft">No documents uploaded yet.</p>
            )}
          </Panel>

          {g.verificationStatus === 'pending' ? (
            <Panel title="Your decision">
              <div className="space-y-4 px-5 py-5">
                <Field id="note" label="Note to the guardian (required when rejecting)">
                  <Textarea
                    id="note"
                    className={textareaClass}
                    placeholder="e.g. The ID photo is blurry. Please upload a clearer one."
                    value={note}
                    onChange={e => setNote(e.target.value)}
                  />
                </Field>
                {formError ? <Notice tone="error">{formError}</Notice> : null}
                <div className="flex flex-wrap gap-3">
                  <NekoButton onClick={() => submit('approve')} loading={decide.isPending && decide.variables?.decision === 'approve'} disabled={decide.isPending}>
                    Verify guardian
                  </NekoButton>
                  <NekoButton variant="danger" onClick={() => submit('reject')} loading={decide.isPending && decide.variables?.decision === 'reject'} disabled={decide.isPending}>
                    Ask for new documents
                  </NekoButton>
                </div>
              </div>
            </Panel>
          ) : g.verificationNote ? (
            <Notice tone="info">Last note: {g.verificationNote}</Notice>
          ) : null}
        </div>
      </div>
    </div>
  );
}
