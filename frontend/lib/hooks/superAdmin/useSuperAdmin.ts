import {useInfiniteQuery, useQuery} from '@tanstack/react-query';
import {getOverview, listActivity} from '@/lib/api/superAdminApi';

export const overviewQueryKey = ['super-admin', 'overview'] as const;
export const activityQueryKey = ['super-admin', 'activity'] as const;

export function useOverviewQuery() {
  return useQuery({queryKey: overviewQueryKey, queryFn: getOverview});
}

export function useActivityQuery() {
  return useInfiniteQuery({
    queryKey: activityQueryKey,
    queryFn: ({pageParam}) => listActivity({before: pageParam, limit: 25}),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: last =>
      last.hasMore ? last.entries[last.entries.length - 1]?.createdAt : undefined
  });
}
