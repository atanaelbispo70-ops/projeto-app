/**
 * Gerador de Relatórios Financeiros
 * Exporta dados em PDF e CSV
 */

import { Parser } from 'json2csv';
import PDFDocument from 'pdfkit';
import { createWriteStream } from 'fs';
import { join } from 'path';
import { db } from '../_core/db';

export class ReportGenerator {
  /**
   * Gerar relatório mensal em PDF
   */
  static async generateMonthlyReportPDF(year: number, month: number): Promise<string> {
    try {
      const doc = new PDFDocument();
      const filename = `relatorio_mensal_${year}-${String(month).padStart(2, '0')}.pdf`;
      const filepath = join(process.cwd(), 'reports', filename);

      const stream = createWriteStream(filepath);
      doc.pipe(stream);

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('Relatório Financeiro Mensal', {
        align: 'center',
      });
      doc.fontSize(12).font('Helvetica').text(`${month}/${year}`, { align: 'center' });
      doc.moveDown();

      // Data de geração
      doc.fontSize(10).text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, {
        align: 'right',
      });
      doc.moveDown();

      // Obter dados
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      const revenue = await this.getMonthlyRevenue(startDate, endDate);
      const users = await this.getMonthlyUsers(startDate, endDate);
      const transactions = await this.getMonthlyTransactions(startDate, endDate);

      // Seção de Resumo
      doc.fontSize(14).font('Helvetica-Bold').text('Resumo Executivo', { underline: true });
      doc.moveDown(0.5);

      doc.fontSize(11).font('Helvetica');
      doc.text(`Receita Total: $${revenue.total.toFixed(2)}`, { indent: 20 });
      doc.text(`Transações Completadas: ${revenue.completedCount}`, { indent: 20 });
      doc.text(`Transações Falhadas: ${revenue.failedCount}`, { indent: 20 });
      doc.text(`Novos Usuários: ${users.newCount}`, { indent: 20 });
      doc.text(`Usuários Ativos: ${users.activeCount}`, { indent: 20 });
      doc.text(`Cancelamentos: ${users.cancelledCount}`, { indent: 20 });
      doc.moveDown();

      // Seção de Receita por Plano
      doc.fontSize(14).font('Helvetica-Bold').text('Receita por Plano', { underline: true });
      doc.moveDown(0.5);

      const planRevenue = await this.getRevenueByPlan(startDate, endDate);
      planRevenue.forEach((plan: any) => {
        doc.fontSize(11).font('Helvetica');
        doc.text(
          `${this.formatPlanName(plan.plan)}: $${plan.revenue.toFixed(2)} (${plan.count} transações)`,
          { indent: 20 }
        );
      });
      doc.moveDown();

      // Seção de KPIs
      doc.fontSize(14).font('Helvetica-Bold').text('KPIs', { underline: true });
      doc.moveDown(0.5);

      const kpis = await this.calculateKPIs(startDate, endDate);
      doc.fontSize(11).font('Helvetica');
      doc.text(`MRR (Receita Mensal Recorrente): $${kpis.mrr.toFixed(2)}`, { indent: 20 });
      doc.text(`ARPU (Receita Média por Usuário): $${kpis.arpu.toFixed(2)}`, { indent: 20 });
      doc.text(`Churn Rate: ${kpis.churnRate.toFixed(2)}%`, { indent: 20 });
      doc.text(`Taxa de Conversão: ${kpis.conversionRate.toFixed(2)}%`, { indent: 20 });
      doc.moveDown();

      // Tabela de Transações
      doc.fontSize(14).font('Helvetica-Bold').text('Transações Recentes', { underline: true });
      doc.moveDown(0.5);

      const transactionData = transactions.slice(0, 10);
      this.drawTable(doc, transactionData);

      doc.end();

      return filepath;
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Gerar relatório mensal em CSV
   */
  static async generateMonthlyReportCSV(year: number, month: number): Promise<string> {
    try {
      const filename = `relatorio_mensal_${year}-${String(month).padStart(2, '0')}.csv`;
      const filepath = join(process.cwd(), 'reports', filename);

      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      // Obter dados
      const revenue = await this.getMonthlyRevenue(startDate, endDate);
      const users = await this.getMonthlyUsers(startDate, endDate);
      const planRevenue = await this.getRevenueByPlan(startDate, endDate);
      const kpis = await this.calculateKPIs(startDate, endDate);

      // Preparar dados para CSV
      const data = [
        { metric: 'Receita Total', value: revenue.total },
        { metric: 'Transações Completadas', value: revenue.completedCount },
        { metric: 'Transações Falhadas', value: revenue.failedCount },
        { metric: 'Novos Usuários', value: users.newCount },
        { metric: 'Usuários Ativos', value: users.activeCount },
        { metric: 'Cancelamentos', value: users.cancelledCount },
        { metric: 'MRR', value: kpis.mrr },
        { metric: 'ARPU', value: kpis.arpu },
        { metric: 'Churn Rate (%)', value: kpis.churnRate },
        { metric: 'Taxa de Conversão (%)', value: kpis.conversionRate },
      ];

      // Adicionar receita por plano
      planRevenue.forEach((plan: any) => {
        data.push({
          metric: `Receita - ${this.formatPlanName(plan.plan)}`,
          value: plan.revenue,
        });
      });

      const parser = new Parser();
      const csv = parser.parse(data);

      // Salvar arquivo
      const fs = require('fs');
      fs.writeFileSync(filepath, csv);

      return filepath;
    } catch (error) {
      console.error('Erro ao gerar CSV:', error);
      throw error;
    }
  }

  /**
   * Gerar relatório de transações em CSV
   */
  static async generateTransactionsCSV(startDate: Date, endDate: Date): Promise<string> {
    try {
      const filename = `transacoes_${startDate.getTime()}_${endDate.getTime()}.csv`;
      const filepath = join(process.cwd(), 'reports', filename);

      const transactions = await db.query(
        `SELECT 
          p.id,
          u.email,
          p.amount,
          p.currency,
          p.status,
          p.method,
          p.created_at,
          p.completed_at
        FROM payments p
        JOIN users u ON p.user_id = u.id
        WHERE p.created_at BETWEEN $1 AND $2
        ORDER BY p.created_at DESC`,
        [startDate, endDate]
      );

      const parser = new Parser();
      const csv = parser.parse(transactions);

      const fs = require('fs');
      fs.writeFileSync(filepath, csv);

      return filepath;
    } catch (error) {
      console.error('Erro ao gerar CSV de transações:', error);
      throw error;
    }
  }

  /**
   * Obter receita mensal
   */
  private static async getMonthlyRevenue(startDate: Date, endDate: Date) {
    const result = await db.query(
      `SELECT 
        SUM(amount) as total,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count
      FROM payments
      WHERE created_at BETWEEN $1 AND $2`,
      [startDate, endDate]
    );

    return {
      total: result[0]?.total || 0,
      completedCount: result[0]?.completed_count || 0,
      failedCount: result[0]?.failed_count || 0,
    };
  }

  /**
   * Obter usuários mensais
   */
  private static async getMonthlyUsers(startDate: Date, endDate: Date) {
    const newUsers = await db.query(
      `SELECT COUNT(*) as count FROM users WHERE created_at BETWEEN $1 AND $2`,
      [startDate, endDate]
    );

    const activeUsers = await db.query(
      `SELECT COUNT(*) as count FROM subscriptions 
       WHERE status = 'active' AND end_date > NOW()`
    );

    const cancelledUsers = await db.query(
      `SELECT COUNT(*) as count FROM subscriptions 
       WHERE status = 'cancelled' AND updated_at BETWEEN $1 AND $2`,
      [startDate, endDate]
    );

    return {
      newCount: newUsers[0]?.count || 0,
      activeCount: activeUsers[0]?.count || 0,
      cancelledCount: cancelledUsers[0]?.count || 0,
    };
  }

  /**
   * Obter transações mensais
   */
  private static async getMonthlyTransactions(startDate: Date, endDate: Date) {
    return await db.query(
      `SELECT 
        p.id,
        u.email,
        p.amount,
        p.status,
        p.created_at
      FROM payments p
      JOIN users u ON p.user_id = u.id
      WHERE p.created_at BETWEEN $1 AND $2
      ORDER BY p.created_at DESC
      LIMIT 50`,
      [startDate, endDate]
    );
  }

  /**
   * Obter receita por plano
   */
  private static async getRevenueByPlan(startDate: Date, endDate: Date) {
    return await db.query(
      `SELECT 
        s.plan,
        COUNT(p.id) as count,
        SUM(p.amount) as revenue
      FROM payments p
      JOIN subscriptions s ON p.subscription_id = s.id
      WHERE p.created_at BETWEEN $1 AND $2 AND p.status = 'completed'
      GROUP BY s.plan`,
      [startDate, endDate]
    );
  }

  /**
   * Calcular KPIs
   */
  private static async calculateKPIs(startDate: Date, endDate: Date) {
    const revenue = await this.getMonthlyRevenue(startDate, endDate);
    const users = await this.getMonthlyUsers(startDate, endDate);

    const mrr = revenue.total;
    const arpu = users.activeCount > 0 ? revenue.total / users.activeCount : 0;
    const churnRate =
      users.activeCount + users.cancelledCount > 0
        ? (users.cancelledCount / (users.activeCount + users.cancelledCount)) * 100
        : 0;
    const conversionRate = users.newCount > 0 ? (users.activeCount / users.newCount) * 100 : 0;

    return { mrr, arpu, churnRate, conversionRate };
  }

  /**
   * Desenhar tabela no PDF
   */
  private static drawTable(doc: any, data: any[]) {
    const columns = ['Email', 'Valor', 'Status', 'Data'];
    const columnWidths = [150, 80, 80, 100];
    const rowHeight = 20;

    // Header
    doc.fontSize(10).font('Helvetica-Bold');
    let x = 50;
    columns.forEach((col, i) => {
      doc.text(col, x, doc.y, { width: columnWidths[i], align: 'left' });
      x += columnWidths[i];
    });

    doc.moveDown();

    // Rows
    doc.font('Helvetica').fontSize(9);
    data.forEach((row) => {
      x = 50;
      doc.text(row.email, x, doc.y, { width: columnWidths[0], align: 'left' });
      x += columnWidths[0];
      doc.text(`$${row.amount.toFixed(2)}`, x, doc.y - 15, {
        width: columnWidths[1],
        align: 'left',
      });
      x += columnWidths[1];
      doc.text(row.status, x, doc.y - 15, { width: columnWidths[2], align: 'left' });
      x += columnWidths[2];
      doc.text(new Date(row.created_at).toLocaleDateString('pt-BR'), x, doc.y - 15, {
        width: columnWidths[3],
        align: 'left',
      });
      doc.moveDown();
    });
  }

  /**
   * Formatar nome do plano
   */
  private static formatPlanName(plan: string): string {
    const names: Record<string, string> = {
      trial: 'Teste Gratuito',
      weekly: 'Semanal',
      monthly: 'Mensal',
      annual: 'Anual',
    };
    return names[plan] || plan;
  }
}

export default ReportGenerator;
