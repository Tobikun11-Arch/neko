import {Request, Response, NextFunction} from 'express';
import {donationService} from '../services/donation.service';
import {xenditService} from '../services/xendit.service';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {logger} from '../logging/logger';
import {createCampaignDto, createDonationDto, updateCampaignDto} from '../dtos/donation.dto';

// validate() only checks the body; parse again here to get the defaults and coerced numbers

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

function actor(req: Request) {
  if (!req.staff) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
  return req.staff;
}

export const donationController = {
  listPublic: wrap(async (_req, res) => {
    res.json(await donationService.listPublic());
  }),

  start: wrap(async (req, res) => {
    res.status(201).json(await donationService.start(
        createDonationDto.parse(req.body),
        req.auth?.type === 'user' ? req.auth.userId : null
      ));
  }),

  status: wrap(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await donationService.status(req.params.id));
  }),

  xenditWebhook: wrap(async (req, res) => {
    if (!xenditService.verifyCallbackToken(req.header('x-callback-token'))) {
      logger.warn('Xendit webhook with a wrong or missing callback token');
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid callback token');
    }
    await donationService.handleXenditCallback(req.body ?? {});
    res.json({received: true});
  }),

  mine: wrap(async (req, res) => {
    if (req.auth?.type !== 'user') throw new ApiError(403, ErrorCodes.FORBIDDEN, 'Pet Guardian accounts only');
    res.json(await donationService.mine(req.auth.userId));
  }),

  list: wrap(async (_req, res) => {
    res.json({campaigns: await donationService.list()});
  }),

  detail: wrap(async (req, res) => {
    res.json(await donationService.detail(req.params.id));
  }),

  create: wrap(async (req, res) => {
    res.status(201).json({campaign: await donationService.create(createCampaignDto.parse(req.body), req.file ?? null, actor(req))});
  }),

  update: wrap(async (req, res) => {
    res.json({campaign: await donationService.update(req.params.id, updateCampaignDto.parse(req.body), req.file ?? null, actor(req))});
  })
};
