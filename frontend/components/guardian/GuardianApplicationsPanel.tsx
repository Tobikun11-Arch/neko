'use client';

import {confirmDialog} from '@/components/neko/ConfirmDialog';
import {useState} from 'react';
import Link from 'next/link';
import {useMyApplications, useWithdrawApplication} from '@/lib/hooks/guardian/useGuardian';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {APPLICATION_LABELS, assetUrl, formatDate, formatDateTime} from '@/lib/neko/labels';
import {applicationTone} from '@/components/admin/ApplicationsPanel';
import {NekoButton, Notice, PageHeader, Panel, StatusDot, SkeletonPage} from '@/components/admin/ui';
import {toast} from 'sonner';

const WITHDRAWABLE = ['submitted', 'under_review', 'interview_scheduled', 'recommended'];

export function GuardianApplicationsPanel() {
  const {data, isLoading, error} = useMyApplications();
  const withdraw = useWithdrawApplication();
  const [actionError, setActionError] = useState<string | null>(null);

  const doWithdraw = async (id: string, name: string) => {
    const ok = await confirmDialog({
      title: `Withdraw your application for ${name}?`,
      description: 'The shelter stops reviewing it. You can apply again later if they are still available.',
      confirmLabel: 'Withdraw',
      cancelLabel: 'Keep it',
      tone: 'danger'
    });
    if (!ok) return;
    setActionError(null);
    withdraw.mutate(id, {
      onSuccess: () => toast.success(`Application for ${name} withdrawn`),
      onError: err => setActionError(getFriendlyErrorMessage(err, 'Could not withdraw.'))
    });
  };

  return (
    <div className="space-y-8">
      <PageHeader title="My applications" description="Track each application from submitted to adopted." />
      {actionError ? <Notice tone="error">{actionError}</Notice> : null}
      {isLoading ? (
        <SkeletonPage />
      ) : error ? (
        <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load your applications.')}</Notice>
      ) : !data?.length ? (
        <Panel>
          <p className="px-5 py-6 text-[15px] text-ink-soft">
            You haven&apos;t applied yet.{' '}
            <Link href="/dashboard?tab=animals" className="font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
              Meet the animals
            </Link>
          </p>
        </Panel>
      ) : (
        <div className="space-y-4">
          {data.map(a => {
            const photo = assetUrl(a.animal?.photo);
            const name = a.animal?.name ?? 'the animal';
            return (
              <div key={a.id} data-highlight={a.id} className="rounded-xl">
              <Panel>
                <div className="grid gap-4 px-5 py-5 sm:grid-cols-[5rem_1fr_auto]">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt={name} className="size-20 rounded-lg object-cover" />
                  ) : (
                    <div className="size-20 rounded-lg bg-cream" />
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="text-[17px] font-semibold">{name}</p>
                    <StatusDot tone={applicationTone(a.status)}>{APPLICATION_LABELS[a.status]}</StatusDot>
                    <p className="text-[14px] text-ink-soft">Applied {formatDate(a.createdAt)}</p>
                    {a.status === 'interview_scheduled' && a.interviewAt ? (
                      <p className="text-[15px]">
                        Interview / home visit: <span className="font-semibold">{formatDateTime(a.interviewAt)}</span>
                      </p>
                    ) : null}
                    {a.status === 'approved' ? (
                      <p className="text-[15px]">
                        Approved! Visit the shelter in Bagtas to sign the adoption agreement and take {name} home.
                      </p>
                    ) : null}
                    {a.statusNote && ['rejected', 'approved', 'interview_scheduled', 'closed'].includes(a.status) ? (
                      <p className="text-[14px] text-ink-soft">Note from Neko: {a.statusNote}</p>
                    ) : null}
                  </div>
                  {WITHDRAWABLE.includes(a.status) ? (
                    <div>
                      <NekoButton size="sm" variant="ghost" onClick={() => doWithdraw(a.id, name)} loading={withdraw.isPending && withdraw.variables === a.id} disabled={withdraw.isPending}>
                        Withdraw
                      </NekoButton>
                    </div>
                  ) : null}
                </div>
              </Panel>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
