import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { RenewalStatus } from './types';

export const queryKeys = {
  passes: ['passes'] as const,
  currentPass: ['passes', 'current'] as const,
  pass: (id: number) => ['passes', id] as const,
  renewals: ['renewals'] as const,
  renewal: (id: number) => ['renewals', id] as const,
  routes: (activeOnly: boolean) => ['catalog', 'routes', activeOnly] as const,
  passTypes: (activeOnly: boolean) => ['catalog', 'pass-types', activeOnly] as const,
  fareConfig: ['catalog', 'fare-config'] as const,
  quote: (passTypeId: number, routeId: number, months: number) =>
    ['quote', passTypeId, routeId, months] as const,
  summary: ['insights', 'summary'] as const,
  overview: ['insights', 'overview'] as const,
  activity: ['insights', 'activity'] as const,
  notifications: ['notifications'] as const,
  queue: (params: unknown) => ['queue', params] as const,
  queueCounts: ['queue', 'counts'] as const,
  clerkStats: ['clerk', 'stats'] as const,
};

export const useSummary = () =>
  useQuery({ queryKey: queryKeys.summary, queryFn: api.summary });

export const useCurrentPass = () =>
  useQuery({ queryKey: queryKeys.currentPass, queryFn: api.currentPass });

export const usePasses = () => useQuery({ queryKey: queryKeys.passes, queryFn: api.passes });

export const usePass = (id: number) =>
  useQuery({ queryKey: queryKeys.pass(id), queryFn: () => api.pass(id), enabled: Number.isFinite(id) && id > 0 });

export const useRenewals = () =>
  useQuery({ queryKey: queryKeys.renewals, queryFn: api.renewals });

export const useRenewal = (id: number) =>
  useQuery({ queryKey: queryKeys.renewal(id), queryFn: () => api.renewal(id), enabled: Number.isFinite(id) && id > 0 });

export const useRoutes = (activeOnly = true) =>
  useQuery({ queryKey: queryKeys.routes(activeOnly), queryFn: () => api.routes(activeOnly) });

export const usePassTypes = (activeOnly = true) =>
  useQuery({ queryKey: queryKeys.passTypes(activeOnly), queryFn: () => api.passTypes(activeOnly) });

export const useFareConfig = () =>
  useQuery({ queryKey: queryKeys.fareConfig, queryFn: api.fareConfig, staleTime: 60_000 });

export const useFareQuote = (passTypeId: number | null, routeId: number | null, months: number) =>
  useQuery({
    queryKey: queryKeys.quote(passTypeId ?? 0, routeId ?? 0, months),
    queryFn: () => api.fareQuote(passTypeId as number, routeId as number, months),
    enabled: Boolean(passTypeId && routeId),
    placeholderData: (previous) => previous,
  });

export const useNotifications = () =>
  useQuery({
    queryKey: queryKeys.notifications,
    queryFn: api.notifications,
    refetchInterval: 60_000,
  });

export const useQueue = (params: {
  status?: RenewalStatus | 'ALL';
  passTypeId?: number;
  q?: string;
  page?: number;
  size?: number;
}) =>
  useQuery({
    queryKey: queryKeys.queue(params),
    queryFn: () => api.queue(params),
    placeholderData: (previous) => previous,
  });

export const useQueueCounts = () =>
  useQuery({ queryKey: queryKeys.queueCounts, queryFn: api.queueCounts });

export const useClerkStats = () =>
  useQuery({ queryKey: queryKeys.clerkStats, queryFn: api.clerkStats });

export const useOverview = () =>
  useQuery({ queryKey: queryKeys.overview, queryFn: api.overview });

export const useActivity = () =>
  useQuery({ queryKey: queryKeys.activity, queryFn: api.activity });

export const usePayRenewal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, method }: { id: number; method: string }) => api.payRenewal(id, method),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.renewals });
      queryClient.invalidateQueries({ queryKey: queryKeys.passes });
      queryClient.invalidateQueries({ queryKey: queryKeys.summary });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
};

export const useCancelRenewal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.cancelRenewal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.renewals });
      queryClient.invalidateQueries({ queryKey: queryKeys.summary });
    },
  });
};

export const useDecide = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approve, remark }: { id: number; approve: boolean; remark: string }) =>
      api.decide(id, approve, remark),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.clerkStats });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
};
