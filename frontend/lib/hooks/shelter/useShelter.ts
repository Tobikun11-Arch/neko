import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import * as api from '@/lib/api/shelterApi';
import type {AnimalStatus, AnimalType, ApplicationStatus, VerificationStatus} from '@/lib/api/shelterApi';

/** Every shelter change can affect lists, overviews and the activity log, so refresh them all */
function useRefreshAll() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({queryKey: ['shelter']}),
      queryClient.invalidateQueries({queryKey: ['super-admin']}),
      queryClient.invalidateQueries({queryKey: ['public']})
    ]);
}

export function useShelterAnimals(params: {status?: AnimalStatus; type?: AnimalType; q?: string}) {
  return useQuery({
    queryKey: ['shelter', 'animals', params],
    queryFn: () => api.listShelterAnimals(params),
    placeholderData: prev => prev
  });
}

export function useShelterAnimal(id: string | null) {
  return useQuery({
    queryKey: ['shelter', 'animal', id],
    queryFn: () => api.getShelterAnimal(id!),
    enabled: !!id
  });
}

export function useSaveAnimal() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (vars: {id?: string; form: FormData; onProgress?: (pct: number) => void}) =>
      vars.id ? api.updateAnimal(vars.id, vars.form, vars.onProgress) : api.createAnimal(vars.form, vars.onProgress),
    onSuccess: refresh
  });
}

export function useAnimalAction() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: async (
      vars:
        | {kind: 'medical'; id: string; data: Parameters<typeof api.addMedicalRecord>[1]}
        | {kind: 'clear' | 'unclear'; id: string}
        | {kind: 'deceased'; id: string}
    ) => {
      if (vars.kind === 'medical') return api.addMedicalRecord(vars.id, vars.data);
      if (vars.kind === 'deceased') return api.markAnimalDeceased(vars.id);
      return vars.kind === 'clear' ? api.clearAnimal(vars.id) : api.unclearAnimal(vars.id);
    },
    onSuccess: refresh
  });
}

export function useGuardians(status?: VerificationStatus) {
  return useQuery({
    queryKey: ['shelter', 'guardians', status ?? 'all'],
    queryFn: () => api.listGuardians(status)
  });
}

export function useGuardian(id: string | null) {
  return useQuery({queryKey: ['shelter', 'guardian', id], queryFn: () => api.getGuardian(id!), enabled: !!id});
}

export function useDecideGuardian() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (vars: {id: string; decision: 'approve' | 'reject'; note: string}) =>
      api.decideGuardian(vars.id, vars.decision, vars.note),
    onSuccess: refresh
  });
}

export function useApplications(status?: ApplicationStatus[]) {
  return useQuery({
    queryKey: ['shelter', 'applications', status?.join(',') ?? 'all'],
    queryFn: () => api.listApplications(status)
  });
}

export function useApplication(id: string | null) {
  return useQuery({
    queryKey: ['shelter', 'application', id],
    queryFn: () => api.getApplication(id!),
    enabled: !!id
  });
}

export function useApplicationAction() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: async (
      vars:
        | {kind: 'step'; id: string; data: Parameters<typeof api.stepApplication>[1]}
        | {kind: 'decide'; id: string; decision: 'approve' | 'reject'; note: string}
        | {kind: 'complete'; id: string}
    ) => {
      if (vars.kind === 'step') return api.stepApplication(vars.id, vars.data);
      if (vars.kind === 'decide') return api.decideApplication(vars.id, vars.decision, vars.note);
      return api.completeApplication(vars.id);
    },
    onSuccess: refresh
  });
}

export function useShelterDashboard() {
  return useQuery({queryKey: ['shelter', 'dashboard'], queryFn: api.getShelterDashboard});
}

export function useTeamActivity(limit: number) {
  return useQuery({queryKey: ['shelter', 'activity', limit], queryFn: () => api.listTeamActivity({limit})});
}

export function useShelterSummary(range: {from?: string; to?: string} = {}) {
  return useQuery({
    queryKey: ['shelter', 'summary', range],
    queryFn: () => api.getShelterSummary(range)
  });
}
