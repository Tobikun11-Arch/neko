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

/** Account changes also change the Super Admin's overview and activity log */
function invalidateStaffData(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({queryKey: staffQueryKey}),
    queryClient.invalidateQueries({queryKey: ['super-admin']})
  ]);
}

export function useStaffQuery() {
  return useQuery({queryKey: staffQueryKey, queryFn: listStaff});
}

export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createStaff,
    onSuccess: () => invalidateStaffData(queryClient)
  });
}

export function useUpdateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      data: Partial<{role: AssignableRole; department: Department | null; isActive: boolean}>;
    }) => updateStaff(vars.id, vars.data),
    onSuccess: () => invalidateStaffData(queryClient)
  });
}

export function useResetStaffPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetStaffPassword,
    onSuccess: () => invalidateStaffData(queryClient)
  });
}
