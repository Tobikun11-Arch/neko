import {Request, Response, NextFunction} from 'express';
import {staffService} from '../services/staff.service';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';

function actorId(req: Request) {
  if (!req.auth) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
  return req.auth.userId;
}

export const staffController = {
  async list(_req: Request, res: Response, next: NextFunction) {
    try {
      const accounts = await staffService.list();
      res.status(200).json({accounts});
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await staffService.create(req.body, actorId(req), req.ip ?? null);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const account = await staffService.update(req.params.id, req.body, actorId(req), req.ip ?? null);
      res.status(200).json({account});
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await staffService.resetPassword(req.params.id, actorId(req), req.ip ?? null);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
};
