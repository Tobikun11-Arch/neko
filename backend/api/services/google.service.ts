import {OAuth2Client} from 'google-auth-library';
import {env} from '../config/env';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';

export type GoogleProfile = {
  googleId: string;
  email: string;
  firstName: string;
  lastName: string;
};

let client: OAuth2Client | null = null;

export const googleService = {
  isConfigured: () => Boolean(env.GOOGLE_CLIENT_ID),

  /**
   * Checks the ID token from "Sign in with Google": Google's signature, that it
   * was issued for our client id, not expired, and that the email is verified.
   */
  async verifyIdToken(credential: string): Promise<GoogleProfile> {
    if (!env.GOOGLE_CLIENT_ID) {
      throw new ApiError(503, ErrorCodes.GOOGLE_NOT_CONFIGURED, 'Google sign-in is not set up');
    }
    client ??= new OAuth2Client(env.GOOGLE_CLIENT_ID);

    let payload;
    try {
      const ticket = await client.verifyIdToken({idToken: credential, audience: env.GOOGLE_CLIENT_ID});
      payload = ticket.getPayload();
    } catch {
      throw new ApiError(401, ErrorCodes.GOOGLE_TOKEN_INVALID, 'Google sign-in failed');
    }

    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new ApiError(401, ErrorCodes.GOOGLE_TOKEN_INVALID, 'Google did not confirm this email');
    }

    const first = payload.given_name?.trim() || payload.name?.trim() || payload.email.split('@')[0];
    return {
      googleId: payload.sub,
      email: payload.email.toLowerCase(),
      firstName: first,
      lastName: payload.family_name?.trim() || '-'
    };
  }
};
