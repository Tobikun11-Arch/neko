import {Request, Response, NextFunction} from 'express';
import {CookieOptions} from 'express';
import {authService} from '../services/auth.service';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {env} from '../config/env';
import {ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE} from '../constants/cookies';

const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE === 'true',
  sameSite: env.COOKIE_SAMESITE ?? 'lax',
  path: '/'
};

function getSessionMeta(req: Request) {
  return {
    ip: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null
  };
}

function setSessionCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000});
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {...COOKIE_OPTIONS, maxAge: 7 * 24 * 60 * 60 * 1000});
}

export const authController = {
  async google(req: Request, res: Response, next: NextFunction) {
    try {
      const {accessToken, refreshToken, user, userType, role, created} =
        await authService.loginWithGoogle(req.body.credential, getSessionMeta(req));
      setSessionCookies(res, accessToken, refreshToken);
      res.status(200).json({
        user: {id: String(user._id), email: user.email, type: userType, role},
        created
      });
    } catch (error) {
      next(error);
    }
  },

  /** PUT with a "photo" file replaces the profile photo; DELETE removes it */
  async setAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.auth?.type) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
      const file = req.method === 'DELETE' ? null : req.file;
      if (file === undefined) throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Choose a photo to upload');
      const avatar = await authService.setAvatar(req.auth.userId, req.auth.type, file);
      res.status(200).json({avatar});
    } catch (error) {
      next(error);
    }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.auth) {
        throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
      }

      if (!req.auth.type) {
        throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
      }

      const user = await authService.getMe(req.auth.userId, req.auth.type);
      res.status(200).json({user});
    } catch (error) {
      next(error);
    }
  },

  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },

  async verify(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.verify(req.body.email, req.body.code);
      res.status(200).json({message: 'Verified'});
    } catch (error) {
      next(error);
    }
  },

  async resendVerification(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.resendVerification(req.body.email);
      res.status(200).json({message: 'Verification code resent'});
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const {accessToken, refreshToken, user, userType, role} =
        await authService.login(
          req.body.email,
          req.body.password,
          getSessionMeta(req)
        );

      const opts = COOKIE_OPTIONS;

      res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
        ...opts,
        maxAge: 15 * 60 * 1000
      });
      res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
        ...opts,
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.status(200).json({
        user: {
          id: user._id.toString(),
          email: user.email,
          type: userType,
          role
        }
      });
    } catch (error) {
      next(error);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken =
        (req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined) ??
        (req.body.refreshToken as string | undefined);

      if (!refreshToken) {
        throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Missing refresh token');
      }

      const result = await authService.refreshAccessToken(
        refreshToken,
        getSessionMeta(req)
      );

      const opts = COOKIE_OPTIONS;
      res.cookie(ACCESS_TOKEN_COOKIE, result.accessToken, {
        ...opts,
        maxAge: 15 * 60 * 1000
      });
      res.cookie(REFRESH_TOKEN_COOKIE, result.refreshToken, {
        ...opts,
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.status(200).json({message: 'Refreshed'});
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        const opts = COOKIE_OPTIONS;
        res.clearCookie(ACCESS_TOKEN_COOKIE, opts);
        res.clearCookie(REFRESH_TOKEN_COOKIE, opts);
      }
      next(error);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined;
      if (refreshToken) {
        await authService.logout(refreshToken);
      }

      const opts = COOKIE_OPTIONS;
      res.clearCookie(ACCESS_TOKEN_COOKIE, opts);
      res.clearCookie(REFRESH_TOKEN_COOKIE, opts);
      res.status(200).json({message: 'Logged out'});
    } catch (error) {
      next(error);
    }
  },

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.forgotPassword(req.body.email);
      res
        .status(200)
        .json({message: 'If that email exists, a reset code has been sent.'});
    } catch (error) {
      next(error);
    }
  },

  async verifyResetCode(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.verifyResetCode(req.body.email, req.body.code);
      res.status(200).json({message: 'Code verified'});
    } catch (error) {
      next(error);
    }
  },

  async resendResetCode(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.forgotPassword(req.body.email);
      res.status(200).json({message: 'Reset code resent'});
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.resetPassword(
        req.body.email,
        req.body.code,
        req.body.newPassword
      );
      res.status(200).json({message: 'Password reset successfully'});
    } catch (error) {
      next(error);
    }
  },

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.auth) {
        throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
      }

      await authService.changePassword(
        req.auth.userId,
        req.auth.type ?? 'user',
        req.body.currentPassword,
        req.body.newPassword
      );

      res.status(200).json({message: 'Password changed successfully'});
    } catch (error) {
      next(error);
    }
  }
};
