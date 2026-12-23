import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import { useAuth } from './useAuth';

const SUBSCRIPTION_KEY = ['subscription'];

export const useSubscription = () => useQuery({ queryKey: SUBSCRIPTION_KEY, queryFn: billingService.getSubscription });

/** After any change to the plan: every screen that shows it reads it again. */
export const useRefreshSubscription = () => {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useCallback(async () => {
    await Promise.all([
      refreshUser(),
      ...[SUBSCRIPTION_KEY, ['myPlan'], ['billingPayments'], ['events']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    ]);
  }, [queryClient, refreshUser]);
};
