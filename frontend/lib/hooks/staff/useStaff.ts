import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {
  createStaff,
  listStaff,
  resetStaffPassword,
  updateStaff,
  type AssignableRole
} from '@/lib/api/staffApi';
import type {Department} from '@/lib/api/authApi';

export const staffQueryKey = ['staff'] as const;

export function useStaffQuery() {
  return useQuery({queryKey: staffQueryKey, queryFn: listStaff});
}

export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createStaff,
    onSuccess: () => queryClient.invalidateQueries({queryKey: staffQueryKey})
  });
}

export function useUpdateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      data: Partial<{role: AssignableRole; department: Department | null; isActive: boolean}>;
    }) => updateStaff(vars.id, vars.data),
    onSuccess: () => queryClient.invalidateQueries({queryKey: staffQueryKey})
  });
}

export function useResetStaffPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetStaffPassword,
    onSuccess: () => queryClient.invalidateQueries({queryKey: staffQueryKey})
  });
}
