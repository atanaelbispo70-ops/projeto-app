/**
 * Componente de Planos de Assinatura
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { SUBSCRIPTION_PLANS, formatPrice, calculateDiscount, type SubscriptionPlan } from '@/types/subscription';

interface SubscriptionPlansProps {
  onSelectPlan: (plan: SubscriptionPlan) => void;
  isLoading?: boolean;
  selectedPlan?: SubscriptionPlan;
}

export function SubscriptionPlans({
  onSelectPlan,
  isLoading = false,
  selectedPlan,
}: SubscriptionPlansProps) {
  const [expandedPlan, setExpandedPlan] = useState<SubscriptionPlan | null>(null);
  const discount = calculateDiscount();

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        {/* Header */}
        <View className="mb-8 items-center">
          <Text className="text-3xl font-bold text-foreground mb-2">Escolha seu Plano</Text>
          <Text className="text-base text-muted text-center">
            Comece com teste gratuito ou escolha um plano pago
          </Text>
        </View>

        {/* Planos */}
        <View className="gap-4 mb-8">
          {Object.entries(SUBSCRIPTION_PLANS).map(([key, plan]) => (
            <PlanCard
              key={key}
              plan={plan}
              isSelected={selectedPlan === key}
              isExpanded={expandedPlan === key}
              onToggleExpand={() =>
                setExpandedPlan(expandedPlan === key ? null : (key as SubscriptionPlan))
              }
              onSelect={() => onSelectPlan(key as SubscriptionPlan)}
              isLoading={isLoading && selectedPlan === key}
              discount={key === 'annual' ? discount : undefined}
            />
          ))}
        </View>

        {/* Info */}
        <View className="p-4 bg-surface rounded-lg border border-border mb-4">
          <Text className="text-sm font-semibold text-foreground mb-2">💳 Pagamento Seguro</Text>
          <Text className="text-xs text-muted">
            Todos os pagamentos são processados com segurança via Stripe. Você pode cancelar a
            qualquer momento.
          </Text>
        </View>

        {/* FAQ */}
        <View className="p-4 bg-surface rounded-lg border border-border">
          <Text className="text-sm font-semibold text-foreground mb-2">❓ Dúvidas Frequentes</Text>
          <Text className="text-xs text-muted mb-1">
            • Posso cancelar a qualquer momento? Sim, sem penalidades.
          </Text>
          <Text className="text-xs text-muted mb-1">
            • Há reembolso? Sim, reembolso integral em 30 dias.
          </Text>
          <Text className="text-xs text-muted">
            • Posso trocar de plano? Sim, a qualquer momento com ajuste proporcional.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

interface PlanCardProps {
  plan: (typeof SUBSCRIPTION_PLANS)[keyof typeof SUBSCRIPTION_PLANS];
  isSelected: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSelect: () => void;
  isLoading: boolean;
  discount?: number;
}

function PlanCard({
  plan,
  isSelected,
  isExpanded,
  onToggleExpand,
  onSelect,
  isLoading,
  discount,
}: PlanCardProps) {
  const isTrialPlan = plan.id === 'trial';

  return (
    <TouchableOpacity
      onPress={onToggleExpand}
      activeOpacity={0.7}
      className={`rounded-lg border-2 overflow-hidden ${
        isSelected
          ? 'border-primary bg-primary bg-opacity-5'
          : plan.isPopular
            ? 'border-primary bg-surface'
            : 'border-border bg-surface'
      }`}
    >
      {/* Header */}
      <View className="p-4 flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2 mb-1">
            <Text className="text-lg font-bold text-foreground">{plan.name}</Text>
            {plan.isPopular && (
              <View className="bg-primary px-2 py-1 rounded">
                <Text className="text-xs font-bold text-background">Mais Popular</Text>
              </View>
            )}
            {discount && (
              <View className="bg-success px-2 py-1 rounded">
                <Text className="text-xs font-bold text-background">{discount}% OFF</Text>
              </View>
            )}
          </View>

          {/* Preço */}
          <View className="flex-row items-baseline gap-1">
            <Text className="text-2xl font-bold text-foreground">{formatPrice(plan.price)}</Text>
            <Text className="text-sm text-muted">
              {plan.durationDays === 7
                ? '/semana'
                : plan.durationDays === 30
                  ? '/mês'
                  : plan.durationDays === 365
                    ? '/ano'
                    : `/${plan.durationDays} dias`}
            </Text>
          </View>

          {/* Descrição */}
          <Text className="text-xs text-muted mt-1">{plan.description}</Text>
        </View>

        {/* Botão */}
        <View className="ml-4">
          {isLoading ? (
            <ActivityIndicator size="small" color="#0a7ea4" />
          ) : (
            <TouchableOpacity
              onPress={onSelect}
              className={`px-4 py-2 rounded-lg ${
                isSelected ? 'bg-primary' : isTrialPlan ? 'bg-success' : 'bg-primary'
              }`}
            >
              <Text className="text-sm font-bold text-background">
                {isTrialPlan ? 'Começar' : 'Escolher'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Expandido - Features */}
      {isExpanded && (
        <View className="border-t border-border px-4 py-4 bg-background bg-opacity-50">
          <Text className="text-sm font-semibold text-foreground mb-3">Inclui:</Text>

          {plan.features.map((feature, index) => (
            <View key={index} className="flex-row items-start gap-2 mb-2">
              <Text className="text-base text-success mt-0.5">✓</Text>
              <Text className="text-sm text-foreground flex-1">{feature}</Text>
            </View>
          ))}

          {/* Economia */}
          {plan.id === 'annual' && (
            <View className="mt-4 p-3 bg-success bg-opacity-10 rounded-lg border border-success">
              <Text className="text-xs font-bold text-success">
                💰 Economize $130.01 vs. plano mensal!
              </Text>
            </View>
          )}

          {/* Comparação */}
          {plan.id === 'monthly' && (
            <View className="mt-4 p-3 bg-warning bg-opacity-10 rounded-lg border border-warning">
              <Text className="text-xs text-warning">
                💡 Dica: O plano anual economiza 45% de desconto
              </Text>
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}
