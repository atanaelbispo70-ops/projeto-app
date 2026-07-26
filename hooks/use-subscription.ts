/**
 * Hook React para Gerenciar Assinatura
 */

import { useEffect, useState, useCallback } from 'react';
import { getSubscriptionService } from '@/lib/subscription-service';
import type { Subscription, SubscriptionPlan, SubscriptionUser } from '@/types/subscription';

interface UseSubscriptionReturn {
  subscription: Subscription | null;
  user: SubscriptionUser | null;
  hasAccess: boolean;
  isLoading: boolean;
  error: string | null;
  daysRemaining: number;
  selectPlan: (plan: SubscriptionPlan) => Promise<void>;
  upgradePlan: (plan: SubscriptionPlan) => Promise<void>;
  cancelSubscription: () => Promise<void>;
  renewSubscription: () => Promise<void>;
  startTrial: () => Promise<void>;
}

export function useSubscription(userId: string): UseSubscriptionReturn {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [user, setUser] = useState<SubscriptionUser | null>(null);
  const [hasAccess, setHasAccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [daysRemaining, setDaysRemaining] = useState(0);

  // Carregar dados de assinatura
  useEffect(() => {
    const loadSubscription = async () => {
      try {
        setIsLoading(true);
        const service = getSubscriptionService();

        const sub = await service.getSubscription(userId);
        const usr = await service.getSubscriptionUser(userId);
        const access = await service.hasAccess(userId);

        setSubscription(sub);
        setUser(usr);
        setHasAccess(access);

        if (sub) {
          const days = Math.ceil((sub.endDate - Date.now()) / (24 * 60 * 60 * 1000));
          setDaysRemaining(Math.max(0, days));
        }

        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar assinatura');
        console.error('Erro ao carregar assinatura:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadSubscription();

    // Atualizar a cada minuto
    const interval = setInterval(loadSubscription, 60000);
    return () => clearInterval(interval);
  }, [userId]);

  // Selecionar plano (nova assinatura)
  const selectPlan = useCallback(
    async (plan: SubscriptionPlan) => {
      try {
        setIsLoading(true);
        const service = getSubscriptionService();
        const newSub = await service.createSubscription(userId, plan);
        setSubscription(newSub);
        setHasAccess(true);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao selecionar plano');
        console.error('Erro ao selecionar plano:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [userId]
  );

  // Fazer upgrade de plano
  const upgradePlan = useCallback(
    async (plan: SubscriptionPlan) => {
      try {
        setIsLoading(true);
        const service = getSubscriptionService();
        const upgraded = await service.upgradePlan(userId, plan);
        setSubscription(upgraded);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao fazer upgrade');
        console.error('Erro ao fazer upgrade:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [userId]
  );

  // Cancelar assinatura
  const cancelSubscription = useCallback(async () => {
    try {
      setIsLoading(true);
      const service = getSubscriptionService();
      await service.cancelSubscription(userId);
      setSubscription(null);
      setHasAccess(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cancelar assinatura');
      console.error('Erro ao cancelar:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Renovar assinatura
  const renewSubscription = useCallback(async () => {
    try {
      setIsLoading(true);
      const service = getSubscriptionService();
      const renewed = await service.renewSubscription(userId);
      setSubscription(renewed);
      setHasAccess(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao renovar assinatura');
      console.error('Erro ao renovar:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Começar trial gratuito
  const startTrial = useCallback(async () => {
    try {
      setIsLoading(true);
      const service = getSubscriptionService();
      const trial = await service.startTrial(userId);
      setSubscription(trial);
      setHasAccess(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao começar trial');
      console.error('Erro ao começar trial:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  return {
    subscription,
    user,
    hasAccess,
    isLoading,
    error,
    daysRemaining,
    selectPlan,
    upgradePlan,
    cancelSubscription,
    renewSubscription,
    startTrial,
  };
}
