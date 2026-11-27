import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import {campaignRepository, donationRepository} from '../api/repositories/donation.repository';

jest.mock('../api/repositories/donation.repository', () => ({
  campaignRepository: {addPaid: jest.fn(), findById: jest.fn(), findCurrent: jest.fn()},
  donationRepository: {findById: jest.fn(), settle: jest.fn()}
}));

const campaigns = jest.mocked(campaignRepository);
const donations = jest.mocked(donationRepository);

const donationId = new mongoose.Types.ObjectId().toString();
const campaignId = new mongoose.Types.ObjectId();
const pending = {id: donationId, campaignId, amount: 500, invoiceId: 'inv_1', status: 'pending'};

const hook = (body: object, token = 'test-callback-token') =>
  request(app).post('/api/donations/webhook/xendit').set('x-callback-token', token).send(body);

const paidBody = {id: 'inv_1', external_id: `neko-donation-${donationId}`, status: 'PAID', paid_amount: 500, payment_channel: 'GCASH'};

beforeEach(() => jest.resetAllMocks());

describe('Xendit donation webhook', () => {
  it('rejects a wrong callback token with the standard error shape', async () => {
    const res = await hook(paidBody, 'nope');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({success: false, code: 'UNAUTHORIZED'});
    expect(donations.settle).not.toHaveBeenCalled();
  });

  it('does not need a CSRF token, and counts a paid donation once', async () => {
    donations.findById.mockResolvedValue(pending as never);
    donations.settle.mockResolvedValue({...pending, status: 'paid'} as never);

    const res = await hook(paidBody);
    expect(res.status).toBe(200);
    expect(donations.settle).toHaveBeenCalledWith(donationId, 'paid', expect.objectContaining({paymentMethod: 'GCASH'}));
    expect(campaigns.addPaid).toHaveBeenCalledWith(campaignId, 500);
  });

  it('does not add to the total again when Xendit repeats the callback', async () => {
    donations.findById.mockResolvedValue(pending as never);
    donations.settle.mockResolvedValue(null as never); // already settled

    const res = await hook({...paidBody, status: 'SETTLED'});
    expect(res.status).toBe(200);
    expect(campaigns.addPaid).not.toHaveBeenCalled();
  });

  it('ignores a callback whose invoice id or amount does not match', async () => {
    donations.findById.mockResolvedValue(pending as never);

    await hook({...paidBody, id: 'inv_other'});
    await hook({...paidBody, paid_amount: 1});
    expect(donations.settle).not.toHaveBeenCalled();
    expect(campaigns.addPaid).not.toHaveBeenCalled();
  });

  it('marks an expired invoice as expired', async () => {
    donations.findById.mockResolvedValue(pending as never);
    await hook({...paidBody, status: 'EXPIRED'});
    expect(donations.settle).toHaveBeenCalledWith(donationId, 'expired', {});
    expect(campaigns.addPaid).not.toHaveBeenCalled();
  });
});
