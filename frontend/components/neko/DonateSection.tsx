'use client';

import {useState} from 'react';
import {Polaroid} from '@/components/neko/Polaroid';
import {Input} from '@/components/ui/input';
import {Checkbox} from '@/components/ui/checkbox';
import {usePublicCampaigns, useStartDonation} from '@/lib/hooks/donations/useDonations';
import type {Campaign} from '@/lib/api/donationApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {assetUrl, formatDate} from '@/lib/neko/labels';
import {peso} from '@/lib/mock/neko';
import {cn} from '@/lib/utils';

const PRESETS = [100, 250, 500, 1000];
const MIN_AMOUNT = 20;

const inputClass =
  'h-11 rounded-lg border-ink/20 bg-white px-3 text-[16px] text-ink placeholder:text-ink-soft/60 focus-visible:border-ember focus-visible:ring-2 focus-visible:ring-ember/20';

/**
 * Pick one of several fundraisers. Each choice shows its photo and how far along it is.
 * Also used in the Pet Guardian dashboard.
 */
export function FundraiserChooser({
  campaigns,
  selectedId,
  onSelect
}: {
  campaigns: Campaign[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <ul aria-label="Fundraisers" className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
      {campaigns.map(c => {
        const selected = c.id === selectedId;
        const image = assetUrl(c.image);
        const pct = Math.min(100, Math.round((c.raised / c.goal) * 100));
        return (
          <li key={c.id} className="w-60 shrink-0">
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(c.id)}
              className={cn(
                'flex h-full w-full items-center gap-3 rounded-xl border bg-white p-2.5 text-left transition-colors',
                selected ? 'border-ink' : 'border-ink/15 hover:border-ink/40'
              )}
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- small thumbnail from Cloudinary or the API host
                <img src={image} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
              ) : (
                <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-lg bg-paper font-display text-lg text-ember">
                  ₱
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{c.title}</span>
                <span className="block text-[12px] text-ink-soft tabular-nums">
                  {c.open ? `${pct}% of ${peso(c.goal)}` : c.goalReachedAt ? 'Fully funded' : 'Closed'}
                </span>
                <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-cream">
                  <span className="block h-full rounded-full bg-ember" style={{width: `${pct}%`}} />
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The selected fundraiser (the first one until the visitor picks another) */
export function useSelectedCampaign(campaigns: Campaign[] | undefined) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const campaign = campaigns?.find(c => c.id === selectedId) ?? campaigns?.[0] ?? null;
  return {campaign, select: setSelectedId};
}

/** Homepage fundraisers: live totals from the backend, paid through Xendit's checkout */
export function DonateSection() {
  const {data, isLoading, error} = usePublicCampaigns();
  const campaigns = data?.campaigns ?? [];
  const {campaign, select} = useSelectedCampaign(campaigns);
  const openCount = campaigns.filter(c => c.open).length;

  if (isLoading) {
    return (
      <section id="donate" className="scroll-mt-16 bg-cream py-20 lg:py-28" aria-busy="true">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="neko-skeleton h-12 w-2/3 max-w-lg rounded-full" />
          <div className="neko-skeleton mt-6 h-4 w-full max-w-lg rounded-full" />
          <div className="neko-skeleton mt-3 h-4 w-4/5 max-w-lg rounded-full" />
        </div>
      </section>
    );
  }

  if (error || !campaign) {
    return (
      <section id="donate" className="scroll-mt-16 bg-cream py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">No fundraiser right now</h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
            {error
              ? 'We couldn’t load the current fundraiser. Please try again later.'
              : 'When an animal needs surgery or special care, we’ll post it here so you can help.'}
          </p>
        </div>
      </section>
    );
  }

  const percent = Math.min(100, Math.round((campaign.raised / campaign.goal) * 100));
  const photo = assetUrl(campaign.image);

  return (
    <section id="donate" className="scroll-mt-16 bg-cream py-20 lg:py-28">
      {campaigns.length > 1 ? (
        <div className="mx-auto mb-12 max-w-6xl px-5 sm:px-8">
          <p className="mb-4 text-[15px] text-ink-soft">
            {openCount === 0
              ? 'These fundraisers just finished. Thank you to everyone who gave.'
              : `${openCount === 1 ? '1 fundraiser is open' : `${openCount} fundraisers are open`}. Pick the one you want to help.`}
          </p>
          <FundraiserChooser campaigns={campaigns} selectedId={campaign.id} onSelect={select} />
        </div>
      ) : null}
      <div
        className={cn(
          'mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:gap-20',
          photo && 'lg:grid-cols-[1.2fr_1fr]'
        )}
      >
        {photo ? (
          <div className="lg:order-2">
            <Polaroid
              src={photo}
              alt={campaign.animal ? `${campaign.animal.name}, the animal this fundraiser is for` : campaign.title}
              caption={campaign.animal?.name ?? 'For all the animals at Neko'}
              tilt={1.5}
              unoptimized
              sizes="(min-width: 1024px) 380px, 80vw"
              className="mx-auto max-w-sm"
            />
          </div>
        ) : null}

        <div className="lg:order-1">
          <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{campaign.title}</h2>
          {campaign.story ? (
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">{campaign.story}</p>
          ) : null}

          <div className="mt-10 max-w-lg">
            <div className="flex items-baseline justify-between">
              <p className="font-display text-3xl font-semibold tabular-nums">{peso(campaign.raised)}</p>
              <p className="text-[15px] text-ink-soft tabular-nums">of {peso(campaign.goal)}</p>
            </div>
            <div
              role="progressbar"
              aria-label={`${campaign.title}: amount raised`}
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-3 h-3 overflow-hidden rounded-full bg-paper"
            >
              <div className="h-full rounded-full bg-ember transition-[width] duration-700" style={{width: `${percent}%`}} />
            </div>
            <p className="mt-3 text-[15px] text-ink-soft">
              {campaign.donorCount === 1 ? '1 person has given' : `${campaign.donorCount} people have given`}
              {campaign.closesOn ? ` · closes ${formatDate(campaign.closesOn)}` : ''}
            </p>
          </div>

          {!campaign.open ? (
            <p className="mt-9 font-hand text-xl text-ink-soft">
              {campaign.goalReachedAt
                ? 'We reached the goal! Thank you to everyone who gave.'
                : 'This fundraiser is closed. Thank you to everyone who gave.'}
            </p>
          ) : (
            <DonateForm key={campaign.id} campaignId={campaign.id} paymentsEnabled={Boolean(data?.paymentsEnabled)} />
          )}
        </div>
      </div>
    </section>
  );
}

/** Amount picker + "Give" button. Also used in the Pet Guardian dashboard. */
export function DonateForm({campaignId, paymentsEnabled}: {campaignId: string; paymentsEnabled: boolean}) {
  const [preset, setPreset] = useState<number | null>(250);
  const [custom, setCustom] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const start = useStartDonation();

  const amount = preset ?? Number(custom);
  const validAmount = Number.isInteger(amount) && amount >= MIN_AMOUNT;
  // stays busy after success too: the browser is on its way to Xendit
  const busy = start.isPending || start.isSuccess;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!paymentsEnabled) return;
    if (!validAmount) {
      setFormError(`Enter a whole amount of at least ${peso(MIN_AMOUNT)}.`);
      return;
    }
    try {
      const {checkoutUrl} = await start.mutateAsync({
        campaignId,
        amount,
        donorName: name.trim() || undefined,
        donorEmail: email.trim() || undefined,
        anonymous
      });
      window.location.assign(checkoutUrl);
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'We couldn’t start the payment. Please try again.'));
    }
  };

  return (
    <form onSubmit={submit} className="mt-9 max-w-lg space-y-5" noValidate>
      <fieldset>
        <legend className="text-[15px] font-semibold">How much would you like to give?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map(p => (
            <button
              key={p}
              type="button"
              aria-pressed={preset === p}
              onClick={() => {
                setPreset(p);
                setCustom('');
              }}
              className={cn(
                'h-11 rounded-full border px-5 text-[16px] tabular-nums transition-colors',
                preset === p ? 'border-ink bg-ink text-paper' : 'border-ink/20 bg-white hover:border-ink/50'
              )}
            >
              {peso(p)}
            </button>
          ))}
          <label className="relative">
            <span className="sr-only">Other amount in pesos</span>
            <span aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-soft">
              ₱
            </span>
            <Input
              inputMode="numeric"
              placeholder="Other"
              value={custom}
              onFocus={() => setPreset(null)}
              onChange={e => {
                setPreset(null);
                setCustom(e.target.value.replace(/[^\d]/g, '').slice(0, 6));
              }}
              className={cn(inputClass, 'w-32 rounded-full pl-8 tabular-nums', preset === null && custom && 'border-ink')}
            />
          </label>
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="block text-[14px] font-medium">Your name (optional)</span>
          <Input value={name} onChange={e => setName(e.target.value)} maxLength={80} autoComplete="name" className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="block text-[14px] font-medium">Email for the receipt (optional)</span>
          <Input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} autoComplete="email" className={inputClass} />
        </label>
      </div>

      <label className="flex items-center gap-3 text-[15px]">
        <Checkbox checked={anonymous} onCheckedChange={v => setAnonymous(Boolean(v))} />
        Don’t show my name to the shelter team
      </label>

      {formError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-[15px] text-red-800">
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-6">
        <button
          type="submit"
          disabled={busy || !paymentsEnabled}
          aria-busy={busy || undefined}
          className="rounded-full bg-ember px-6 py-3 text-base font-semibold text-white tabular-nums transition-colors hover:bg-ink disabled:opacity-60 aria-busy:cursor-progress"
        >
          {busy ? 'Opening secure checkout…' : validAmount ? `Give ${peso(amount)}` : 'Give'}
        </button>
        <p className="text-[15px] text-ink-soft">GCash, Maya, or card · paid through Xendit</p>
      </div>
      {!paymentsEnabled ? (
        <p className="text-[15px] text-ink-soft">
          Online giving opens soon. Until then, you can give in person at the shelter.
        </p>
      ) : null}
    </form>
  );
}
