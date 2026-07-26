/**
 * Stripe Configuration
 * Configuração completa para integração com Stripe
 */

import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_PUBLIC_KEY = process.env.STRIPE_PUBLIC_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';

if (!STRIPE_SECRET_KEY) {
  console.warn('⚠️ STRIPE_SECRET_KEY não configurada');
}

// Inicializar cliente Stripe
export const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

/**
 * Preços dos planos
 */
export const SUBSCRIPTION_PLANS = {
  trial: {
    name: 'Teste Gratuito',
    price: 0,
    currency: 'usd',
    duration: 7, // dias
    stripePriceId: null,
  },
  weekly: {
    name: 'Semanal',
    price: 1900, // $19.00 em centavos
    currency: 'usd',
    duration: 7,
    stripePriceId: process.env.STRIPE_PRICE_WEEKLY_ID || '',
  },
  monthly: {
    name: 'Mensal',
    price: 3600, // $36.00 em centavos
    currency: 'usd',
    duration: 30,
    stripePriceId: process.env.STRIPE_PRICE_MONTHLY_ID || '',
  },
  annual: {
    name: 'Anual',
    price: 23999, // $239.99 em centavos
    currency: 'usd',
    duration: 365,
    stripePriceId: process.env.STRIPE_PRICE_ANNUAL_ID || '',
  },
};

/**
 * Criar cliente Stripe
 */
export async function createStripeCustomer(email: string, name?: string) {
  try {
    const customer = await stripe.customers.create({
      email,
      name,
      metadata: {
        createdAt: new Date().toISOString(),
      },
    });

    return customer;
  } catch (error) {
    console.error('Erro ao criar cliente Stripe:', error);
    throw error;
  }
}

/**
 * Criar intent de pagamento
 */
export async function createPaymentIntent(
  amount: number,
  currency: string,
  customerId: string,
  plan: keyof typeof SUBSCRIPTION_PLANS,
  userId: string
) {
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      customer: customerId,
      metadata: {
        plan,
        userId,
        createdAt: new Date().toISOString(),
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return paymentIntent;
  } catch (error) {
    console.error('Erro ao criar payment intent:', error);
    throw error;
  }
}

/**
 * Criar assinatura recorrente
 */
export async function createSubscription(
  customerId: string,
  priceId: string,
  userId: string,
  plan: keyof typeof SUBSCRIPTION_PLANS
) {
  try {
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      metadata: {
        userId,
        plan,
      },
      automatic_tax: {
        enabled: true,
      },
    });

    return subscription;
  } catch (error) {
    console.error('Erro ao criar assinatura:', error);
    throw error;
  }
}

/**
 * Cancelar assinatura
 */
export async function cancelSubscription(subscriptionId: string, immediate = false) {
  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: !immediate,
    });

    return subscription;
  } catch (error) {
    console.error('Erro ao cancelar assinatura:', error);
    throw error;
  }
}

/**
 * Reembolsar pagamento
 */
export async function refundPayment(paymentIntentId: string, amount?: number) {
  try {
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount,
    });

    return refund;
  } catch (error) {
    console.error('Erro ao reembolsar:', error);
    throw error;
  }
}

/**
 * Obter cliente Stripe
 */
export async function getStripeCustomer(customerId: string) {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return customer;
  } catch (error) {
    console.error('Erro ao obter cliente:', error);
    throw error;
  }
}

/**
 * Listar assinaturas do cliente
 */
export async function listCustomerSubscriptions(customerId: string) {
  try {
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
    });

    return subscriptions.data;
  } catch (error) {
    console.error('Erro ao listar assinaturas:', error);
    throw error;
  }
}

/**
 * Obter evento Stripe
 */
export function constructStripeEvent(body: Buffer, signature: string) {
  try {
    const event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET);
    return event;
  } catch (error) {
    console.error('Erro ao construir evento:', error);
    throw error;
  }
}

/**
 * Validar configuração Stripe
 */
export function validateStripeConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!STRIPE_SECRET_KEY) {
    errors.push('STRIPE_SECRET_KEY não configurada');
  }

  if (!STRIPE_PUBLIC_KEY) {
    errors.push('STRIPE_PUBLIC_KEY não configurada');
  }

  if (!STRIPE_WEBHOOK_SECRET) {
    errors.push('STRIPE_WEBHOOK_SECRET não configurada');
  }

  // Validar preços
  Object.entries(SUBSCRIPTION_PLANS).forEach(([key, plan]) => {
    if (key !== 'trial' && !plan.stripePriceId) {
      errors.push(`stripePriceId não configurado para plano ${key}`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}

export default {
  stripe,
  SUBSCRIPTION_PLANS,
  createStripeCustomer,
  createPaymentIntent,
  createSubscription,
  cancelSubscription,
  refundPayment,
  getStripeCustomer,
  listCustomerSubscriptions,
  constructStripeEvent,
  validateStripeConfig,
};
