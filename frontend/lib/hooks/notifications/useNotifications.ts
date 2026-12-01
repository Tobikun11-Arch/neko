import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {listNotifications, markNotificationsRead} from '@/lib/api/notificationApi';

const key = ['notifications'] as const;

// shortcut: polls every 30s, switch to websockets/SSE if it needs to be instant
export function useNotifications() {
  return useQuery({queryKey: key, queryFn: listNotifications, refetchInterval: 30_000});
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({queryKey: key})
  });
}
