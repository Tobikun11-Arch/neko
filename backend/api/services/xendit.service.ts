import {timingSafeEqual} from 'crypto';
import {env} from '../config/env';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {logger} from '../logging/logger';

const XENDIT_API = 'https://api.xendit.co';

export type XenditInvoice = {
  id: string;
  external_id: string;
  status: 'PENDING' | 'PAID' | 'SETTLED' | 'EXPIRED';
  amount: number;
  invoice_url: string;
  expiry_date: string;
};

/** The fields we read from Xendit's invoice callback (it sends more) */
export type XenditInvoiceCallback = {
  id?: string;
  external_id?: string;
  status?: string;
  amount?: number;
  paid_amount?: number;
  payment_method?: string;
  payment_channel?: string;
  paid_at?: string;
};

function authHeader() {
  if (!env.XENDIT_SECRET_KEY) {
    throw new ApiError(503, ErrorCodes.PAYMENTS_NOT_CONFIGURED, 'Online donations are not set up yet');
  }
  // Xendit uses HTTP Basic auth: the secret key as the username, empty password
  return `Basic ${Buffer.from(`${env.XENDIT_SECRET_KEY}:`).toString('base64')}`;
}

export const xenditService = {
  isConfigured: () => Boolean(env.XENDIT_SECRET_KEY),

  /** Creates a hosted checkout page (GCash, Maya, cards, banks) for one donation */
  async createInvoice(params: {
    externalId: string;
    amount: number;
    description: string;
    payerEmail?: string | null;
    payerName?: string | null;
    successRedirectUrl: string;
    failureRedirectUrl: string;
  }): Promise<XenditInvoice> {
    const res = await fetch(`${XENDIT_API}/v2/invoices`, {
      method: 'POST',
      headers: {Authorization: authHeader(), 'Content-Type': 'application/json'},
      body: JSON.stringify({
        external_id: params.externalId,
        amount: params.amount,
        currency: 'PHP',
        description: params.description,
        invoice_duration: 24 * 60 * 60,
        success_redirect_url: params.successRedirectUrl,
        failure_redirect_url: params.failureRedirectUrl,
        ...(params.payerEmail ? {payer_email: params.payerEmail} : {}),
        ...(params.payerName || params.payerEmail
          ? {customer: {given_names: params.payerName || undefined, email: params.payerEmail || undefined}}
          : {})
      })
    }).catch(err => {
      logger.error({err}, 'Could not reach Xendit');
      throw new ApiError(502, ErrorCodes.PAYMENT_FAILED, 'Could not start the payment. Please try again.');
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {error_code?: string; message?: string} | null;
      logger.error({status: res.status, code: body?.error_code, message: body?.message}, 'Xendit rejected the invoice');
      throw new ApiError(502, ErrorCodes.PAYMENT_FAILED, 'Could not start the payment. Please try again.');
    }

    return (await res.json()) as XenditInvoice;
  },

  /** Checks the x-callback-token header against the token from the Xendit dashboard */
  verifyCallbackToken(token: string | undefined): boolean {
    const expected = env.XENDIT_CALLBACK_TOKEN;
    if (!expected || !token) return false;
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
};
