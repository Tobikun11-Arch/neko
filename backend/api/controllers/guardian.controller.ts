import {Request, Response, NextFunction} from 'express';
import {guardianService} from '../services/guardian.service';
import {applicationService} from '../services/application.service';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {discardUploads} from '../middleware/upload';

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(err => {
      discardUploads(req); // a rejected verification must not leave ID documents on disk
      next(err);
    });

const me = (req: Request) => {
  if (!req.auth) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
  return req.auth.userId;
};

/** Pet Guardian's own profile, verification and applications */
export const guardianController = {
  profile: wrap(async (req, res) => {
    res.json({profile: await guardianService.getProfile(me(req))});
  }),

  updateProfile: wrap(async (req, res) => {
    res.json({profile: await guardianService.updateProfile(me(req), req.body)});
  }),

  submitVerification: wrap(async (req, res) => {
    const files = (req.files ?? {}) as {
      idDocument?: Express.Multer.File[];
      incomeDocument?: Express.Multer.File[];
    };
    res.json({profile: await guardianService.submitVerification(me(req), files)});
  }),

  document: wrap(async (req, res) => {
    const kind = req.params.kind;
    if (kind !== 'id' && kind !== 'income') throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Unknown document');
    const file = await guardianService.ownDocument(me(req), kind);
    res.setHeader('Cache-Control', 'private, no-store');
    res.type(file.mimeType).sendFile(file.path);
  }),

  applications: wrap(async (req, res) => {
    res.json({applications: await applicationService.listMine(me(req))});
  }),

  apply: wrap(async (req, res) => {
    res.status(201).json({application: await applicationService.apply(me(req), req.body)});
  }),

  withdraw: wrap(async (req, res) => {
    res.json({application: await applicationService.withdraw(req.params.id, me(req))});
  })
};
