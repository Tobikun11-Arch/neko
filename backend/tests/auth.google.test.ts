import {authService} from '../api/services/auth.service';
import {googleService} from '../api/services/google.service';
import {userRepository} from '../api/repositories/user.repository';
import {adminRepository} from '../api/repositories/admin.repository';
import {refreshSessionRepository} from '../api/repositories/refreshSession.repository';
import {ApiError} from '../api/utils/error';

jest.mock('../api/services/google.service', () => ({
  googleService: {verifyIdToken: jest.fn(), isConfigured: jest.fn(() => true)}
}));
jest.mock('../api/repositories/user.repository', () => ({
  userRepository: {findByGoogleId: jest.fn(), findByEmail: jest.fn(), linkGoogle: jest.fn(), create: jest.fn()}
}));
jest.mock('../api/repositories/admin.repository', () => ({
  adminRepository: {findByEmailOrUsername: jest.fn(), findById: jest.fn()}
}));
jest.mock('../api/repositories/refreshSession.repository', () => ({
  refreshSessionRepository: {create: jest.fn()}
}));
jest.mock('../api/services/email.service', () => ({emailService: {sendEmail: jest.fn()}}));

const google = jest.mocked(googleService);
const users = jest.mocked(userRepository);
const admins = jest.mocked(adminRepository);

const profile = {googleId: 'g-123', email: 'ana@example.com', firstName: 'Ana', lastName: 'Cruz'};
const guardian = (extra: object = {}) => ({id: 'u1', _id: 'u1', email: profile.email, googleId: null, ...extra});

beforeEach(() => {
  jest.resetAllMocks();
  google.verifyIdToken.mockResolvedValue(profile);
  admins.findByEmailOrUsername.mockResolvedValue(null);
  jest.mocked(refreshSessionRepository.create).mockResolvedValue({} as never);
});

async function codeOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return e instanceof ApiError ? e.code : 'not-api-error';
  }
  return 'no-error';
}

describe('Google sign-in', () => {
  it('creates a verified Pet Guardian the first time', async () => {
    users.findByGoogleId.mockResolvedValue(null);
    users.findByEmail.mockResolvedValue(null);
    users.create.mockResolvedValue(guardian({googleId: 'g-123'}) as never);

    const result = await authService.loginWithGoogle('token');
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({email: profile.email, isVerified: true, googleId: 'g-123', firstName: 'Ana'})
    );
    expect(result).toMatchObject({created: true, userType: 'user', role: 'pet_guardian'});
    expect(result.accessToken).toEqual(expect.any(String));
  });

  it('links Google to an existing guardian with the same email', async () => {
    users.findByGoogleId.mockResolvedValue(null);
    users.findByEmail.mockResolvedValue(guardian() as never);
    users.linkGoogle.mockResolvedValue(guardian({googleId: 'g-123'}) as never);

    const result = await authService.loginWithGoogle('token');
    expect(users.linkGoogle).toHaveBeenCalledWith('u1', 'g-123');
    expect(users.create).not.toHaveBeenCalled();
    expect(result.created).toBe(false);
  });

  it('refuses shelter accounts', async () => {
    admins.findByEmailOrUsername.mockResolvedValue({id: 'a1'} as never);
    expect(await codeOf(authService.loginWithGoogle('token'))).toBe('USE_PASSWORD_LOGIN');
    expect(users.create).not.toHaveBeenCalled();
  });

  it('refuses an email already linked to another Google account', async () => {
    users.findByGoogleId.mockResolvedValue(null);
    users.findByEmail.mockResolvedValue(guardian({googleId: 'g-other'}) as never);
    expect(await codeOf(authService.loginWithGoogle('token'))).toBe('ACCOUNT_EXISTS');
  });

  it('passes on an invalid Google token', async () => {
    google.verifyIdToken.mockRejectedValue(new ApiError(401, 'GOOGLE_TOKEN_INVALID', 'bad'));
    expect(await codeOf(authService.loginWithGoogle('token'))).toBe('GOOGLE_TOKEN_INVALID');
  });
});
