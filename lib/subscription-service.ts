/**
 * Serviço de Assinatura com Integração Stripe
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  Subscription,
  SubscriptionPlan,
  SubscriptionPayment,
  LicenseKey,
  CheckoutSession,
  SubscriptionUser,
} from '@/types/subscription';
import {
  SUBSCRIPTION_PLANS,
  generateLicenseKey,
  calculateExpirationDate,
  isSubscriptionActive,
  getDaysRemaining,
} from '@/types/subscription';

const STORAGE_KEYS = {
  SUBSCRIPTION: '@subscription/data',
  LICENSE_KEY: '@subscription/license_key',
  PAYMENTS: '@subscription/payments',
  USER_SUBSCRIPTION: '@subscription/user',
};

export class SubscriptionService {
  private stripePublishableKey: string;
  private apiBaseUrl: string;

  constructor(stripeKey: string, apiUrl: string = 'http://localhost:3000') {
    this.stripePublishableKey = stripeKey;
    this.apiBaseUrl = apiUrl;
  }

  /**
   * Criar nova assinatura
   */
  async createSubscription(
    userId: string,
    plan: SubscriptionPlan
  ): Promise<Subscription> {
    const subscription: Subscription = {
      id: `sub_${Date.now()}`,
      userId,
      plan,
      status: 'active',
      startDate: Date.now(),
      endDate: calculateExpirationDate(plan),
      autoRenew: true,
      licenseKey: generateLicenseKey(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await AsyncStorage.setItem(STORAGE_KEYS.SUBSCRIPTION, JSON.stringify(subscription));
    return subscription;
  }

  /**
   * Obter assinatura atual
   */
  async getSubscription(userId: string): Promise<Subscription | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SUBSCRIPTION);
      if (!data) return null;

      const subscription = JSON.parse(data) as Subscription;
      if (subscription.userId === userId) {
        return subscription;
      }
      return null;
    } catch (error) {
      console.error('Erro ao obter assinatura:', error);
      return null;
    }
  }

  /**
   * Atualizar plano de assinatura
   */
  async upgradePlan(userId: string, newPlan: SubscriptionPlan): Promise<Subscription> {
    const subscription = await this.getSubscription(userId);
    if (!subscription) {
      throw new Error('Assinatura não encontrada');
    }

    subscription.plan = newPlan;
    subscription.endDate = calculateExpirationDate(newPlan);
    subscription.updatedAt = Date.now();

    await AsyncStorage.setItem(STORAGE_KEYS.SUBSCRIPTION, JSON.stringify(subscription));
    return subscription;
  }

  /**
   * Cancelar assinatura
   */
  async cancelSubscription(userId: string): Promise<void> {
    const subscription = await this.getSubscription(userId);
    if (!subscription) {
      throw new Error('Assinatura não encontrada');
    }

    subscription.status = 'cancelled';
    subscription.autoRenew = false;
    subscription.updatedAt = Date.now();

    await AsyncStorage.setItem(STORAGE_KEYS.SUBSCRIPTION, JSON.stringify(subscription));
  }

  /**
   * Renovar assinatura
   */
  async renewSubscription(userId: string): Promise<Subscription> {
    const subscription = await this.getSubscription(userId);
    if (!subscription) {
      throw new Error('Assinatura não encontrada');
    }

    subscription.startDate = Date.now();
    subscription.endDate = calculateExpirationDate(subscription.plan);
    subscription.status = 'active';
    subscription.updatedAt = Date.now();

    await AsyncStorage.setItem(STORAGE_KEYS.SUBSCRIPTION, JSON.stringify(subscription));
    return subscription;
  }

  /**
   * Gerar chave de licença
   */
  async generateLicenseKey(userId: string, plan: SubscriptionPlan): Promise<LicenseKey> {
    const subscription = await this.getSubscription(userId);
    if (!subscription) {
      throw new Error('Assinatura não encontrada');
    }

    const licenseKey: LicenseKey = {
      id: `lic_${Date.now()}`,
      key: generateLicenseKey(),
      userId,
      subscriptionId: subscription.id,
      plan,
      isActive: true,
      activatedAt: Date.now(),
      expiresAt: subscription.endDate,
      deviceCount: 0,
      maxDevices: plan === 'annual' ? 5 : plan === 'monthly' ? 3 : 1,
      createdAt: Date.now(),
    };

    await AsyncStorage.setItem(STORAGE_KEYS.LICENSE_KEY, JSON.stringify(licenseKey));
    return licenseKey;
  }

  /**
   * Validar chave de licença
   */
  async validateLicenseKey(key: string): Promise<boolean> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.LICENSE_KEY);
      if (!data) return false;

      const licenseKey = JSON.parse(data) as LicenseKey;
      return (
        licenseKey.key === key &&
        licenseKey.isActive &&
        licenseKey.expiresAt > Date.now()
      );
    } catch (error) {
      console.error('Erro ao validar chave:', error);
      return false;
    }
  }

  /**
   * Criar sessão de checkout Stripe
   */
  async createCheckoutSession(
    userId: string,
    plan: SubscriptionPlan
  ): Promise<CheckoutSession> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/checkout/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          plan,
          priceId: this.getPriceId(plan),
        }),
      });

      if (!response.ok) {
        throw new Error('Erro ao criar sessão de checkout');
      }

      const session = (await response.json()) as CheckoutSession;
      return session;
    } catch (error) {
      console.error('Erro ao criar checkout:', error);
      throw error;
    }
  }

  /**
   * Processar pagamento
   */
  async processPayment(
    userId: string,
    plan: SubscriptionPlan,
    paymentMethodId: string
  ): Promise<SubscriptionPayment> {
    try {
      const planDetails = SUBSCRIPTION_PLANS[plan];
      const response = await fetch(`${this.apiBaseUrl}/api/payment/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          plan,
          amount: planDetails.price,
          currency: planDetails.currency,
          paymentMethodId,
        }),
      });

      if (!response.ok) {
        throw new Error('Erro ao processar pagamento');
      }

      const payment = (await response.json()) as SubscriptionPayment;

      if (payment.status === 'completed') {
        await this.createSubscription(userId, plan);
      }

      return payment;
    } catch (error) {
      console.error('Erro ao processar pagamento:', error);
      throw error;
    }
  }

  /**
   * Obter histórico de pagamentos
   */
  async getPaymentHistory(userId: string): Promise<SubscriptionPayment[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENTS);
      if (!data) return [];

      const payments = JSON.parse(data) as SubscriptionPayment[];
      return payments.filter((p) => p.userId === userId);
    } catch (error) {
      console.error('Erro ao obter histórico:', error);
      return [];
    }
  }

  /**
   * Verificar se usuário tem acesso
   */
  async hasAccess(userId: string): Promise<boolean> {
    const subscription = await this.getSubscription(userId);
    if (!subscription) return false;
    return isSubscriptionActive(subscription);
  }

  /**
   * Obter informações de acesso
   */
  async getAccessInfo(userId: string): Promise<{
    hasAccess: boolean;
    plan: SubscriptionPlan | null;
    daysRemaining: number;
    status: string;
  }> {
    const subscription = await this.getSubscription(userId);

    if (!subscription) {
      return {
        hasAccess: false,
        plan: null,
        daysRemaining: 0,
        status: 'no_subscription',
      };
    }

    const hasAccess = isSubscriptionActive(subscription);
    const daysRemaining = getDaysRemaining(subscription.endDate);

    return {
      hasAccess,
      plan: subscription.plan,
      daysRemaining,
      status: subscription.status,
    };
  }

  /**
   * Obter informações do usuário com assinatura
   */
  async getSubscriptionUser(userId: string): Promise<SubscriptionUser | null> {
    const subscription = await this.getSubscription(userId);
    if (!subscription) return null;

    const licenseData = await AsyncStorage.getItem(STORAGE_KEYS.LICENSE_KEY);
    const license = licenseData ? (JSON.parse(licenseData) as LicenseKey) : null;

    return {
      id: userId,
      email: '', // Será preenchido pelo backend
      name: '', // Será preenchido pelo backend
      subscriptionPlan: subscription.plan,
      subscriptionStatus: subscription.status as any,
      subscriptionEndDate: subscription.endDate,
      licenseKey: license?.key || '',
      licenseStatus: license?.isActive ? 'valid' : 'inactive',
      createdAt: subscription.createdAt,
      nextBillingDate: subscription.renewalDate,
    };
  }

  /**
   * Obter ID do preço Stripe
   */
  private getPriceId(plan: SubscriptionPlan): string {
    const priceIds: Record<SubscriptionPlan, string> = {
      trial: 'price_trial',
      weekly: 'price_weekly_19',
      monthly: 'price_monthly_36',
      annual: 'price_annual_239',
    };
    return priceIds[plan];
  }

  /**
   * Simular trial gratuito
   */
  async startTrial(userId: string): Promise<Subscription> {
    const subscription = await this.createSubscription(userId, 'trial');
    return subscription;
  }

  /**
   * Verificar se trial expirou
   */
  async isTrialExpired(userId: string): Promise<boolean> {
    const subscription = await this.getSubscription(userId);
    if (!subscription || subscription.plan !== 'trial') return true;
    return subscription.endDate < Date.now();
  }

  /**
   * Converter trial para plano pago
   */
  async convertTrialToPaid(
    userId: string,
    plan: Exclude<SubscriptionPlan, 'trial'>
  ): Promise<Subscription> {
    return this.upgradePlan(userId, plan);
  }
}

/**
 * Instância global do serviço
 */
let subscriptionService: SubscriptionService | null = null;

export function initializeSubscriptionService(
  stripeKey: string,
  apiUrl?: string
): SubscriptionService {
  subscriptionService = new SubscriptionService(stripeKey, apiUrl);
  return subscriptionService;
}

export function getSubscriptionService(): SubscriptionService {
  if (!subscriptionService) {
    throw new Error('SubscriptionService não foi inicializado');
  }
  return subscriptionService;
}
