import {Request, Response, NextFunction} from 'express';
import {overviewService} from '../services/overview.service';
import {auditService} from '../services/audit.service';

export const superAdminController = {
  async overview(_req: Request, res: Response, next: NextFunction) {
    try {
      res.status(200).json(await overviewService.get());
    } catch (error) {
      next(error);
    }
  },

  async activity(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = Number(req.query.limit) || undefined;
      const before = typeof req.query.before === 'string' ? req.query.before : undefined;
      // e.g. ?exclude=auth.login to hide sign-ins
      const exclude =
        typeof req.query.exclude === 'string' ? req.query.exclude.split(',').slice(0, 10) : undefined;
      res.status(200).json(await auditService.list({limit, before, exclude}));
    } catch (error) {
      next(error);
    }
  }
};
