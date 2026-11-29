import {authService} from '../api/services/auth.service';
import {userRepository} from '../api/repositories/user.repository';
import {adminRepository} from '../api/repositories/admin.repository';
import {storageService} from '../api/services/storage.service';

jest.mock('../api/repositories/user.repository', () => ({
  userRepository: {findById: jest.fn(), setAvatar: jest.fn()}
}));
jest.mock('../api/repositories/admin.repository', () => ({
  adminRepository: {findById: jest.fn(), setAvatar: jest.fn()}
}));
jest.mock('../api/services/storage.service', () => ({
  storageService: {savePhoto: jest.fn(), remove: jest.fn()}
}));

const users = jest.mocked(userRepository);
const admins = jest.mocked(adminRepository);
const storage = jest.mocked(storageService);
const file = {buffer: Buffer.from('x'), mimetype: 'image/png', originalname: 'me.png'};

beforeEach(() => jest.resetAllMocks());

describe('authService.setAvatar', () => {
  it('saves the new photo first, then deletes the old one', async () => {
    users.findById.mockResolvedValue({avatar: 'https://cdn/old.jpg'} as never);
    storage.savePhoto.mockResolvedValue('https://cdn/new.jpg');

    await expect(authService.setAvatar('u1', 'user', file)).resolves.toBe('https://cdn/new.jpg');
    expect(storage.savePhoto).toHaveBeenCalledWith(file, 'avatars');
    expect(users.setAvatar).toHaveBeenCalledWith('u1', 'https://cdn/new.jpg');
    expect(storage.remove).toHaveBeenCalledWith('https://cdn/old.jpg');
    expect(storage.savePhoto.mock.invocationCallOrder[0]).toBeLessThan(storage.remove.mock.invocationCallOrder[0]);
  });

  it('keeps the old photo when the upload fails', async () => {
    users.findById.mockResolvedValue({avatar: 'https://cdn/old.jpg'} as never);
    storage.savePhoto.mockRejectedValue(new Error('cloud down'));

    await expect(authService.setAvatar('u1', 'user', file)).rejects.toThrow('cloud down');
    expect(users.setAvatar).not.toHaveBeenCalled();
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it('removes the photo of a staff account', async () => {
    admins.findById.mockResolvedValue({avatar: 'https://cdn/old.jpg', isActive: true} as never);

    await expect(authService.setAvatar('a1', 'admin', null)).resolves.toBeNull();
    expect(admins.setAvatar).toHaveBeenCalledWith('a1', null);
    expect(storage.remove).toHaveBeenCalledWith('https://cdn/old.jpg');
  });

  it('refuses a deactivated staff account', async () => {
    admins.findById.mockResolvedValue({avatar: null, isActive: false} as never);
    await expect(authService.setAvatar('a1', 'admin', file)).rejects.toMatchObject({code: 'ACCOUNT_DISABLED'});
    expect(storage.savePhoto).not.toHaveBeenCalled();
  });
});
