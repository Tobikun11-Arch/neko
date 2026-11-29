import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import * as api from '@/lib/api/donationApi';
import type {CampaignInput, CampaignStatus} from '@/lib/api/donationApi';

export function usePublicCampaigns() {
  return useQuery({queryKey: ['public', 'campaign'], queryFn: api.getPublicCampaigns});
}

export function useStartDonation() {
  return useMutation({mutationFn: api.startDonation});
}

/**
 * The thank-you page asks until Xendit's webhook has marked the donation paid
 * (usually a few seconds after the donor is sent back).
 */
export function useDonationStatus(id: string | null) {
  return useQuery({
    queryKey: ['public', 'donation', id],
    queryFn: () => api.getDonationStatus(id!),
    enabled: !!id,
    refetchInterval: q => (q.state.data?.status === 'pending' && q.state.dataUpdateCount < 40 ? 3000 : false)
  });
}

export function useMyDonations() {
  return useQuery({queryKey: ['guardian', 'donations'], queryFn: api.getMyDonations});
}

export function useCampaigns() {
  return useQuery({queryKey: ['shelter', 'campaigns'], queryFn: api.listCampaigns});
}

export function useCampaign(id: string | null) {
  return useQuery({queryKey: ['shelter', 'campaign', id], queryFn: () => api.getCampaign(id!), enabled: !!id});
}

function useRefresh() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({queryKey: ['shelter']}),
      qc.invalidateQueries({queryKey: ['public', 'campaign']}),
      qc.invalidateQueries({queryKey: ['super-admin']})
    ]);
}

export function useCreateCampaign() {
  const refresh = useRefresh();
  return useMutation({mutationFn: (input: CampaignInput) => api.createCampaign(input), onSuccess: refresh});
}

export function useUpdateCampaign() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({id, ...input}: Partial<CampaignInput> & {id: string; status?: CampaignStatus}) =>
      api.updateCampaign(id, input),
    onSuccess: refresh
  });
}
