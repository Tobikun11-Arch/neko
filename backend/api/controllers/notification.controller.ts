import {Request, Response, NextFunction} from 'express';
import {notificationService} from '../services/notification.service';

/** The bell: works for Pet Guardians and shelter accounts alike */
export const notificationController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await notificationService.list(req.auth!));
    } catch (error) {
      next(error);
    }
  },

  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      await notificationService.markRead(req.auth!, req.body.ids);
      res.json({success: true});
    } catch (error) {
      next(error);
    }
  }
};
