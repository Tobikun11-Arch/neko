import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import {randomBytes, randomUUID} from 'crypto';
import {env} from '../config/env';
import {userRepository} from '../repositories/user.repository';
import {adminRepository} from '../repositories/admin.repository';
import {refreshSessionRepository} from '../repositories/refreshSession.repository';
import {ApiError} from '../utils/error';
import {emailService} from './email.service';
import {ErrorCodes} from '../constants/errorCodes';
import {verificationCodeEmailTemplate} from '../templates/verificationCodeEmail';
import {resetPasswordEmailTemplate} from '../templates/resetPasswordEmail';
import {AccountType, Role} from '../constants/roles';
import {AdminDocument} from '../models/Admin.model';
import {UserDocument} from '../models/User.model';
import {auditService} from './audit.service';
import {googleService} from './google.service';
import {storageService} from './storage.service';

type Account = UserDocument | AdminDocument;

/** Pet Guardians come from `users`; shelter accounts carry their own role. */
function roleOf(type: AccountType, account: Account): Role {
  return type === 'admin' ? (account as AdminDocument).role : 'pet_guardian';
}

function assertActive(type: AccountType, account: Account) {
  if (type === 'admin' && (account as AdminDocument).isActive === false) {
    throw new ApiError(
      403,
      ErrorCodes.ACCOUNT_DISABLED,
      'This account has been deactivated'
    );
  }
}

function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getVerificationExpiry(minutes: number) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL = '7d';
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ROTATION_GRACE_MS = 60 * 1000;

type RefreshTokenPayload = {
  userId: string;
  type: 'user' | 'admin';
  jti?: string;
  fid?: string;
};

type SessionMeta = {
  ip?: string | null;
  userAgent?: string | null;
};

function signAccessToken(userId: string, type: AccountType, role: Role) {
  return jwt.sign({userId, type, role}, env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL
  });
}

function signRefreshToken(
  userId: string,
  type: 'user' | 'admin',
  jti: string,
  familyId: string
) {
  return jwt.sign({userId, type, jti, fid: familyId}, env.JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_TTL
  });
}

async function createSessionAndIssueTokens(
  account: {id: string; role: Role},
  type: AccountType,
  opts: {familyId?: string; meta?: SessionMeta} = {}
) {
  const jti = randomUUID();
  const familyId = opts.familyId ?? randomUUID();

  await refreshSessionRepository.create({
    jti,
    userId: account.id,
    type,
    familyId,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    userAgent: opts.meta?.userAgent ?? null,
    ip: opts.meta?.ip ?? null
  });

  return {
    accessToken: signAccessToken(account.id, type, account.role),
    refreshToken: signRefreshToken(account.id, type, jti, familyId)
  };
}

function isWithinGraceWindow(rotatedAt: Date) {
  return Date.now() - rotatedAt.getTime() <= ROTATION_GRACE_MS;
}

export const authService = {
  async register(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    username: string;
  }) {
    // Sign-up is for Pet Guardians only. An email that belongs to a shelter
    // account can't be reused, so one email always means one login.
    const [existingEmail, existingStaff] = await Promise.all([
      userRepository.findByEmail(data.email),
      adminRepository.findByEmail(data.email)
    ]);

    if (existingEmail || existingStaff) {
          throw new ApiError(409, ErrorCodes.EMAIL_EXISTS, 'Email already exists');
    }

    try {
      const passwordHash = await bcrypt.hash(data.password, 10);
      const verificationCode = generateVerificationCode();
      const verificationExpiry = getVerificationExpiry(10);

      const user = await userRepository.create({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        passwordHash,
        username: data.username,
        verificationCode,
        verificationExpiry,
        isVerified: false
      });

      const emailTpl = verificationCodeEmailTemplate({
        code: verificationCode,
        expiresMinutes: 10,
        recipientName: data.firstName
      });

      await emailService.sendEmail({
        to: data.email,
        subject: emailTpl.subject,
        text: emailTpl.text,
        html: emailTpl.html
      });

      return {id: user.id, email: user.email};
    } catch (err: unknown) {
      if (
        err instanceof Error &&
        'code' in err &&
        (err as {code: number}).code === 11000
      ) {
        const keyValue = (err as {keyValue?: Record<string, string>}).keyValue;

        if (keyValue?.username) {
          throw new ApiError(409, ErrorCodes.USERNAME_EXISTS, 'username already exists');
        }

        if (keyValue?.email) {
      throw new ApiError(409, ErrorCodes.EMAIL_EXISTS, 'Email already exists');

        }

        throw new ApiError(409, ErrorCodes.ACCOUNT_EXISTS, 'Account already exists');
      }

      throw err;
    }
  },

  async verify(email: string, code: string) {
    const user = await userRepository.findByEmail(email);

    if (!user || !user.verificationCode || !user.verificationExpiry) {
      throw new ApiError(400, ErrorCodes.INVALID_CODE, 'Invalid verification code');
    }

    const codeMatches = user.verificationCode === code;
    const notExpired = user.verificationExpiry > new Date();

    if (!codeMatches || !notExpired) {
      throw new ApiError(
        400,
        ErrorCodes.EXPIRED_CODE,
        'Verification code expired or invalid'
      );
    }

    await userRepository.markVerified(email);
  },

  async resendVerification(email: string) {
    const user = await userRepository.findByEmail(email);
    if (!user || user.isVerified) {
      return;
    }

    const verificationCode = generateVerificationCode();
    const verificationExpiry = getVerificationExpiry(10);

    await userRepository.setVerificationCode(
      email,
      verificationCode,
      verificationExpiry
    );

    const emailTpl = verificationCodeEmailTemplate({
      code: verificationCode,
      expiresMinutes: 10,
      recipientName: user.firstName
    });

    await emailService.sendEmail({
      to: email,
      subject: emailTpl.subject,
      text: emailTpl.text,
      html: emailTpl.html
    });
  },

  async sendResetPasswordCodeEmail(params: {
    email: string;
    code: string;
    recipientName?: string;
  }) {
    const emailTpl = resetPasswordEmailTemplate({
      code: params.code,
      expiresMinutes: 10,
      recipientName: params.recipientName
    });

    await emailService.sendEmail({
      to: params.email,
      subject: emailTpl.subject,
      text: emailTpl.text,
      html: emailTpl.html
    });
  },

  async forgotPassword(email: string) {
    const user = await userRepository.findByEmail(email);

    if (!user || !user.isVerified) return;

    const resetCode = generateVerificationCode();
    const resetExpiry = getVerificationExpiry(10);

    await userRepository.setResetCode(email, resetCode, resetExpiry);

    await authService.sendResetPasswordCodeEmail({
      email,
      code: resetCode,
      recipientName: user.firstName
    });
  },

  async verifyResetCode(email: string, code: string) {
    const user = await userRepository.findByEmail(email);

    if (!user || !user.resetCode || !user.resetExpiry) {
      throw new ApiError(400, ErrorCodes.INVALID_CODE, 'Invalid or expired reset code');
    }

    const codeMatches = user.resetCode === code;
    const notExpired = user.resetExpiry > new Date();

    if (!codeMatches || !notExpired) {
      throw new ApiError(400, ErrorCodes.EXPIRED_CODE, 'Reset code expired or invalid');
    }
  },

  async resetPassword(email: string, code: string, newPassword: string) {
    const user = await userRepository.findByEmail(email);

    if (!user || !user.resetCode || !user.resetExpiry) {
      throw new ApiError(400, ErrorCodes.INVALID_CODE, 'Invalid or expired reset code');
    }

    const codeMatches = user.resetCode === code;
    const notExpired = user.resetExpiry > new Date();

    if (!codeMatches || !notExpired) {
      throw new ApiError(400, ErrorCodes.EXPIRED_CODE, 'Reset code expired or invalid');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await userRepository.updatePassword(user.id, passwordHash);
    await userRepository.clearResetCode(email);
  },

  async changePassword(
    userId: string,
    type: 'user' | 'admin',
    currentPassword: string,
    newPassword: string
  ) {
    const repository = type === 'user' ? userRepository : adminRepository;
    const account = await repository.findById(userId);

    if (!account) {
      throw new ApiError(404, ErrorCodes.USER_NOT_FOUND, 'User not found');
    }

    const matches = await bcrypt.compare(currentPassword, account.passwordHash);
    if (!matches) {
      throw new ApiError(
        401,
        ErrorCodes.INVALID_CREDENTIALS,
        'Current password is incorrect'
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await repository.updatePassword(userId, passwordHash);

    if (type === 'admin') {
      await auditService.record({actorId: userId, action: 'auth.password_changed'});
    }
  },

  async login(
    email: string,
    password: string,
    meta: SessionMeta = {}
  ) {
    const identifier = email;
    const [user, admin] = await Promise.all([
      userRepository.findByEmail(identifier),
      adminRepository.findByEmailOrUsername(identifier)
    ]);

    const account = user || admin;
    const userType = user ? 'user' : admin ? 'admin' : null;

    if (!account || !userType) {
      throw new ApiError(
        401,
        ErrorCodes.INVALID_CREDENTIALS,
        'Invalid email or password'
      );
    }

    if (!account.isVerified) {
      throw new ApiError(403, ErrorCodes.NOT_VERIFIED, 'Email not verified');
    }

    const match = await bcrypt.compare(password, account.passwordHash);
    if (!match) {
      throw new ApiError(
        401,
        ErrorCodes.INVALID_CREDENTIALS,
        'Invalid email or password'
      );
    }

    // checked after the password so a wrong password can't reveal the account exists
    assertActive(userType, account);

    const role = roleOf(userType, account);
    const {accessToken, refreshToken} = await createSessionAndIssueTokens(
      {id: account.id, role},
      userType,
      {meta}
    );

    // shelter-account sign-ins show up in the Super Admin's activity log
    if (userType === 'admin') {
      await auditService.record({actorId: account.id, action: 'auth.login', ip: meta.ip ?? null});
    }

    return {accessToken, refreshToken, user: account, userType, role};
  },

  /**
   * "Sign in with Google" for Pet Guardians. Finds the guardian by Google id, then
   * by email (linking the Google account), or creates a new verified guardian.
   * Shelter accounts can't use it: they keep logging in with their password.
   */
  async loginWithGoogle(credential: string, meta: SessionMeta = {}) {
    const profile = await googleService.verifyIdToken(credential);

    const admin = await adminRepository.findByEmailOrUsername(profile.email);
    if (admin) {
      throw new ApiError(
        403,
        ErrorCodes.USE_PASSWORD_LOGIN,
        'Shelter accounts log in with their email and password'
      );
    }

    let user = await userRepository.findByGoogleId(profile.googleId);
    let created = false;

    if (!user) {
      const byEmail = await userRepository.findByEmail(profile.email);
      if (byEmail) {
        if (byEmail.googleId && byEmail.googleId !== profile.googleId) {
          throw new ApiError(409, ErrorCodes.ACCOUNT_EXISTS, 'This email is linked to a different Google account');
        }
        user = await userRepository.linkGoogle(byEmail.id as string, profile.googleId);
      } else {
        // a random password nobody knows; the guardian can set one later with "Forgot password"
        const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
        user = await userRepository.create({
          firstName: profile.firstName,
          lastName: profile.lastName,
          email: profile.email,
          passwordHash,
          isVerified: true,
          googleId: profile.googleId
        });
        created = true;
      }
    }

    if (!user) {
      throw new ApiError(401, ErrorCodes.GOOGLE_TOKEN_INVALID, 'Google sign-in failed');
    }

    const role: Role = 'pet_guardian';
    const {accessToken, refreshToken} = await createSessionAndIssueTokens(
      {id: user.id as string, role},
      'user',
      {meta}
    );

    return {accessToken, refreshToken, user, userType: 'user' as const, role, created};
  },

  async refreshAccessToken(refreshToken: string, meta: SessionMeta = {}) {
    let payload: RefreshTokenPayload;

    try {
      payload = jwt.verify(
        refreshToken,
        env.JWT_REFRESH_SECRET
      ) as RefreshTokenPayload;
    } catch {
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
    }

    if (!payload.userId || !payload.type) {
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
    }

    const account = await (payload.type === 'user'
      ? userRepository.findById(payload.userId)
      : adminRepository.findById(payload.userId));

    if (!account) {
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
    }

    if (!account.isVerified) {
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
    }

    // deactivated shelter accounts lose their session on the next refresh
    if (payload.type === 'admin' && (account as AdminDocument).isActive === false) {
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
    }

    // role is read fresh from the database, so role changes apply on refresh
    const sessionAccount = {id: account.id, role: roleOf(payload.type, account)};

    if (!payload.jti) {
      return createSessionAndIssueTokens(sessionAccount, payload.type, {
        meta
      });
    }

    const session = await refreshSessionRepository.findByJti(payload.jti);

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
    }

    if (session.rotatedAt) {
      if (!isWithinGraceWindow(session.rotatedAt)) {
        await refreshSessionRepository.revokeFamily(session.familyId);
        throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
      }

      return createSessionAndIssueTokens(sessionAccount, payload.type, {
        familyId: session.familyId,
        meta
      });
    }

    const newJti = randomUUID();
    const rotated = await refreshSessionRepository.rotate(
      payload.jti,
      newJti
    );

    if (!rotated) {
      const current = await refreshSessionRepository.findByJti(payload.jti);

      if (
        !current ||
        current.revokedAt ||
        !current.rotatedAt ||
        !isWithinGraceWindow(current.rotatedAt)
      ) {
        if (current && !current.revokedAt) {
          await refreshSessionRepository.revokeFamily(current.familyId);
        }
        throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token');
      }

      return createSessionAndIssueTokens(sessionAccount, payload.type, {
        familyId: current.familyId,
        meta
      });
    }

    await refreshSessionRepository.create({
      jti: newJti,
      userId: account.id,
      type: payload.type,
      familyId: session.familyId,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      userAgent: meta.userAgent ?? null,
      ip: meta.ip ?? null
    });

    return {
      accessToken: signAccessToken(account.id, payload.type, sessionAccount.role),
      refreshToken: signRefreshToken(
        account.id,
        payload.type,
        newJti,
        session.familyId
      )
    };
  },

  async logout(refreshToken: string) {
    try {
      const payload = jwt.verify(
        refreshToken,
        env.JWT_REFRESH_SECRET
      ) as RefreshTokenPayload;

      if (!payload.jti) return;

      const session = await refreshSessionRepository.findByJti(payload.jti);
      if (session) {
        await refreshSessionRepository.revokeFamily(session.familyId);
      }
    } catch {}
  },

  /** Profile for the signed-in account (used by GET /auth/me) */
  async getMe(userId: string, type: AccountType) {
    const account = await (type === 'user'
      ? userRepository.findById(userId)
      : adminRepository.findById(userId));

    if (!account) {
      throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
    }

    assertActive(type, account);

    const staff = type === 'admin' ? (account as AdminDocument) : null;

    return {
      id: account.id as string,
      type,
      role: roleOf(type, account),
      firstName: account.firstName,
      lastName: account.lastName,
      email: account.email,
      department: staff?.department ?? null,
      mustChangePassword: staff?.mustChangePassword ?? false,
      avatar: account.avatar ?? null
    };
  },

  /** Replaces (file) or removes (null) the profile photo. The old file is deleted after the new one is saved. */
  async setAvatar(userId: string, type: AccountType, file: {buffer: Buffer; mimetype: string; originalname: string} | null) {
    const account = await (type === 'user' ? userRepository.findById(userId) : adminRepository.findById(userId));
    if (!account) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
    assertActive(type, account);

    const avatar = file ? await storageService.savePhoto(file, 'avatars') : null;
    await (type === 'user' ? userRepository.setAvatar(userId, avatar) : adminRepository.setAvatar(userId, avatar));
    storageService.remove(account.avatar);
    return avatar;
  }
};
