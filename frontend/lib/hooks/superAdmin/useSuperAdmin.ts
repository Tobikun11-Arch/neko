import {useInfiniteQuery, useQuery} from '@tanstack/react-query';
import {getOverview, listActivity} from '@/lib/api/superAdminApi';

export const overviewQueryKey = ['super-admin', 'overview'] as const;
export const activityQueryKey = ['super-admin', 'activity'] as const;

export function useOverviewQuery() {
  return useQuery({queryKey: overviewQueryKey, queryFn: getOverview});
}

/** `withSignIns: false` hides "logged in" rows, which otherwise drown out real changes */
export function useActivityQuery(withSignIns = false) {
  return useInfiniteQuery({
    queryKey: [...activityQueryKey, withSignIns],
    queryFn: ({pageParam}) =>
      listActivity({before: pageParam, limit: 25, exclude: withSignIns ? undefined : 'auth.login'}),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: last =>
      last.hasMore ? last.entries[last.entries.length - 1]?.createdAt : undefined
  });
}
