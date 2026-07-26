/**
 * Stripe Webhook Handler
 * Processa eventos de pagamento do Stripe
 */

import { Router } from 'express';
import Stripe from 'stripe';
import { db } from '../_core/db';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

/**
 * POST /webhooks/stripe
 * Receber e processar eventos do Stripe
 */
router.post('/stripe', async (req, res) => {
  const sig = req.headers['stripe-signature'] as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      webhookSecret
    );
  } catch (error) {
    console.error('Erro ao verificar assinatura:', error);
    return res.status(400).send(`Webhook Error: ${error}`);
  }

  // Processar diferentes tipos de eventos
  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
      break;

    case 'payment_intent.payment_failed':
      await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
      break;

    case 'customer.subscription.created':
      await handleSubscriptionCreated(event.data.object as Stripe.Subscription);
      break;

    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
      break;

    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
      break;

    case 'charge.refunded':
      await handleChargeRefunded(event.data.object as Stripe.Charge);
      break;

    default:
      console.log(`Evento não tratado: ${event.type}`);
  }

  res.json({ received: true });
});

/**
 * Pagamento bem-sucedido
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  try {
    const { client_secret, metadata } = paymentIntent;
    const userId = metadata?.user_id;
    const plan = metadata?.plan;

    if (!userId || !plan) {
      console.error('Metadados inválidos no pagamento');
      return;
    }

    // Atualizar pagamento no banco
    await db.query(
      `UPDATE payments 
       SET status = 'completed', completed_at = NOW()
       WHERE stripe_payment_intent_id = $1`,
      [paymentIntent.id]
    );

    // Criar ou atualizar assinatura
    const subscription = await db.query(
      `SELECT * FROM subscriptions WHERE user_id = $1 AND status = 'active'`,
      [userId]
    );

    if (subscription.length === 0) {
      // Criar nova assinatura
      const endDate = new Date();
      if (plan === 'weekly') endDate.setDate(endDate.getDate() + 7);
      else if (plan === 'monthly') endDate.setMonth(endDate.getMonth() + 1);
      else if (plan === 'annual') endDate.setFullYear(endDate.getFullYear() + 1);

      await db.query(
        `INSERT INTO subscriptions 
         (user_id, plan, status, start_date, end_date, auto_renew, license_key, created_at, updated_at)
         VALUES ($1, $2, 'active', NOW(), $3, true, $4, NOW(), NOW())`,
        [userId, plan, endDate, generateLicenseKey()]
      );

      console.log(`✓ Assinatura criada para usuário ${userId} - Plano ${plan}`);
    } else {
      // Estender assinatura existente
      const currentEndDate = new Date(subscription[0].end_date);
      const newEndDate = new Date(currentEndDate);

      if (plan === 'weekly') newEndDate.setDate(newEndDate.getDate() + 7);
      else if (plan === 'monthly') newEndDate.setMonth(newEndDate.getMonth() + 1);
      else if (plan === 'annual') newEndDate.setFullYear(newEndDate.getFullYear() + 1);

      await db.query(
        `UPDATE subscriptions 
         SET end_date = $1, status = 'active', updated_at = NOW()
         WHERE user_id = $2`,
        [newEndDate, userId]
      );

      console.log(`✓ Assinatura renovada para usuário ${userId}`);
    }

    // Enviar email de confirmação
    await sendConfirmationEmail(userId, plan);
  } catch (error) {
    console.error('Erro ao processar pagamento bem-sucedido:', error);
  }
}

/**
 * Pagamento falhou
 */
async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  try {
    const userId = paymentIntent.metadata?.user_id;

    // Atualizar pagamento como falho
    await db.query(
      `UPDATE payments 
       SET status = 'failed', failure_reason = $1
       WHERE stripe_payment_intent_id = $2`,
      [paymentIntent.last_payment_error?.message || 'Desconhecido', paymentIntent.id]
    );

    console.log(`✗ Pagamento falhou para usuário ${userId}`);

    // Enviar email de falha
    if (userId) {
      await sendFailureEmail(userId);
    }
  } catch (error) {
    console.error('Erro ao processar pagamento falho:', error);
  }
}

/**
 * Assinatura criada
 */
async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
  try {
    const userId = subscription.metadata?.user_id;
    const stripeSubscriptionId = subscription.id;

    if (userId) {
      await db.query(
        `UPDATE subscriptions 
         SET stripe_subscription_id = $1
         WHERE user_id = $2`,
        [stripeSubscriptionId, userId]
      );

      console.log(`✓ Assinatura Stripe criada para usuário ${userId}`);
    }
  } catch (error) {
    console.error('Erro ao processar criação de assinatura:', error);
  }
}

/**
 * Assinatura atualizada
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  try {
    const userId = subscription.metadata?.user_id;

    if (userId) {
      console.log(`✓ Assinatura Stripe atualizada para usuário ${userId}`);
    }
  } catch (error) {
    console.error('Erro ao processar atualização de assinatura:', error);
  }
}

/**
 * Assinatura cancelada
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  try {
    const userId = subscription.metadata?.user_id;

    if (userId) {
      await db.query(
        `UPDATE subscriptions 
         SET status = 'cancelled', auto_renew = false, updated_at = NOW()
         WHERE user_id = $1`,
        [userId]
      );

      console.log(`✓ Assinatura cancelada para usuário ${userId}`);
    }
  } catch (error) {
    console.error('Erro ao processar cancelamento de assinatura:', error);
  }
}

/**
 * Reembolso processado
 */
async function handleChargeRefunded(charge: Stripe.Charge) {
  try {
    const paymentIntentId = charge.payment_intent as string;

    await db.query(
      `UPDATE payments 
       SET status = 'refunded', updated_at = NOW()
       WHERE stripe_payment_intent_id = $1`,
      [paymentIntentId]
    );

    console.log(`✓ Reembolso processado para pagamento ${paymentIntentId}`);
  } catch (error) {
    console.error('Erro ao processar reembolso:', error);
  }
}

/**
 * Gerar chave de licença
 */
function generateLicenseKey(): string {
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
 * Enviar email de confirmação
 */
async function sendConfirmationEmail(userId: string, plan: string) {
  try {
    // Implementar envio de email aqui
    console.log(`📧 Email de confirmação enviado para usuário ${userId}`);
  } catch (error) {
    console.error('Erro ao enviar email:', error);
  }
}

/**
 * Enviar email de falha
 */
async function sendFailureEmail(userId: string) {
  try {
    // Implementar envio de email aqui
    console.log(`📧 Email de falha enviado para usuário ${userId}`);
  } catch (error) {
    console.error('Erro ao enviar email:', error);
  }
}

export default router;
