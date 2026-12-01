import mongoose from 'mongoose';
import {env} from '../config/env';
import {CampaignDocument} from '../models/Campaign.model';
import {DonationDocument, DonationStatus} from '../models/Donation.model';
import {campaignRepository, donationRepository} from '../repositories/donation.repository';
import {animalRepository} from '../repositories/animal.repository';
import {userRepository} from '../repositories/user.repository';
import {xenditService, XenditInvoiceCallback} from './xendit.service';
import {auditService} from './audit.service';
import {notificationService} from './notification.service';
import {storageService} from './storage.service';
import {emailService} from './email.service';
import {noticeEmailTemplate} from '../templates/noticeEmail';
import {CreateCampaignDto, CreateDonationDto, UpdateCampaignDto} from '../dtos/donation.dto';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {logger} from '../logging/logger';

type Actor = {id: string; name: string};
type PhotoFile = {buffer: Buffer; mimetype: string; originalname: string};

const EXTERNAL_ID_PREFIX = 'neko-donation-';

/** Where Xendit sends the donor back to: FRONTEND_URL, else the first CORS origin */
function siteUrl() {
  const fromCors = (env.CORS_ORIGINS ?? '').split(',')[0]?.trim();
  return (env.FRONTEND_URL || fromCors || 'http://localhost:3000').replace(/\/+$/, '');
}

function isOpen(c: CampaignDocument) {
  return (
    c.status === 'active' &&
    c.raised < c.goal &&
    (!c.closesOn || c.closesOn.getTime() >= Date.now())
  );
}

type PublicCampaign = {open: boolean; closesOn: Date | null; createdAt: Date};

/** Open before finished; among open ones the nearest deadline first (no deadline last), then newest */
export function publicOrder(a: PublicCampaign, b: PublicCampaign) {
  if (a.open !== b.open) return a.open ? -1 : 1;
  const due = (c: PublicCampaign) => c.closesOn?.getTime() ?? Infinity;
  if (a.open && due(a) !== due(b)) return due(a) - due(b);
  return b.createdAt.getTime() - a.createdAt.getTime();
}

async function animalFor(c: CampaignDocument) {
  if (!c.animalId) return null;
  const a = await animalRepository.findById(String(c.animalId));
  return a ? {id: a.id as string, name: a.name, photo: a.photo} : null;
}

async function toCampaign(c: CampaignDocument) {
  const animal = await animalFor(c);
  return {
    id: c.id as string,
    title: c.title,
    story: c.story,
    goal: c.goal,
    raised: c.raised,
    donorCount: c.donorCount,
    closesOn: c.closesOn,
    status: c.status,
    open: isOpen(c),
    goalReachedAt: c.goalReachedAt,
    animal,
    photo: c.photo,
    /** what to show: the uploaded photo, else the animal's */
    image: c.photo ?? animal?.photo ?? null,
    createdAt: c.createdAt
  };
}

function toDonation(d: DonationDocument) {
  return {
    id: d.id as string,
    amount: d.amount,
    donorName: d.anonymous || !d.donorName ? 'Anonymous' : d.donorName,
    donorEmail: d.donorEmail,
    message: d.message,
    anonymous: d.anonymous,
    status: d.status,
    paymentMethod: d.paymentMethod,
    paidAt: d.paidAt,
    createdAt: d.createdAt
  };
}

function parseDate(v: string | null | undefined) {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Invalid closing date');
  // a fundraiser "closes on" a day: keep it open until the end of that day
  d.setHours(23, 59, 59, 999);
  return d;
}

async function animalIdOf(v: string | null | undefined) {
  if (!v) return null;
  const a = await animalRepository.findById(v);
  if (!a) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Animal not found');
  return new mongoose.Types.ObjectId(a.id as string);
}

/**
 * When paid donations reach the goal: close the fundraiser and email every donor
 * a thank-you. Awaited (not fire-and-forget) because on Vercel the function can
 * stop as soon as the webhook response is sent. A failed email is logged, never thrown,
 * so Xendit still gets its 200 and doesn't retry the payment.
 */
async function closeAndThankIfGoalReached(campaignId: mongoose.Types.ObjectId) {
  const campaign = await campaignRepository.closeIfGoalReached(campaignId);
  if (!campaign) return;
  logger.info({campaignId: String(campaignId), raised: campaign.raised}, 'Fundraiser reached its goal and closed');
  await notificationService.toShelter(['donations'], {title: `${campaign.title} is fully funded and closed`, tab: 'donations', targetId: String(campaignId)});

  const donors = await donationRepository.paidDonorsOf(campaignId);
  const results = await Promise.allSettled(
    donors.map(d => {
      const tpl = noticeEmailTemplate({
        recipientName: d.name || 'friend',
        subject: `We did it: ${campaign.title} is fully funded`,
        heading: 'Fully funded. Thank you.',
        lines: [
          `"${campaign.title}" reached its goal of ₱${campaign.goal.toLocaleString('en-PH')}, so we've closed the fundraiser.`,
          `You gave ₱${d.total.toLocaleString('en-PH')}. Together, ${campaign.donorCount} people raised ₱${campaign.raised.toLocaleString('en-PH')}.`,
          'Every peso goes to the animals. We will post an update once the money is put to work.',
          'Thank you for helping the strays of Tanza.'
        ]
      });
      return emailService.sendEmail({to: d._id, ...tpl});
    })
  );
  const failed = results.filter(r => r.status === 'rejected').length;
  if (failed) logger.warn({campaignId: String(campaignId), failed, total: donors.length}, 'Some thank-you emails were not sent');
}

/**
 * Safety net: closes (and thanks donors of) any fundraiser that is over its goal
 * but still open, e.g. funded before auto-close existed. Runs when the homepage or
 * the staff list loads; closeIfGoalReached makes sure it only happens once.
 */
async function closeFundedCampaigns() {
  try {
    const funded = await campaignRepository.listFundedButOpen();
    for (const c of funded) await closeAndThankIfGoalReached(c._id as mongoose.Types.ObjectId);
  } catch (err) {
    logger.error({err}, 'Could not close funded fundraisers');
  }
}

export const donationService = {
  // ----- public -----
  /** Every fundraiser the public can see: open ones first, closing soonest first, then recently funded */
  async listPublic() {
    await closeFundedCampaigns();
    const campaigns = await Promise.all((await campaignRepository.listPublic()).map(toCampaign));
    return {
      campaigns: campaigns.sort(publicOrder),
      paymentsEnabled: xenditService.isConfigured()
    };
  },

  /** Saves a pending donation and returns the Xendit checkout link */
  async start(dto: CreateDonationDto, userId: string | null = null) {
    const campaign = await campaignRepository.findById(dto.campaignId);
    if (!campaign) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Fundraiser not found');
    if (!isOpen(campaign)) throw new ApiError(409, ErrorCodes.CAMPAIGN_CLOSED, 'This fundraiser is closed');
    if (!xenditService.isConfigured()) {
      throw new ApiError(503, ErrorCodes.PAYMENTS_NOT_CONFIGURED, 'Online donations are not set up yet');
    }

    // a signed-in guardian's name and email fill in whatever they left blank
    const guardian = userId ? await userRepository.findById(userId) : null;
    const donorName = dto.donorName || (guardian ? `${guardian.firstName} ${guardian.lastName}` : '');
    const donorEmail = dto.donorEmail || guardian?.email || null;

    const donation = await donationRepository.create({
      campaignId: campaign._id as mongoose.Types.ObjectId,
      userId: guardian ? (guardian._id as mongoose.Types.ObjectId) : null,
      amount: dto.amount,
      donorName,
      donorEmail,
      message: dto.message,
      anonymous: dto.anonymous
    });
    const id = donation.id as string;

    const back = `${siteUrl()}/donate/thanks?donation=${id}`;
    try {
      const invoice = await xenditService.createInvoice({
        externalId: `${EXTERNAL_ID_PREFIX}${id}`,
        amount: dto.amount,
        description: `Donation to ${campaign.title} (Neko Animal Shelter)`,
        payerEmail: donorEmail,
        payerName: donorName || null,
        successRedirectUrl: back,
        failureRedirectUrl: `${back}&failed=1`
      });
      await donationRepository.update(id, {invoiceId: invoice.id, invoiceUrl: invoice.invoice_url});
      return {donationId: id, checkoutUrl: invoice.invoice_url};
    } catch (err) {
      await donationRepository.update(id, {status: 'failed'});
      throw err;
    }
  },

  /** What the thank-you page shows. The donor's browser never changes the status. */
  async status(id: string) {
    const d = await donationRepository.findById(id);
    if (!d) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Donation not found');
    const c = await campaignRepository.findById(String(d.campaignId));
    return {status: d.status, amount: d.amount, campaignTitle: c?.title ?? null};
  },

  /**
   * Xendit invoice callback. Anything we don't recognise is ignored (and answered
   * with 200) so Xendit stops retrying it.
   */
  async handleXenditCallback(body: XenditInvoiceCallback) {
    if (!body.external_id?.startsWith(EXTERNAL_ID_PREFIX)) return;
    const donationId = body.external_id.slice(EXTERNAL_ID_PREFIX.length);
    const donation = await donationRepository.findById(donationId);
    if (!donation) return;

    if (donation.invoiceId && body.id && donation.invoiceId !== body.id) {
      logger.warn({donationId}, 'Xendit callback invoice id does not match the donation');
      return;
    }

    const xs = (body.status ?? '').toUpperCase();
    let next: DonationStatus | null = null;
    if (xs === 'PAID' || xs === 'SETTLED') next = 'paid';
    else if (xs === 'EXPIRED') next = 'expired';
    if (!next) return;

    if (next === 'paid') {
      const paid = body.paid_amount ?? body.amount ?? 0;
      if (paid < donation.amount) {
        logger.warn({donationId, paid, expected: donation.amount}, 'Xendit paid amount is lower than the donation');
        return;
      }
      const settled = await donationRepository.settle(donationId, 'paid', {
        paidAt: body.paid_at ? new Date(body.paid_at) : new Date(),
        paymentMethod: body.payment_channel || body.payment_method || null
      });
      // null means it was already counted (Xendit retries, or sends PAID then SETTLED)
      if (settled) {
        await campaignRepository.addPaid(settled.campaignId, settled.amount);
        const amount = `₱${settled.amount.toLocaleString('en-PH')}`;
        const title = (await campaignRepository.findById(String(settled.campaignId)))?.title ?? 'a fundraiser';
        await notificationService.toShelter(['donations'], {
          title: `New donation: ${amount}`,
          body: `${settled.anonymous || !settled.donorName ? 'Anonymous' : settled.donorName} gave to ${title}`,
          tab: 'donations',
          targetId: String(settled.campaignId)
        });
        if (settled.userId) {
          await notificationService.toGuardian(String(settled.userId), {
            title: `Thank you! Your ${amount} donation went through`,
            body: title,
            tab: 'donations',
            targetId: donationId
          });
        }
        await closeAndThankIfGoalReached(settled.campaignId);
      }
      return;
    }

    await donationRepository.settle(donationId, next, {});
  },

  /** The signed-in Pet Guardian's own giving history */
  async mine(userId: string) {
    const rows = await donationRepository.listByUser(userId);
    const donations = rows.map(d => ({
      id: d.id as string,
      amount: d.amount,
      status: d.status,
      campaignTitle: d.campaignId?.title ?? 'A past fundraiser',
      paymentMethod: d.paymentMethod,
      paidAt: d.paidAt,
      createdAt: d.createdAt
    }));
    const totalGiven = donations.filter(d => d.status === 'paid').reduce((sum, d) => sum + d.amount, 0);
    return {donations, totalGiven};
  },

  // ----- shelter (Donations department) -----
  async list() {
    await closeFundedCampaigns();
    const rows = await campaignRepository.list();
    return Promise.all(rows.map(toCampaign));
  },

  async detail(id: string) {
    const c = await campaignRepository.findById(id);
    if (!c) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Fundraiser not found');
    const donations = await donationRepository.listByCampaign(id);
    return {campaign: await toCampaign(c), donations: donations.map(toDonation)};
  },

  async create(dto: CreateCampaignDto, photoFile: PhotoFile | null, actor: Actor) {
    const photo = photoFile ? await storageService.savePhoto(photoFile) : null;
    const c = await campaignRepository.create({
      photo,
      title: dto.title,
      story: dto.story,
      goal: dto.goal,
      animalId: await animalIdOf(dto.animalId),
      closesOn: parseDate(dto.closesOn),
      createdBy: new mongoose.Types.ObjectId(actor.id)
    });
    await auditService.record({
      actorId: actor.id,
      action: 'campaign.created',
      target: {id: c.id as string, label: c.title},
      details: {goal: c.goal}
    });
    return toCampaign(c);
  },

  async update(id: string, dto: UpdateCampaignDto, photoFile: PhotoFile | null, actor: Actor) {
    const before = await campaignRepository.findById(id);
    if (!before) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Fundraiser not found');

    const data: Partial<CampaignDocument> = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.story !== undefined) data.story = dto.story;
    if (dto.goal !== undefined) {
      data.goal = dto.goal;
      // a raised goal counts as a new target: thank donors again when it's reached
      if (dto.goal > before.raised) data.goalReachedAt = null;
    }
    if (dto.animalId !== undefined) data.animalId = await animalIdOf(dto.animalId);
    if (dto.closesOn !== undefined) data.closesOn = parseDate(dto.closesOn);
    if (dto.status !== undefined) data.status = dto.status;
    if (photoFile) data.photo = await storageService.savePhoto(photoFile);
    else if (dto.removePhoto === true || dto.removePhoto === 'true') data.photo = null;

    const c = await campaignRepository.update(id, data);
    if (!c) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Fundraiser not found');
    const closed = before.status === 'active' && c.status === 'closed';
    await auditService.record({
      actorId: actor.id,
      action: closed ? 'campaign.closed' : 'campaign.updated',
      target: {id: c.id as string, label: c.title}
    });
    return toCampaign(c);
  }
};
