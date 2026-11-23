import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import * as api from '@/lib/api/guardianApi';

const refreshKeys = [['guardian'], ['public']] as const;

function useRefresh() {
  const queryClient = useQueryClient();
  return () => Promise.all(refreshKeys.map(queryKey => queryClient.invalidateQueries({queryKey})));
}

export function useMyProfile(enabled = true) {
  return useQuery({queryKey: ['guardian', 'profile'], queryFn: api.getMyProfile, enabled});
}

export function useUpdateMyProfile() {
  const refresh = useRefresh();
  return useMutation({mutationFn: api.updateMyProfile, onSuccess: refresh});
}

export function useSubmitVerification() {
  const refresh = useRefresh();
  return useMutation({mutationFn: api.submitVerification, onSuccess: refresh});
}

export function useMyApplications(enabled = true) {
  return useQuery({queryKey: ['guardian', 'applications'], queryFn: api.listMyApplications, enabled});
}

export function useApplyToAdopt() {
  const refresh = useRefresh();
  return useMutation({mutationFn: api.applyToAdopt, onSuccess: refresh});
}

export function useWithdrawApplication() {
  const refresh = useRefresh();
  return useMutation({mutationFn: api.withdrawApplication, onSuccess: refresh});
}

export function usePublicAnimals() {
  return useQuery({queryKey: ['public', 'animals'], queryFn: () => api.listPublicAnimals()});
}

export function usePublicAnimal(id: string) {
  return useQuery({queryKey: ['public', 'animal', id], queryFn: () => api.getPublicAnimal(id)});
}
