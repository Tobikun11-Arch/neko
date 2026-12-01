import {notificationService} from '../api/services/notification.service';
import {notificationRepository} from '../api/repositories/notification.repository';
import {adminRepository} from '../api/repositories/admin.repository';

jest.mock('../api/repositories/notification.repository', () => ({
  notificationRepository: {create: jest.fn(), list: jest.fn(), unreadCount: jest.fn(), markRead: jest.fn()}
}));
jest.mock('../api/repositories/admin.repository', () => ({adminRepository: {findById: jest.fn()}}));

const repo = jest.mocked(notificationRepository);
const admins = jest.mocked(adminRepository);
const ID = '64b000000000000000000001';

beforeEach(() => {
  jest.resetAllMocks();
  repo.list.mockResolvedValue([]);
  repo.unreadCount.mockResolvedValue(0);
});

const scopeUsed = () => repo.list.mock.calls[0][0];

test('staff only see their own department', async () => {
  admins.findById.mockResolvedValue({role: 'staff', department: 'adoption', isActive: true} as never);
  await notificationService.list({userId: ID, type: 'admin'});
  expect(scopeUsed()).toEqual({type: 'admin', id: ID, audiences: ['adoption']});
});

test('admins see every department plus admin notices', async () => {
  admins.findById.mockResolvedValue({role: 'admin', department: null, isActive: true} as never);
  await notificationService.list({userId: ID, type: 'admin'});
  expect(scopeUsed().audiences).toEqual(['rescue', 'veterinary', 'adoption', 'donations', 'admin']);
});

test('pet guardians only get their own', async () => {
  await notificationService.list({userId: ID, type: 'user'});
  expect(scopeUsed()).toEqual({type: 'user', id: ID, audiences: []});
  expect(admins.findById).not.toHaveBeenCalled();
});

test('a failed save never breaks the action that caused it', async () => {
  repo.create.mockRejectedValue(new Error('db down'));
  await expect(notificationService.toShelter(['adoption'], {title: 'x', tab: null})).resolves.toBeUndefined();
});
