'use client';

import {confirmDialog} from '@/components/neko/ConfirmDialog';
import {useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {useApplication, useApplicationAction, useApplications} from '@/lib/hooks/shelter/useShelter';
import type {ApplicationStatus} from '@/lib/api/shelterApi';
import {canUse, isAdminLevel} from '@/lib/auth/permissions';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {
  APPLICATION_LABELS,
  LIVING_SPACE_LABELS,
  VERIFICATION_LABELS,
  assetUrl,
  formatDate,
  formatDateTime
} from '@/lib/neko/labels';
import {BackLink, DetailList, Field, FilterChips, NekoButton, Notice, PageHeader, Panel, StatusDot, fieldClass, textareaClass, SkeletonRows, SkeletonPage} from '@/components/admin/ui';
import {toast} from 'sonner';

const BASE = '/admin/dashboard?tab=applications';

type Bucket = 'new' | 'in_progress' | 'awaiting_decision' | 'approved' | 'done';
const BUCKETS: Record<Bucket, {label: string; statuses: ApplicationStatus[]}> = {
  new: {label: 'New', statuses: ['submitted']},
  in_progress: {label: 'In review', statuses: ['under_review', 'interview_scheduled']},
  awaiting_decision: {label: 'Waiting for Admin', statuses: ['recommended']},
  approved: {label: 'Approved — ready for handover', statuses: ['approved']},
  done: {label: 'Closed', statuses: ['completed', 'rejected', 'withdrawn', 'closed']}
};

export const applicationTone = (s: ApplicationStatus) =>
  s === 'approved' || s === 'completed'
    ? 'ok'
    : s === 'rejected' || s === 'withdrawn' || s === 'closed'
      ? 'off'
      : 'warn';

export function ApplicationsPanel() {
  const id = useSearchParams().get('id');
  return id ? <ApplicationDetailView id={id} /> : <ApplicationList />;
}

function ApplicationList() {
  const {data: me} = useMeQuery();
  const highlight = useSearchParams().get('highlight');
  const [picked, setBucket] = useState<Bucket | null>(null);
  const {data: all, isLoading, error} = useApplications();
  // opened from a notification: start on the stage that application is in
  const target = all?.find(a => a.id === highlight);
  const bucket: Bucket =
    picked ??
    (target ? (Object.keys(BUCKETS) as Bucket[]).find(b => BUCKETS[b].statuses.includes(target.status)) : undefined) ??
    (isAdminLevel(me?.user) ? 'awaiting_decision' : 'new');
  const shown = all?.filter(a => BUCKETS[bucket].statuses.includes(a.status)) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Adoption applications"
        description="Adoption staff review and recommend. An Admin gives the final approval. After the visit, mark the adoption complete."
      />
      <FilterChips
        label="Application stage"
        value={bucket}
        onChange={setBucket}
        options={(Object.keys(BUCKETS) as Bucket[]).map(b => ({
          value: b,
          label: BUCKETS[b].label,
          count: all?.filter(a => BUCKETS[b].statuses.includes(a.status)).length
        }))}
      />
      <Panel>
        {isLoading ? (
          <SkeletonRows media={true} />
        ) : error ? (
          <div className="p-5">
            <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load applications.')}</Notice>
          </div>
        ) : shown.length === 0 ? (
          <p className="px-5 py-6 text-[15px] text-ink-soft">Nothing in this stage.</p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {shown.map(a => {
              const photo = assetUrl(a.animal?.photo);
              return (
                <li key={a.id} data-highlight={a.id}>
                  <Link
                    href={`${BASE}&id=${a.id}`}
                    className="grid grid-cols-[3rem_1fr] items-center gap-4 px-5 py-3.5 hover:bg-cream/50 sm:grid-cols-[3rem_1.3fr_1fr_auto]"
                  >
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" className="size-12 rounded-lg object-cover" />
                    ) : (
                      <div className="size-12 rounded-lg bg-cream" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[15px]">
                        <span className="font-semibold">{a.guardianName}</span> for{' '}
                        <span className="font-semibold">{a.animal?.name ?? 'an animal'}</span>
                      </p>
                      <p className="text-[13px] text-ink-soft">Applied {formatDate(a.createdAt)}</p>
                    </div>
                    <p className="hidden text-[14px] text-ink-soft sm:block">
                      {a.interviewAt && a.status === 'interview_scheduled' ? `Visit ${formatDateTime(a.interviewAt)}` : ''}
                    </p>
                    <div className="col-span-2 sm:col-span-1">
                      <StatusDot tone={applicationTone(a.status)}>{APPLICATION_LABELS[a.status]}</StatusDot>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function ApplicationDetailView({id}: {id: string}) {
  const {data: me} = useMeQuery();
  const {data, isLoading, error} = useApplication(id);

  if (isLoading) return <SkeletonPage />;
  if (error || !data) return <Notice tone="error">{getFriendlyErrorMessage(error, 'Application not found.')}</Notice>;
  const {application: app, guardian: g, animal} = data;
  const photo = assetUrl(animal?.photo);

  return (
    <div className="space-y-6">
      <BackLink href={BASE}>All applications</BackLink>
      <PageHeader
        title={`${g ? `${g.firstName} ${g.lastName}` : 'Guardian'} for ${animal?.name ?? 'an animal'}`}
        description={<StatusDot tone={applicationTone(app.status)}>{APPLICATION_LABELS[app.status]}</StatusDot>}
      />

      <ApplicationActions
        id={id}
        status={app.status}
        canReview={canUse(me?.user, 'adoption')}
        canDecide={isAdminLevel(me?.user)}
        animalName={animal?.name ?? 'the animal'}
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Panel title="Their answers">
            <DetailList
              rows={[
                {label: 'Why adopt', value: app.reason},
                {label: 'Pet experience', value: app.experience},
                {label: 'Where it will live', value: app.livingSituation},
                {label: 'Caretaker', value: app.caretaker},
                {label: 'Interview / visit', value: app.interviewAt ? formatDateTime(app.interviewAt) : null}
              ]}
            />
          </Panel>
          <Panel title="History">
            <ol className="divide-y divide-ink/10">
              {app.history.map((h, i) => (
                <li key={i} className="px-5 py-3">
                  <p className="text-[15px]">
                    <span className="font-semibold">{APPLICATION_LABELS[h.status]}</span>{' '}
                    <span className="text-ink-soft">· {h.byName}</span>
                  </p>
                  <p className="text-[13px] text-ink-soft">
                    {formatDateTime(h.at)}
                    {h.note ? ` · ${h.note}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          {animal ? (
            <Panel title="Animal">
              <div className="flex items-center gap-4 px-5 py-4">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt={animal.name} className="size-16 rounded-lg object-cover" />
                ) : null}
                <div>
                  <p className="text-[15px] font-semibold">{animal.name}</p>
                  <p className="text-[13px] text-ink-soft">
                    {animal.type === 'cat' ? 'Cat' : 'Dog'} · {animal.breed} · {animal.estimatedAge}
                  </p>
                  <Link href={`/admin/dashboard?tab=animals&id=${animal.id}`} className="text-[13px] font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                    Open animal record
                  </Link>
                </div>
              </div>
            </Panel>
          ) : null}
          {g ? (
            <Panel title="Guardian">
              <DetailList
                rows={[
                  {label: 'Verification', value: VERIFICATION_LABELS[g.verificationStatus]},
                  {label: 'Email', value: g.email},
                  {label: 'Mobile', value: g.phone},
                  {label: 'Address', value: g.address},
                  {label: 'Home', value: g.livingSpace ? LIVING_SPACE_LABELS[g.livingSpace] : null},
                  {label: 'Other pets', value: g.hasOtherPets ? 'Yes' : 'No'},
                  {label: 'Children', value: g.hasChildren ? 'Yes' : 'No'}
                ]}
              />
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ApplicationActions({
  id,
  status,
  canReview,
  canDecide,
  animalName
}: {
  id: string;
  status: ApplicationStatus;
  canReview: boolean;
  canDecide: boolean;
  animalName: string;
}) {
  const action = useApplicationAction();
  const [note, setNote] = useState('');
  const [interviewAt, setInterviewAt] = useState('');
  const [error, setError] = useState<string | null>(null);

  const done = (message: string) => () => {
    setNote('');
    setInterviewAt('');
    toast.success(message);
  };
  const STEP_MESSAGES = {
    under_review: 'Review started',
    interview_scheduled: 'Interview / visit scheduled — the guardian was emailed',
    recommended: 'Recommended to an Admin for approval',
    rejected: 'Application rejected — the guardian was emailed'
  } as const;
  const fail = (err: unknown) => setError(getFriendlyErrorMessage(err, 'Could not update the application.'));

  const step = (next: 'under_review' | 'interview_scheduled' | 'recommended' | 'rejected') => {
    setError(null);
    if (next === 'rejected' && !note.trim()) return setError('Write the reason for the guardian first.');
    if (next === 'interview_scheduled' && !interviewAt) return setError('Pick the interview or visit date and time.');
    action.mutate(
      {
        kind: 'step',
        id,
        data: {
          status: next,
          note: note.trim(),
          interviewAt: interviewAt ? new Date(interviewAt).toISOString() : undefined
        }
      },
      {onSuccess: done(STEP_MESSAGES[next]), onError: fail}
    );
  };

  const decide = (decision: 'approve' | 'reject') => {
    setError(null);
    if (decision === 'reject' && !note.trim()) return setError('Write the reason for the guardian first.');
    action.mutate({kind: 'decide', id, decision, note: note.trim()}, {
      onSuccess: done(decision === 'approve' ? 'Adoption approved — the guardian was emailed' : 'Application rejected'),
      onError: fail
    });
  };

  const complete = async () => {
    const ok = await confirmDialog({
      title: `Mark ${animalName} as adopted?`,
      description: `Only do this once ${animalName} has gone home and the agreement is signed. Any other applications for ${animalName} will be closed.`,
      confirmLabel: 'Mark adopted'
    });
    if (!ok) return;
    setError(null);
    action.mutate({kind: 'complete', id}, {onSuccess: () => toast.success(`${animalName} is officially adopted`), onError: fail});
  };

  // spinner on the button that was clicked; the others stay disabled meanwhile
  const busy = action.isPending ? action.variables : undefined;
  const stepping = (s: string) => busy?.kind === 'step' && busy.data.status === s;
  const deciding = (d: 'approve' | 'reject') => busy?.kind === 'decide' && busy.decision === d;

  const reviewStep = canReview && ['submitted', 'under_review', 'interview_scheduled'].includes(status);
  const decisionStep = canDecide && status === 'recommended';
  const handover = canReview && status === 'approved';

  if (!reviewStep && !decisionStep && !handover) {
    if (status === 'recommended') {
      return <Notice tone="info">Recommended. Waiting for an Admin to approve or reject.</Notice>;
    }
    return null;
  }

  return (
    <Panel title="Next step">
      <div className="space-y-4 px-5 py-5">
        {handover ? (
          <>
            <p className="text-[15px]">
              Approved. When the guardian visits, signs the agreement and takes {animalName} home, mark it complete.
            </p>
            <NekoButton onClick={complete} loading={busy?.kind === 'complete'} disabled={action.isPending}>
              Mark adopted
            </NekoButton>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="appNote" label={decisionStep ? 'Note to the guardian' : 'Note (required when rejecting)'}>
                <Textarea id="appNote" className={textareaClass} value={note} onChange={e => setNote(e.target.value)} />
              </Field>
              {reviewStep && status !== 'submitted' ? (
                <Field id="interviewAt" label="Interview / home visit">
                  <Input
                    id="interviewAt"
                    type="datetime-local"
                    className={fieldClass}
                    value={interviewAt}
                    onChange={e => setInterviewAt(e.target.value)}
                  />
                </Field>
              ) : null}
            </div>
            {error ? <Notice tone="error">{error}</Notice> : null}
            <div className="flex flex-wrap gap-3">
              {reviewStep && status === 'submitted' ? (
                <NekoButton onClick={() => step('under_review')} loading={stepping('under_review')} disabled={action.isPending}>
                  Start review
                </NekoButton>
              ) : null}
              {reviewStep && status !== 'submitted' ? (
                <>
                  <NekoButton variant="secondary" onClick={() => step('interview_scheduled')} loading={stepping('interview_scheduled')} disabled={action.isPending}>
                    {status === 'interview_scheduled' ? 'Reschedule visit' : 'Schedule interview / visit'}
                  </NekoButton>
                  <NekoButton onClick={() => step('recommended')} loading={stepping('recommended')} disabled={action.isPending}>
                    Recommend for approval
                  </NekoButton>
                </>
              ) : null}
              {reviewStep ? (
                <NekoButton variant="danger" onClick={() => step('rejected')} loading={stepping('rejected')} disabled={action.isPending}>
                  Reject
                </NekoButton>
              ) : null}
              {decisionStep ? (
                <>
                  <NekoButton onClick={() => decide('approve')} loading={deciding('approve')} disabled={action.isPending}>
                    Approve adoption
                  </NekoButton>
                  <NekoButton variant="danger" onClick={() => decide('reject')} loading={deciding('reject')} disabled={action.isPending}>
                    Reject
                  </NekoButton>
                </>
              ) : null}
            </div>
          </>
        )}
        {handover && error ? <Notice tone="error">{error}</Notice> : null}
      </div>
    </Panel>
  );
}
