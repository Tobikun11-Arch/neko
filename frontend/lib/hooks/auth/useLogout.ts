import {useMutation, useQueryClient} from '@tanstack/react-query';
import {logout} from '@/lib/api/authApi';
import {meQueryKey} from './useMeQuery';

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      // the public header's "signed in last time" hint (see HeaderAccount)
      try {
        localStorage.removeItem('neko:dashboard');
      } catch {}
      await queryClient.invalidateQueries({queryKey: meQueryKey});
      await queryClient.resetQueries({queryKey: meQueryKey});
    }
  });
}