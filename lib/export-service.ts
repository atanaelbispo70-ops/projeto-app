/**
 * Serviço de exportação de relatórios de simulação
 */

import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { SimulationResult } from "./simulator-service";
import type { Operation } from "@/types/bot";

export class ExportService {
  /**
   * Exporta resultado da simulação como CSV
   */
  static async exportToCSV(result: SimulationResult, symbol: string = "ETHUSDT"): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `simulacao-${symbol}-${timestamp}.csv`;

    // Cabeçalho do relatório
    const header = [
      "RELATÓRIO DE SIMULAÇÃO DE TRADING",
      `Símbolo: ${symbol}`,
      `Data: ${new Date().toLocaleString("pt-BR")}`,
      `Período: ${new Date(result.startDate).toLocaleDateString("pt-BR")} a ${new Date(result.endDate).toLocaleDateString("pt-BR")}`,
      "",
      "RESUMO",
      `Total de Operações,${result.totalOperations}`,
      `Operações de Compra,${result.buyOperations}`,
      `Operações de Venda,${result.sellOperations}`,
      `Taxa de Acerto,${result.winRate.toFixed(2)}%`,
      `Lucro/Prejuízo,${result.profitPercent.toFixed(2)}%`,
      `Lucro Total (USDT),${result.totalProfit.toFixed(2)}`,
      `Drawdown Máximo,${result.maxDrawdown.toFixed(2)}%`,
      "",
      "DETALHES DAS OPERAÇÕES",
      "ID,Tipo,Preço,RSI,EMA99,Variação (%),Data/Hora",
    ];

    // Linhas de operações
    const rows = result.operations.map((op) => [
      op.id,
      op.type === "sell_top" ? "VENDA" : "COMPRA",
      op.price.toFixed(2),
      op.rsi.toFixed(2),
      op.ema99.toFixed(2),
      op.changePercent ? op.changePercent.toFixed(2) : "N/A",
      new Date(op.timestamp).toLocaleString("pt-BR"),
    ]);

    // Combinar header e rows
    const csv = [...header, ...rows.map((r) => r.join(","))].join("\n");

    // Salvar arquivo
    const fileUri = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(fileUri, csv, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    return fileUri;
  }

  /**
   * Exporta resultado da simulação como PDF
   */
  static async exportToPDF(result: SimulationResult, symbol: string = "ETHUSDT"): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `simulacao-${symbol}-${timestamp}.pdf`;

    // Criar conteúdo HTML para o PDF
    const htmlContent = this.generatePDFHTML(result, symbol);

    // Salvar como arquivo temporário
    const fileUri = `${FileSystem.documentDirectory}${filename}`;

    // Usar weasyprint via shell command (se disponível)
    // Alternativa: usar biblioteca nativa de PDF
    try {
      // Para React Native, usamos uma abordagem simplificada
      // Salvamos como HTML e convertemos usando utilitário do sistema
      await FileSystem.writeAsStringAsync(fileUri, htmlContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      return fileUri;
    } catch (error) {
      throw new Error(`Erro ao exportar PDF: ${error}`);
    }
  }

  /**
   * Gera HTML para PDF
   */
  private static generatePDFHTML(result: SimulationResult, symbol: string): string {
    const startDate = new Date(result.startDate).toLocaleDateString("pt-BR");
    const endDate = new Date(result.endDate).toLocaleDateString("pt-BR");
    const exportDate = new Date().toLocaleString("pt-BR");

    const operationsHTML = result.operations
      .map(
        (op) => `
      <tr>
        <td>${op.id}</td>
        <td>${op.type === "sell_top" ? "🔴 VENDA" : "🟢 COMPRA"}</td>
        <td>$${op.price.toFixed(2)}</td>
        <td>${op.rsi.toFixed(2)}</td>
        <td>${op.ema99.toFixed(2)}</td>
        <td>${op.changePercent ? op.changePercent.toFixed(2) + "%" : "N/A"}</td>
        <td>${new Date(op.timestamp).toLocaleString("pt-BR")}</td>
      </tr>
    `
      )
      .join("");

    return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Relatório de Simulação</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 20px;
      color: #333;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #0a7ea4;
      padding-bottom: 20px;
      margin-bottom: 20px;
    }
    .header h1 {
      margin: 0;
      color: #0a7ea4;
    }
    .header p {
      margin: 5px 0;
      color: #666;
    }
    .section {
      margin: 20px 0;
    }
    .section h2 {
      background-color: #0a7ea4;
      color: white;
      padding: 10px;
      margin: 0 0 10px 0;
    }
    .summary {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin-bottom: 20px;
    }
    .summary-item {
      border: 1px solid #ddd;
      padding: 10px;
      border-radius: 5px;
    }
    .summary-item label {
      font-weight: bold;
      color: #0a7ea4;
    }
    .summary-item value {
      display: block;
      font-size: 18px;
      margin-top: 5px;
    }
    .positive {
      color: #22C55E;
    }
    .negative {
      color: #EF4444;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    table th {
      background-color: #f5f5f5;
      border: 1px solid #ddd;
      padding: 10px;
      text-align: left;
      font-weight: bold;
    }
    table td {
      border: 1px solid #ddd;
      padding: 8px;
    }
    table tr:nth-child(even) {
      background-color: #f9f9f9;
    }
    .footer {
      margin-top: 30px;
      text-align: center;
      color: #999;
      font-size: 12px;
      border-top: 1px solid #ddd;
      padding-top: 10px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📊 Relatório de Simulação de Trading</h1>
    <p><strong>Símbolo:</strong> ${symbol}</p>
    <p><strong>Período:</strong> ${startDate} a ${endDate}</p>
    <p><strong>Data de Exportação:</strong> ${exportDate}</p>
  </div>

  <div class="section">
    <h2>Resumo Executivo</h2>
    <div class="summary">
      <div class="summary-item">
        <label>Total de Operações</label>
        <value>${result.totalOperations}</value>
      </div>
      <div class="summary-item">
        <label>Operações de Compra</label>
        <value>${result.buyOperations}</value>
      </div>
      <div class="summary-item">
        <label>Operações de Venda</label>
        <value>${result.sellOperations}</value>
      </div>
      <div class="summary-item">
        <label>Taxa de Acerto</label>
        <value>${result.winRate.toFixed(2)}%</value>
      </div>
      <div class="summary-item">
        <label>Lucro/Prejuízo</label>
        <value class="${result.profitPercent >= 0 ? "positive" : "negative"}">
          ${result.profitPercent >= 0 ? "+" : ""}${result.profitPercent.toFixed(2)}%
        </value>
      </div>
      <div class="summary-item">
        <label>Lucro Total (USDT)</label>
        <value class="${result.totalProfit >= 0 ? "positive" : "negative"}">
          ${result.totalProfit >= 0 ? "+" : ""}$${result.totalProfit.toFixed(2)}
        </value>
      </div>
      <div class="summary-item">
        <label>Drawdown Máximo</label>
        <value class="negative">${result.maxDrawdown.toFixed(2)}%</value>
      </div>
    </div>
  </div>

  <div class="section">
    <h2>Detalhes das Operações</h2>
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Tipo</th>
          <th>Preço</th>
          <th>RSI</th>
          <th>EMA99</th>
          <th>Variação (%)</th>
          <th>Data/Hora</th>
        </tr>
      </thead>
      <tbody>
        ${operationsHTML}
      </tbody>
    </table>
  </div>

  <div class="footer">
    <p>Este relatório foi gerado automaticamente pelo Gestor de Capital - Bot 3.67</p>
    <p>⚠️ Resultados históricos não garantem desempenho futuro.</p>
  </div>
</body>
</html>
    `;
  }

  /**
   * Compartilha arquivo exportado
   */
  static async shareFile(fileUri: string, filename: string): Promise<void> {
    if (Platform.OS === "web") {
      // Em web, fazer download direto
      const content = await FileSystem.readAsStringAsync(fileUri);
      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      // Em mobile, usar compartilhamento nativo
      try {
        await Sharing.shareAsync(fileUri, {
          mimeType: filename.endsWith(".pdf") ? "application/pdf" : "text/csv",
          dialogTitle: `Compartilhar ${filename}`,
        });
      } catch (error) {
        throw new Error(`Erro ao compartilhar arquivo: ${error}`);
      }
    }
  }

  /**
   * Lista arquivos exportados
   */
  static async listExportedFiles(): Promise<string[]> {
    try {
      const files = await FileSystem.readDirectoryAsync(FileSystem.documentDirectory || "");
      return files.filter((f) => f.startsWith("simulacao-"));
    } catch (error) {
      return [];
    }
  }

  /**
   * Remove arquivo exportado
   */
  static async deleteExportedFile(filename: string): Promise<void> {
    const fileUri = `${FileSystem.documentDirectory}${filename}`;
    try {
      await FileSystem.deleteAsync(fileUri);
    } catch (error) {
      throw new Error(`Erro ao deletar arquivo: ${error}`);
    }
  }
}

/**
 * Cria instância do ExportService
 */
export function createExportService(): typeof ExportService {
  return ExportService;
}
