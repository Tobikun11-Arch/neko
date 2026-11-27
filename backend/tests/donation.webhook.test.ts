import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import {campaignRepository, donationRepository} from '../api/repositories/donation.repository';
import {emailService} from '../api/services/email.service';
import {donationService} from '../api/services/donation.service';

jest.mock('../api/repositories/donation.repository', () => ({
  campaignRepository: {addPaid: jest.fn(), findById: jest.fn(), findCurrent: jest.fn(), closeIfGoalReached: jest.fn(), listFundedButOpen: jest.fn()},
  donationRepository: {findById: jest.fn(), settle: jest.fn(), paidDonorsOf: jest.fn()}
}));
jest.mock('../api/services/email.service', () => ({emailService: {sendEmail: jest.fn()}}));
const mail = jest.mocked(emailService);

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
    expect(mail.sendEmail).not.toHaveBeenCalled(); // goal not reached (closeIfGoalReached → undefined)
  });

  it('closes the fundraiser at its goal and thanks every donor once', async () => {
    donations.findById.mockResolvedValue(pending as never);
    donations.settle.mockResolvedValue({...pending, status: 'paid'} as never);
    campaigns.closeIfGoalReached.mockResolvedValue({title: 'Mochi', goal: 1000, raised: 1200, donorCount: 2} as never);
    donations.paidDonorsOf.mockResolvedValue([
      {_id: 'ana@example.com', name: 'Ana', total: 700},
      {_id: 'ben@example.com', name: 'Ben', total: 500}
    ] as never);
    mail.sendEmail.mockResolvedValueOnce(undefined as never).mockRejectedValueOnce(new Error('smtp down'));

    const res = await hook(paidBody);
    expect(res.status).toBe(200); // a failed email never fails the webhook
    expect(mail.sendEmail).toHaveBeenCalledTimes(2);
    expect(mail.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({to: 'ana@example.com', subject: expect.stringContaining('fully funded')})
    );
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

  it('closes a fundraiser that was already over its goal when the homepage loads', async () => {
    campaigns.listFundedButOpen.mockResolvedValue([{_id: campaignId}] as never);
    campaigns.closeIfGoalReached.mockResolvedValue({title: 'Honesto', goal: 10000, raised: 11000, donorCount: 1} as never);
    donations.paidDonorsOf.mockResolvedValue([{_id: 'ana@example.com', name: 'Ana', total: 11000}] as never);
    campaigns.findCurrent.mockResolvedValue(null as never);
    mail.sendEmail.mockResolvedValue(undefined as never);

    await donationService.current();
    expect(campaigns.closeIfGoalReached).toHaveBeenCalledWith(campaignId);
    expect(mail.sendEmail).toHaveBeenCalledTimes(1);
  });
});
