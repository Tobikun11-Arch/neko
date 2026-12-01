'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {toast} from 'sonner';
import {Dropzone} from '@/components/neko/Dropzone';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {SimpleSelect} from '@/components/admin/SimpleSelect';
import {
  BackLink,
  DetailList,
  Field,
  NekoButton,
  Notice,
  PageHeader,
  Panel,
  SkeletonPage,
  SkeletonRows,
  StatusDot,
  fieldClass,
  textareaClass
} from '@/components/admin/ui';
import {useCampaign, useCampaigns, useCreateCampaign, useUpdateCampaign} from '@/lib/hooks/donations/useDonations';
import {useShelterAnimals} from '@/lib/hooks/shelter/useShelter';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import type {Campaign, DonationStatus} from '@/lib/api/donationApi';
import {assetUrl, formatDate, formatDateTime, toDateInput} from '@/lib/neko/labels';
import {peso} from '@/lib/mock/neko';

const BASE = '/admin/dashboard?tab=donations';
const NO_ANIMAL = '__none__';

const DONATION_LABELS: Record<DonationStatus, string> = {
  pending: 'Waiting for payment',
  paid: 'Paid',
  expired: 'Expired',
  failed: 'Failed'
};
const donationTone = (s: DonationStatus) => (s === 'paid' ? 'ok' : s === 'pending' ? 'warn' : 'off');

const campaignState = (c: Campaign) =>
  c.open ? 'Open' : c.goalReachedAt ? 'Goal reached' : c.status === 'closed' ? 'Closed' : 'Past closing date';

export function DonationsPanel() {
  const params = useSearchParams();
  const id = params.get('id');
  if (params.get('mode') === 'new') return <CampaignForm />;
  if (id) return <CampaignDetail id={id} />;
  return <CampaignList />;
}

function Progress({c}: {c: Campaign}) {
  const pct = Math.min(100, Math.round((c.raised / c.goal) * 100));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-cream" aria-hidden>
      <div className="h-full rounded-full bg-ember" style={{width: `${pct}%`}} />
    </div>
  );
}

function Thumb({campaign: c}: {campaign: Campaign}) {
  const src = assetUrl(c.image);
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- backend / Cloudinary photos, like the animal list
    <img src={src} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
  ) : (
    <div aria-hidden className="size-14 shrink-0 rounded-lg bg-cream" />
  );
}

function CampaignList() {
  const {data, isLoading, error} = useCampaigns();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Donations"
        description="Fundraisers shown on the homepage. The newest open one is featured. Totals only count payments Xendit has confirmed."
        actions={
          <Link href={`${BASE}&mode=new`}>
            <NekoButton>New fundraiser</NekoButton>
          </Link>
        }
      />
      <Panel>
        {isLoading ? (
          <SkeletonRows />
        ) : error ? (
          <div className="p-5">
            <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load fundraisers.')}</Notice>
          </div>
        ) : !data?.length ? (
          <p className="px-5 py-10 text-center text-[15px] text-ink-soft">
            No fundraisers yet. Start one and it appears on the homepage right away.
          </p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {data.map(c => (
              <li key={c.id} data-highlight={c.id}>
                <Link href={`${BASE}&id=${c.id}`} className="flex gap-4 px-5 py-4 transition-colors hover:bg-cream/50">
                  <Thumb campaign={c} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[15px] font-medium">{c.title}</p>
                      <StatusDot tone={c.open ? 'ok' : 'off'}>{campaignState(c)}</StatusDot>
                    </div>
                    <p className="mt-1 text-[14px] text-ink-soft tabular-nums">
                      {peso(c.raised)} of {peso(c.goal)} · {c.donorCount} {c.donorCount === 1 ? 'donor' : 'donors'}
                      {c.animal ? ` · for ${c.animal.name}` : ' · all animals'}
                    </p>
                    <div className="mt-2 max-w-md">
                      <Progress c={c} />
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function CampaignDetail({id}: {id: string}) {
  const {data, isLoading, error} = useCampaign(id);
  const update = useUpdateCampaign();
  const [editing, setEditing] = useState(false);

  if (isLoading) return <SkeletonPage />;
  if (error || !data) {
    return (
      <div className="space-y-4">
        <BackLink href={BASE}>All fundraisers</BackLink>
        <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load this fundraiser.')}</Notice>
      </div>
    );
  }

  const {campaign: c, donations} = data;
  if (editing) return <CampaignForm campaign={c} onDone={() => setEditing(false)} />;

  const toggle = async () => {
    try {
      await update.mutateAsync({
        id: c.id,
        status: c.status === 'active' ? 'closed' : 'active'
      });
      toast.success(c.status === 'active' ? 'Fundraiser closed' : 'Fundraiser reopened');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not update the fundraiser.'));
    }
  };

  const paid = donations.filter(d => d.status === 'paid');

  return (
    <div className="space-y-6">
      <BackLink href={BASE}>All fundraisers</BackLink>
      <PageHeader
        title={c.title}
        description={`${peso(c.raised)} of ${peso(c.goal)} from ${c.donorCount} ${c.donorCount === 1 ? 'donor' : 'donors'}`}
        actions={
          <div className="flex gap-2">
            <NekoButton variant="secondary" onClick={() => setEditing(true)}>
              Edit
            </NekoButton>
            <NekoButton
              variant={c.status === 'active' ? 'danger' : 'primary'}
              loading={update.isPending}
              onClick={toggle}
            >
              {c.status === 'active' ? 'Close fundraiser' : 'Reopen'}
            </NekoButton>
          </div>
        }
      />

      <Panel title="Details">
        <DetailList
          rows={[
            {label: 'Status', value: campaignState(c)},
            {
              label: 'For',
              value: c.animal?.name ?? 'All animals (general fund)'
            },
            {
              label: 'Photo',
              value: c.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- backend / Cloudinary photo
                <img
                  src={assetUrl(c.image)!}
                  alt={`Photo for ${c.title}`}
                  className="max-h-48 rounded-lg object-cover"
                />
              ) : (
                'None'
              )
            },
            {
              label: 'Closes on',
              value: c.closesOn ? formatDate(c.closesOn) : 'No end date'
            },
            {label: 'Story', value: c.story}
          ]}
        />
      </Panel>

      <Panel title={`Donations (${paid.length} paid of ${donations.length})`}>
        {donations.length === 0 ? (
          <p className="px-5 py-8 text-[15px] text-ink-soft">No one has given yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="text-[13px] text-ink-soft">
                <tr className="border-b border-ink/10">
                  <th className="px-5 py-2 font-medium">Donor</th>
                  <th className="px-5 py-2 text-right font-medium">Amount</th>
                  <th className="px-5 py-2 font-medium">Status</th>
                  <th className="px-5 py-2 font-medium">Paid with</th>
                  <th className="px-5 py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {donations.map(d => (
                  <tr key={d.id}>
                    <td className="px-5 py-3">
                      <p>{d.donorName}</p>
                      {d.donorEmail && !d.anonymous ? (
                        <p className="text-[13px] text-ink-soft">{d.donorEmail}</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{peso(d.amount)}</td>
                    <td className="px-5 py-3">
                      <StatusDot tone={donationTone(d.status)}>{DONATION_LABELS[d.status]}</StatusDot>
                    </td>
                    <td className="px-5 py-3 text-ink-soft">{d.paymentMethod ?? '—'}</td>
                    <td className="px-5 py-3 whitespace-nowrap text-ink-soft">
                      {formatDateTime(d.paidAt ?? d.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

function CampaignForm({campaign, onDone}: {campaign?: Campaign; onDone?: () => void}) {
  const router = useRouter();
  const create = useCreateCampaign();
  const update = useUpdateCampaign();
  const {data: animals} = useShelterAnimals({});
  const [animalId, setAnimalId] = useState<string>(campaign?.animal?.id ?? NO_ANIMAL);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const general = animalId === NO_ANIMAL;
  const [formError, setFormError] = useState<string | null>(null);

  const animalOptions = [
    {value: NO_ANIMAL, label: 'All animals (general fund)'},
    ...(animals ?? []).filter(a => a.status !== 'adopted').map(a => ({value: a.id, label: a.name}))
  ];

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const f = new FormData(e.currentTarget);
    const input = {
      title: String(f.get('title') ?? '').trim(),
      story: String(f.get('story') ?? '').trim(),
      goal: Number(f.get('goal')),
      closesOn: String(f.get('closesOn') ?? '') || null,
      animalId: general ? null : animalId,
      photo: photoFile,
      removePhoto: !photoFile && removePhoto ? true : undefined
    };
    try {
      if (campaign) {
        await update.mutateAsync({id: campaign.id, ...input});
        toast.success('Fundraiser updated');
        onDone?.();
      } else {
        const c = await create.mutateAsync(input);
        toast.success('Fundraiser is live on the homepage');
        router.push(`${BASE}&id=${c.id}`);
      }
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Could not save the fundraiser.'));
    }
  };

  return (
    <div className="space-y-6">
      {campaign ? (
        <button type="button" onClick={onDone} className="text-[14px] text-ink-soft hover:text-ink">
          ← Back
        </button>
      ) : (
        <BackLink href={BASE}>All fundraisers</BackLink>
      )}
      <PageHeader title={campaign ? 'Edit fundraiser' : 'New fundraiser'} />
      <Panel>
        <form onSubmit={submit} className="grid gap-5 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field id="title" label="Title">
              <Input
                id="title"
                name="title"
                required
                maxLength={120}
                className={fieldClass}
                placeholder="Mochi needs leg surgery"
                defaultValue={campaign?.title}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field id="story" label="Story">
              <Textarea
                id="story"
                name="story"
                maxLength={1000}
                className={textareaClass}
                placeholder="What happened, and what the money pays for"
                defaultValue={campaign?.story}
              />
            </Field>
          </div>
          <Field id="goal" label="Goal (₱)">
            <Input
              id="goal"
              name="goal"
              type="number"
              min={100}
              step={1}
              required
              className={fieldClass}
              defaultValue={campaign?.goal}
            />
          </Field>
          <Field id="closesOn" label="Closes on (optional)">
            <Input
              id="closesOn"
              name="closesOn"
              type="date"
              className={fieldClass}
              defaultValue={campaign?.closesOn ? toDateInput(campaign.closesOn) : ''}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field id="animal" label="Who is it for?">
              <SimpleSelect
                id="animal"
                label="Who is it for"
                value={animalId}
                onChange={setAnimalId}
                options={animalOptions}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Dropzone
              label={general ? 'Cover photo' : 'Cover photo (optional)'}
              hint={
                general
                  ? 'JPG, PNG or WEBP · up to 5 MB. Shown on the homepage and in Pet Guardian dashboards.'
                  : 'JPG, PNG or WEBP · up to 5 MB. Leave empty to use the animal’s own photo.'
              }
              accept={['image/jpeg', 'image/png', 'image/webp']}
              value={photoFile}
              onChange={f => {
                setPhotoFile(f);
                if (f) setRemovePhoto(false);
              }}
              existingUrl={removePhoto ? null : assetUrl(campaign?.photo)}
            />
            {campaign?.photo && !photoFile && !removePhoto ? (
              <button
                type="button"
                onClick={() => setRemovePhoto(true)}
                className="mt-2 text-[13px] text-ink-soft underline underline-offset-4 hover:text-ink"
              >
                Remove uploaded photo
                {campaign.animal ? ' (use the animal’s photo)' : ''}
              </button>
            ) : null}
          </div>
          {formError ? (
            <div className="sm:col-span-2">
              <Notice tone="error">{formError}</Notice>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <NekoButton type="submit" loading={create.isPending || update.isPending}>
              {campaign ? 'Save changes' : 'Start fundraiser'}
            </NekoButton>
          </div>
        </form>
      </Panel>
    </div>
  );
}
