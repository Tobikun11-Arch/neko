'use client';

import {DonateForm, FundraiserChooser, useSelectedCampaign} from '@/components/neko/DonateSection';
import {Polaroid} from '@/components/neko/Polaroid';
import {Notice, PageHeader, Panel, SkeletonRows, StatusDot} from '@/components/admin/ui';
import {useMyDonations, usePublicCampaigns} from '@/lib/hooks/donations/useDonations';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {assetUrl, formatDate, formatDateTime} from '@/lib/neko/labels';
import {peso} from '@/lib/mock/neko';

/** Pet Guardian: give to any open fundraiser and see what they've given */
export function GuardianDonationsPanel() {
  const current = usePublicCampaigns();
  const mine = useMyDonations();
  const campaigns = current.data?.campaigns ?? [];
  const {campaign, select} = useSelectedCampaign(campaigns);
  const image = assetUrl(campaign?.image);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Donations"
        description="Help pay for surgeries, vaccines and food. Gifts you make while logged in show up here."
      />

      <Panel title={campaigns.length > 1 ? 'Fundraisers' : 'Current fundraiser'}>
        <div className="px-5 pt-1 pb-5">
          {campaigns.length > 1 && campaign ? (
            <div className="mb-6">
              <FundraiserChooser campaigns={campaigns} selectedId={campaign.id} onSelect={select} />
            </div>
          ) : null}
          {current.isLoading ? (
            <SkeletonRows rows={2} />
          ) : current.error ? (
            <Notice tone="error">{getFriendlyErrorMessage(current.error, 'Could not load the fundraiser.')}</Notice>
          ) : !campaign ? (
            <p className="text-[15px] text-ink-soft">
              No fundraiser right now. When an animal needs special care, it shows up here.
            </p>
          ) : (
            <div className={image ? 'grid gap-8 md:grid-cols-[220px_1fr] md:items-start' : undefined}>
              {image ? (
                <Polaroid
                  src={image}
                  alt={campaign.animal ? `${campaign.animal.name}, the animal this fundraiser is for` : campaign.title}
                  caption={campaign.animal?.name ?? 'For all the animals'}
                  tilt={-1.5}
                  unoptimized
                  sizes="(min-width: 768px) 220px, 70vw"
                  className="mx-auto mt-2 w-full max-w-[220px]"
                />
              ) : null}
              <div>
                <p className="text-[17px] font-semibold">{campaign.title}</p>
                {campaign.story ? <p className="mt-1 max-w-2xl text-[15px] text-ink-soft">{campaign.story}</p> : null}
                <div className="mt-4 max-w-lg">
                  <div className="flex items-baseline justify-between text-[15px] tabular-nums">
                    <span className="font-semibold">{peso(campaign.raised)}</span>
                    <span className="text-ink-soft">of {peso(campaign.goal)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream" aria-hidden>
                    <div
                      className="h-full rounded-full bg-ember"
                      style={{
                        width: `${Math.min(100, Math.round((campaign.raised / campaign.goal) * 100))}%`
                      }}
                    />
                  </div>
                  <p className="mt-2 text-[14px] text-ink-soft">
                    {campaign.donorCount} {campaign.donorCount === 1 ? 'person has' : 'people have'} given
                    {campaign.closesOn ? ` · closes ${formatDate(campaign.closesOn)}` : ''}
                  </p>
                </div>
                {campaign.open ? (
                  <DonateForm key={campaign.id} campaignId={campaign.id} paymentsEnabled={Boolean(current.data?.paymentsEnabled)} />
                ) : (
                  <p className="mt-6 text-[15px] text-ink-soft">
                    {campaign.goalReachedAt ? 'Fully funded. Thank you to everyone who gave!' : 'This fundraiser is closed.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </Panel>

      <Panel
        title="Your donations"
        action={
          mine.data && mine.data.totalGiven > 0 ? (
            <span className="text-[14px] text-ink-soft tabular-nums">{peso(mine.data.totalGiven)} given in total</span>
          ) : null
        }
      >
        {mine.isLoading ? (
          <SkeletonRows rows={3} />
        ) : mine.error ? (
          <div className="px-5 pb-5">
            <Notice tone="error">{getFriendlyErrorMessage(mine.error, 'Could not load your donations.')}</Notice>
          </div>
        ) : !mine.data?.donations.length ? (
          <p className="px-5 pt-1 pb-6 text-[15px] text-ink-soft">
            You haven&apos;t given yet. Every peso goes to the animals.
          </p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {mine.data.donations.map(d => (
              <li key={d.id} data-highlight={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="text-[15px] font-medium">{d.campaignTitle}</p>
                  <p className="text-[13px] text-ink-soft">
                    {formatDateTime(d.paidAt ?? d.createdAt)}
                    {d.paymentMethod ? ` · ${d.paymentMethod}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusDot tone={d.status === 'paid' ? 'ok' : 'warn'}>
                    {d.status === 'paid' ? 'Paid' : 'Waiting for payment'}
                  </StatusDot>
                  <span className="w-24 text-right text-[15px] font-semibold tabular-nums">{peso(d.amount)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
