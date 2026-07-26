/**
 * Tela de Assinatura
 */

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { SubscriptionPlans } from '@/components/subscription-plans';
import { useSubscription } from '@/hooks/use-subscription';
// import { useAuth } from '@/hooks/use-auth';
import type { SubscriptionPlan } from '@/types/subscription';

export default function SubscriptionScreen() {
  // const { user } = useAuth();
  const userId = 'demo-user'; // Usar ID de demonstração

  const {
    subscription,
    hasAccess,
    isLoading,
    error,
    daysRemaining,
    selectPlan,
    cancelSubscription,
    startTrial,
  } = useSubscription(userId);

  const [showPlans, setShowPlans] = useState(!hasAccess);

  // Mostrar erro se houver
  useEffect(() => {
    if (error) {
      Alert.alert('Erro', error);
    }
  }, [error]);

  if (isLoading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-foreground">Carregando...</Text>
      </ScreenContainer>
    );
  }

  // Se tem acesso, mostrar status da assinatura
  if (hasAccess && subscription && !showPlans) {
    return (
      <ScreenContainer className="p-4">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          {/* Header */}
          <View className="mb-8 items-center">
            <Text className="text-3xl font-bold text-foreground mb-2">✓ Assinatura Ativa</Text>
            <Text className="text-base text-muted">Você tem acesso completo ao bot</Text>
          </View>

          {/* Status Card */}
          <View className="p-6 bg-primary bg-opacity-10 rounded-lg border border-primary mb-6">
            <View className="mb-4">
              <Text className="text-sm text-muted mb-1">Plano Atual</Text>
              <Text className="text-2xl font-bold text-primary capitalize">
                {subscription.plan}
              </Text>
            </View>

            <View className="mb-4">
              <Text className="text-sm text-muted mb-1">Dias Restantes</Text>
              <Text className="text-2xl font-bold text-foreground">{daysRemaining} dias</Text>
            </View>

            <View>
              <Text className="text-sm text-muted mb-1">Expira em</Text>
              <Text className="text-base text-foreground">
                {new Date(subscription.endDate).toLocaleDateString('pt-BR')}
              </Text>
            </View>
          </View>

          {/* Aviso se próximo do vencimento */}
          {daysRemaining < 7 && daysRemaining > 0 && (
            <View className="p-4 bg-warning bg-opacity-10 rounded-lg border border-warning mb-6">
              <Text className="text-sm font-bold text-warning mb-1">⚠️ Vencimento Próximo</Text>
              <Text className="text-xs text-warning">
                Sua assinatura vence em {daysRemaining} dias. Renove agora para não perder acesso.
              </Text>
            </View>
          )}

          {/* Botões */}
          <View className="gap-3 mt-auto">
            <TouchableOpacity
              onPress={() => setShowPlans(true)}
              className="bg-primary p-4 rounded-lg items-center"
            >
              <Text className="text-base font-bold text-background">Fazer Upgrade</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                Alert.alert(
                  'Cancelar Assinatura',
                  'Tem certeza que deseja cancelar? Você perderá acesso ao bot.',
                  [
                    { text: 'Não', style: 'cancel' },
                    {
                      text: 'Sim, Cancelar',
                      style: 'destructive',
                      onPress: cancelSubscription,
                    },
                  ]
                );
              }}
              className="bg-error bg-opacity-10 p-4 rounded-lg items-center border border-error"
            >
              <Text className="text-base font-bold text-error">Cancelar Assinatura</Text>
            </TouchableOpacity>
          </View>

          {/* FAQ */}
          <View className="mt-8 p-4 bg-surface rounded-lg">
            <Text className="text-sm font-bold text-foreground mb-3">Precisa de Ajuda?</Text>
            <Text className="text-xs text-muted mb-2">
              📧 Email: support@tradingbot.com
            </Text>
            <Text className="text-xs text-muted">
              💬 Chat: Disponível 24/7 no app
            </Text>
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  }

  // Mostrar planos de assinatura
  return (
    <SubscriptionPlans
      onSelectPlan={async (plan: SubscriptionPlan) => {
        try {
          if (plan === 'trial') {
            await startTrial();
            Alert.alert('Sucesso', 'Trial iniciado! Você tem 7 dias de acesso gratuito.');
          } else {
            await selectPlan(plan);
            Alert.alert(
              'Sucesso',
              `Você selecionou o plano ${plan}. Redirecionando para pagamento...`
            );
            // Aqui você redirecionaria para o Stripe Checkout
          }
          setShowPlans(false);
        } catch (err) {
          Alert.alert('Erro', 'Não foi possível processar sua solicitação');
        }
      }}
      isLoading={isLoading}
      selectedPlan={subscription?.plan}
    />
  );
}
