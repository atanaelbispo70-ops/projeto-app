/**
 * Tipos para Sistema de Assinatura e Pagamento
 */

export type SubscriptionPlan = 'trial' | 'weekly' | 'monthly' | 'annual';

export interface PlanDetails {
  id: SubscriptionPlan;
  name: string;
  price: number;
  currency: string;
  durationDays: number;
  features: string[];
  description: string;
  isPopular?: boolean;
}

export interface Subscription {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: 'active' | 'cancelled' | 'expired' | 'pending';
  startDate: number;
  endDate: number;
  renewalDate?: number;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  licenseKey: string;
  autoRenew: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SubscriptionPayment {
  id: string;
  subscriptionId: string;
  userId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  stripePaymentIntentId: string;
  method: 'card' | 'paypal' | 'apple_pay' | 'google_pay';
  createdAt: number;
  completedAt?: number;
  failureReason?: string;
}

export interface LicenseKey {
  id: string;
  key: string;
  userId: string;
  subscriptionId: string;
  plan: SubscriptionPlan;
  isActive: boolean;
  activatedAt?: number;
  expiresAt: number;
  deviceCount: number;
  maxDevices: number;
  createdAt: number;
}

export interface SubscriptionUser {
  id: string;
  email: string;
  name: string;
  subscriptionPlan: SubscriptionPlan;
  subscriptionStatus: 'active' | 'cancelled' | 'expired' | 'trial';
  subscriptionEndDate: number;
  licenseKey: string;
  licenseStatus: 'valid' | 'expired' | 'inactive';
  createdAt: number;
  lastPaymentDate?: number;
  nextBillingDate?: number;
}

export interface CheckoutSession {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  amount: number;
  status: 'pending' | 'completed' | 'cancelled';
  stripeSessionId: string;
  checkoutUrl: string;
  expiresAt: number;
  createdAt: number;
}

export interface SubscriptionResponse {
  success: boolean;
  message: string;
  data?: Subscription | SubscriptionUser | LicenseKey;
  error?: string;
}

/**
 * Planos de Assinatura Disponíveis
 */
export const SUBSCRIPTION_PLANS: Record<SubscriptionPlan, PlanDetails> = {
  trial: {
    id: 'trial',
    name: 'Teste Gratuito',
    price: 0,
    currency: 'USD',
    durationDays: 7,
    features: [
      'Acesso ao Dashboard',
      'Simulador com dados históricos',
      'Análise de mercado básica',
      'Até 5 simulações por dia',
      'Suporte por email',
    ],
    description: 'Teste gratuito por 7 dias',
  },
  weekly: {
    id: 'weekly',
    name: 'Plano Semanal',
    price: 19.0,
    currency: 'USD',
    durationDays: 7,
    features: [
      'Acesso completo ao Dashboard',
      'Simulador ilimitado',
      'Análise de mercado avançada',
      'Radar de oportunidades',
      'Feed de notícias em tempo real',
      'Alertas via Telegram',
      'Até 50 trades por dia',
      'Suporte prioritário',
    ],
    description: 'Assinatura semanal - Renova automaticamente',
    isPopular: true,
  },
  monthly: {
    id: 'monthly',
    name: 'Plano Mensal',
    price: 36.0,
    currency: 'USD',
    durationDays: 30,
    features: [
      'Tudo do Plano Semanal',
      'Análise de sentimento de notícias',
      'Histórico de sinais (90 dias)',
      'Comparação de estratégias',
      'Exportação de relatórios (PDF/CSV)',
      'Até 200 trades por dia',
      'Suporte prioritário 24/7',
      'Webhook para integrações',
    ],
    description: 'Assinatura mensal - Melhor custo-benefício',
    isPopular: false,
  },
  annual: {
    id: 'annual',
    name: 'Plano Anual',
    price: 239.99,
    currency: 'USD',
    durationDays: 365,
    features: [
      'Tudo do Plano Mensal',
      'Desconto de 45% vs. pagamento mensal',
      'Histórico de sinais (1 ano)',
      'Machine Learning para otimização',
      'Múltiplas estratégias simultâneas',
      'API completa de acesso',
      'Suporte dedicado',
      'Atualizações prioritárias',
      'Comunidade exclusiva',
    ],
    description: 'Assinatura anual - Economize 45%',
    isPopular: false,
  },
};

/**
 * Validar se plano é válido
 */
export function isValidPlan(plan: string): plan is SubscriptionPlan {
  return ['trial', 'weekly', 'monthly', 'annual'].includes(plan);
}

/**
 * Gerar chave de licença
 */
export function generateLicenseKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let key = '';
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < 3) key += '-';
  }
  return key;
}

/**
 * Calcular data de expiração
 */
export function calculateExpirationDate(plan: SubscriptionPlan): number {
  const planDetails = SUBSCRIPTION_PLANS[plan];
  return Date.now() + planDetails.durationDays * 24 * 60 * 60 * 1000;
}

/**
 * Verificar se assinatura está ativa
 */
export function isSubscriptionActive(subscription: Subscription): boolean {
  return subscription.status === 'active' && subscription.endDate > Date.now();
}

/**
 * Obter dias restantes da assinatura
 */
export function getDaysRemaining(endDate: number): number {
  const remaining = endDate - Date.now();
  return Math.ceil(remaining / (24 * 60 * 60 * 1000));
}

/**
 * Formatar preço
 */
export function formatPrice(price: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(price);
}

/**
 * Calcular economia anual vs. mensal
 */
export function calculateAnnualSavings(): number {
  const monthlyTotal = SUBSCRIPTION_PLANS.monthly.price * 12;
  const annualPrice = SUBSCRIPTION_PLANS.annual.price;
  return monthlyTotal - annualPrice;
}

/**
 * Calcular percentual de desconto
 */
export function calculateDiscount(): number {
  const monthlyTotal = SUBSCRIPTION_PLANS.monthly.price * 12;
  const annualPrice = SUBSCRIPTION_PLANS.annual.price;
  return Math.round(((monthlyTotal - annualPrice) / monthlyTotal) * 100);
}
