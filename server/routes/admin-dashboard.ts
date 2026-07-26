/**
 * Dashboard Administrativo - Rotas
 * Endpoints para visualizar métricas financeiras e gerenciar usuários
 */

import { Router } from 'express';
import { db } from '../_core/db';
import { requireAdmin } from '../middleware/auth';

const router = Router();

/**
 * GET /api/admin/dashboard
 * Obter visão geral do dashboard
 */
router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    // Receita total
    const totalRevenue = await db.query(
      `SELECT SUM(amount) as total FROM payments WHERE status = 'completed'`
    );

    // Receita mensal
    const monthlyRevenue = await db.query(
      `SELECT SUM(amount) as total FROM payments 
       WHERE status = 'completed' 
       AND DATE_TRUNC('month', created_at) = DATE_TRUNC('month', NOW())`
    );

    // Usuários ativos
    const activeUsers = await db.query(
      `SELECT COUNT(*) as count FROM subscriptions 
       WHERE status = 'active' AND end_date > NOW()`
    );

    // Usuários totais
    const totalUsers = await db.query(
      `SELECT COUNT(*) as count FROM users`
    );

    // Taxa de conversão
    const trialUsers = await db.query(
      `SELECT COUNT(*) as count FROM subscriptions WHERE plan = 'trial'`
    );

    const paidUsers = await db.query(
      `SELECT COUNT(*) as count FROM subscriptions 
       WHERE plan IN ('weekly', 'monthly', 'annual')`
    );

    const conversionRate = totalUsers[0].count > 0 
      ? (paidUsers[0].count / totalUsers[0].count) * 100 
      : 0;

    // Churn rate (últimos 30 dias)
    const cancelledUsers = await db.query(
      `SELECT COUNT(*) as count FROM subscriptions 
       WHERE status = 'cancelled' 
       AND updated_at > NOW() - INTERVAL '30 days'`
    );

    const churnRate = activeUsers[0].count > 0
      ? (cancelledUsers[0].count / (activeUsers[0].count + cancelledUsers[0].count)) * 100
      : 0;

    // Distribuição por plano
    const planDistribution = await db.query(
      `SELECT plan, COUNT(*) as count FROM subscriptions 
       WHERE status = 'active' GROUP BY plan`
    );

    // Receita por plano
    const revenueByPlan = await db.query(
      `SELECT 
        s.plan,
        COUNT(s.id) as user_count,
        SUM(p.amount) as total_revenue
       FROM subscriptions s
       LEFT JOIN payments p ON s.id = p.subscription_id AND p.status = 'completed'
       WHERE s.status = 'active'
       GROUP BY s.plan`
    );

    res.json({
      success: true,
      data: {
        totalRevenue: totalRevenue[0]?.total || 0,
        monthlyRevenue: monthlyRevenue[0]?.total || 0,
        activeUsers: activeUsers[0]?.count || 0,
        totalUsers: totalUsers[0]?.count || 0,
        conversionRate: conversionRate.toFixed(2),
        churnRate: churnRate.toFixed(2),
        planDistribution,
        revenueByPlan,
      },
    });
  } catch (error) {
    console.error('Erro ao obter dashboard:', error);
    res.status(500).json({ success: false, error: 'Erro ao obter dados' });
  }
});

/**
 * GET /api/admin/users
 * Listar todos os usuários com suas assinaturas
 */
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, plan, status } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT 
        u.id,
        u.email,
        u.name,
        s.plan,
        s.status,
        s.start_date,
        s.end_date,
        s.license_key,
        COUNT(p.id) as payment_count,
        SUM(p.amount) as total_spent
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      LEFT JOIN payments p ON s.id = p.subscription_id AND p.status = 'completed'
      WHERE 1=1
    `;

    const params: any[] = [];

    if (plan) {
      query += ` AND s.plan = $${params.length + 1}`;
      params.push(plan);
    }

    if (status) {
      query += ` AND s.status = $${params.length + 1}`;
      params.push(status);
    }

    query += ` GROUP BY u.id, s.id
               ORDER BY u.created_at DESC
               LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const users = await db.query(query, params);
    const totalCount = await db.query(
      `SELECT COUNT(DISTINCT u.id) as count FROM users u`
    );

    res.json({
      success: true,
      data: users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: totalCount[0]?.count || 0,
        pages: Math.ceil((totalCount[0]?.count || 0) / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Erro ao listar usuários:', error);
    res.status(500).json({ success: false, error: 'Erro ao listar usuários' });
  }
});

/**
 * GET /api/admin/transactions
 * Listar todas as transações
 */
router.get('/transactions', requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, status } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT 
        p.id,
        p.user_id,
        u.email,
        p.amount,
        p.currency,
        p.status,
        p.method,
        p.stripe_payment_intent_id,
        p.created_at,
        p.completed_at
      FROM payments p
      JOIN users u ON p.user_id = u.id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (status) {
      query += ` AND p.status = $${params.length + 1}`;
      params.push(status);
    }

    query += ` ORDER BY p.created_at DESC
               LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const transactions = await db.query(query, params);
    const totalCount = await db.query(
      `SELECT COUNT(*) as count FROM payments`
    );

    res.json({
      success: true,
      data: transactions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: totalCount[0]?.count || 0,
        pages: Math.ceil((totalCount[0]?.count || 0) / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Erro ao listar transações:', error);
    res.status(500).json({ success: false, error: 'Erro ao listar transações' });
  }
});

/**
 * GET /api/admin/revenue-chart
 * Dados para gráfico de receita (últimos 12 meses)
 */
router.get('/revenue-chart', requireAdmin, async (req, res) => {
  try {
    const data = await db.query(`
      SELECT 
        DATE_TRUNC('month', created_at) as month,
        SUM(amount) as revenue,
        COUNT(*) as transaction_count
      FROM payments
      WHERE status = 'completed'
      AND created_at > NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month ASC
    `);

    res.json({ success: true, data });
  } catch (error) {
    console.error('Erro ao obter gráfico de receita:', error);
    res.status(500).json({ success: false, error: 'Erro ao obter dados' });
  }
});

/**
 * POST /api/admin/user/:userId/extend-subscription
 * Estender assinatura manualmente
 */
router.post('/user/:userId/extend-subscription', requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { days } = req.body;

    if (!days || days < 1) {
      return res.status(400).json({ success: false, error: 'Dias inválidos' });
    }

    const newEndDate = new Date();
    newEndDate.setDate(newEndDate.getDate() + days);

    await db.query(
      `UPDATE subscriptions 
       SET end_date = $1, updated_at = NOW()
       WHERE user_id = $2`,
      [newEndDate, userId]
    );

    res.json({ success: true, message: 'Assinatura estendida' });
  } catch (error) {
    console.error('Erro ao estender assinatura:', error);
    res.status(500).json({ success: false, error: 'Erro ao estender' });
  }
});

/**
 * POST /api/admin/user/:userId/cancel-subscription
 * Cancelar assinatura
 */
router.post('/user/:userId/cancel-subscription', requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    await db.query(
      `UPDATE subscriptions 
       SET status = 'cancelled', auto_renew = false, updated_at = NOW()
       WHERE user_id = $1`,
      [userId]
    );

    res.json({ success: true, message: 'Assinatura cancelada' });
  } catch (error) {
    console.error('Erro ao cancelar assinatura:', error);
    res.status(500).json({ success: false, error: 'Erro ao cancelar' });
  }
});

export default router;
