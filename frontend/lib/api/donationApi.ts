import {httpClient} from './httpClient';

/** Donations. Backend: /api/donations */

export type CampaignStatus = 'active' | 'closed';
export type DonationStatus = 'pending' | 'paid' | 'expired' | 'failed';

export type Campaign = {
  id: string;
  title: string;
  story: string;
  goal: number;
  raised: number;
  donorCount: number;
  closesOn: string | null;
  status: CampaignStatus;
  /** active and not past its closing date */
  open: boolean;
  /** set when paid donations reached the goal (the fundraiser then closed itself) */
  goalReachedAt: string | null;
  /** null = general fund for all the animals */
  animal: {id: string; name: string; photo: string | null} | null;
  /** uploaded cover photo */
  photo: string | null;
  /** what to show: the uploaded photo, else the animal's photo */
  image: string | null;
  createdAt: string;
};

export type Donation = {
  id: string;
  amount: number;
  donorName: string;
  donorEmail: string | null;
  message: string;
  anonymous: boolean;
  status: DonationStatus;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type StartDonationInput = {
  campaignId: string;
  amount: number;
  donorName?: string;
  donorEmail?: string;
  message?: string;
  anonymous?: boolean;
};

export type CampaignInput = {
  title: string;
  story?: string;
  goal: number;
  animalId?: string | null;
  closesOn?: string | null;
  photo?: File | null;
  removePhoto?: boolean;
};

/** multipart so a cover photo can ride along (empty strings clear animal / closing date) */
function toForm(input: Partial<CampaignInput>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (value instanceof File) form.set(key, value);
    else form.set(key, value === null ? '' : String(value));
  }
  return form;
}
const multipart = {headers: {'Content-Type': 'multipart/form-data'}};

// ----- public -----
/** Open fundraisers (closing soonest first), then ones funded in the last 14 days */
export async function getPublicCampaigns() {
  return (await httpClient.get<{campaigns: Campaign[]; paymentsEnabled: boolean}>('/donations/campaigns/public')).data;
}

/** Returns Xendit's hosted checkout link; the browser goes there to pay */
export async function startDonation(input: StartDonationInput) {
  return (await httpClient.post<{donationId: string; checkoutUrl: string}>('/donations', input)).data;
}

export async function getDonationStatus(id: string) {
  return (
    await httpClient.get<{status: DonationStatus; amount: number; campaignTitle: string | null}>(`/donations/${id}/status`)
  ).data;
}

// ----- Pet Guardian -----
export type MyDonation = {
  id: string;
  amount: number;
  status: Extract<DonationStatus, 'pending' | 'paid'>;
  campaignTitle: string;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
};

export async function getMyDonations() {
  return (await httpClient.get<{donations: MyDonation[]; totalGiven: number}>('/donations/mine')).data;
}

// ----- shelter (Donations department) -----
export async function listCampaigns() {
  return (await httpClient.get<{campaigns: Campaign[]}>('/donations/campaigns')).data.campaigns;
}

export async function getCampaign(id: string) {
  return (await httpClient.get<{campaign: Campaign; donations: Donation[]}>(`/donations/campaigns/${id}`)).data;
}

export async function createCampaign(input: CampaignInput) {
  return (await httpClient.post<{campaign: Campaign}>('/donations/campaigns', toForm(input), multipart)).data.campaign;
}

export async function updateCampaign(id: string, input: Partial<CampaignInput> & {status?: CampaignStatus}) {
  return (await httpClient.patch<{campaign: Campaign}>(`/donations/campaigns/${id}`, toForm(input), multipart)).data.campaign;
}
