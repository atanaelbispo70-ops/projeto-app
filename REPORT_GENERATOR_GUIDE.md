# 📊 Guia de Gerador de Relatórios Financeiros

## Visão Geral

O gerador de relatórios permite exportar dados financeiros em **PDF** e **CSV** para análise e auditoria.

---

## 1. Funcionalidades

### Relatórios Disponíveis

| Relatório | Formato | Conteúdo |
|-----------|---------|----------|
| Mensal | PDF + CSV | Receita, usuários, KPIs |
| Transações | CSV | Lista de todas as transações |
| Customizado | CSV | Período customizado |

---

## 2. Usar Gerador de Relatórios

### Gerar Relatório Mensal (PDF)

```typescript
import ReportGenerator from '@/server/utils/report-generator';

// Gerar PDF do mês atual
const filepath = await ReportGenerator.generateMonthlyReportPDF(2024, 7);
// Retorna: /reports/relatorio_mensal_2024-07.pdf
```

### Gerar Relatório Mensal (CSV)

```typescript
// Gerar CSV do mês atual
const filepath = await ReportGenerator.generateMonthlyReportCSV(2024, 7);
// Retorna: /reports/relatorio_mensal_2024-07.csv
```

### Gerar Relatório de Transações (CSV)

```typescript
const startDate = new Date('2024-07-01');
const endDate = new Date('2024-07-31');

const filepath = await ReportGenerator.generateTransactionsCSV(startDate, endDate);
// Retorna: /reports/transacoes_1719792000000_1722470400000.csv
```

---

## 3. Conteúdo dos Relatórios

### Relatório Mensal PDF

**Seção 1: Resumo Executivo**
- Receita Total
- Transações Completadas
- Transações Falhadas
- Novos Usuários
- Usuários Ativos
- Cancelamentos

**Seção 2: Receita por Plano**
- Teste Gratuito
- Semanal ($19)
- Mensal ($36)
- Anual ($239.99)

**Seção 3: KPIs**
- MRR (Receita Mensal Recorrente)
- ARPU (Receita Média por Usuário)
- Churn Rate (% de cancelamentos)
- Taxa de Conversão

**Seção 4: Transações Recentes**
- Tabela com últimas 10 transações
- Email, valor, status, data

### Relatório CSV

Formato tabular com:
- Métrica
- Valor
- Data (se aplicável)

Exemplo:
```
metric,value
Receita Total,1234.56
Transações Completadas,45
Novos Usuários,12
MRR,1234.56
```

---

## 4. Integrar com API

### Endpoint para Gerar Relatório

```typescript
// GET /api/admin/reports/monthly/:year/:month
router.get('/reports/monthly/:year/:month', requireAdmin, async (req, res) => {
  const { year, month } = req.params;
  const format = req.query.format || 'pdf'; // 'pdf' ou 'csv'

  try {
    let filepath;
    if (format === 'pdf') {
      filepath = await ReportGenerator.generateMonthlyReportPDF(
        Number(year),
        Number(month)
      );
    } else {
      filepath = await ReportGenerator.generateMonthlyReportCSV(
        Number(year),
        Number(month)
      );
    }

    res.download(filepath);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar relatório' });
  }
});
```

### Usar no Frontend

```typescript
// Baixar relatório mensal em PDF
async function downloadMonthlyReport(year: number, month: number) {
  const response = await fetch(
    `/api/admin/reports/monthly/${year}/${month}?format=pdf`
  );
  const blob = await response.blob();
  
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `relatorio_${year}-${month}.pdf`;
  a.click();
}
```

---

## 5. Agendar Relatórios Automáticos

### Gerar Relatório Mensalmente

```typescript
import cron from 'node-cron';
import ReportGenerator from '@/server/utils/report-generator';

// Executar todo dia 1º do mês às 08:00
cron.schedule('0 8 1 * *', async () => {
  const now = new Date();
  const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
  const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

  try {
    const pdfPath = await ReportGenerator.generateMonthlyReportPDF(year, lastMonth + 1);
    const csvPath = await ReportGenerator.generateMonthlyReportCSV(year, lastMonth + 1);

    console.log(`✓ Relatórios gerados: ${pdfPath}, ${csvPath}`);

    // Enviar por email
    await sendEmailWithAttachments('admin@tradingbot.com', {
      subject: `Relatório Financeiro - ${lastMonth + 1}/${year}`,
      attachments: [pdfPath, csvPath],
    });
  } catch (error) {
    console.error('Erro ao gerar relatório automático:', error);
  }
});
```

---

## 6. Estrutura de Arquivos

```
projeto/
├── server/
│   ├── utils/
│   │   └── report-generator.ts  ← Gerador
│   ├── routes/
│   │   └── admin-dashboard.ts   ← Endpoints
│   └── webhooks/
│       └── stripe-webhook.ts    ← Pagamentos
├── reports/                      ← Pasta de saída
│   ├── relatorio_mensal_2024-07.pdf
│   ├── relatorio_mensal_2024-07.csv
│   └── transacoes_*.csv
└── REPORT_GENERATOR_GUIDE.md     ← Este arquivo
```

---

## 7. Instalar Dependências

```bash
# Instalar bibliotecas necessárias
npm install stripe pdfkit json2csv

# TypeScript types
npm install --save-dev @types/pdfkit @types/json2csv
```

---

## 8. Exemplos de Uso

### Exemplo 1: Gerar Relatório Mensal

```typescript
// Gerar relatório de julho/2024
const pdfPath = await ReportGenerator.generateMonthlyReportPDF(2024, 7);
console.log(`Relatório salvo em: ${pdfPath}`);

// Resultado:
// Relatório salvo em: /reports/relatorio_mensal_2024-07.pdf
```

### Exemplo 2: Gerar Múltiplos Relatórios

```typescript
// Gerar relatórios dos últimos 3 meses
for (let i = 0; i < 3; i++) {
  const date = new Date();
  date.setMonth(date.getMonth() - i);
  
  const pdfPath = await ReportGenerator.generateMonthlyReportPDF(
    date.getFullYear(),
    date.getMonth() + 1
  );
  
  console.log(`✓ ${pdfPath}`);
}
```

### Exemplo 3: Enviar por Email

```typescript
import nodemailer from 'nodemailer';

async function sendReportByEmail(email: string, year: number, month: number) {
  const pdfPath = await ReportGenerator.generateMonthlyReportPDF(year, month);
  
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: 'noreply@tradingbot.com',
    to: email,
    subject: `Relatório Financeiro - ${month}/${year}`,
    text: 'Segue em anexo seu relatório financeiro.',
    attachments: [
      {
        filename: `relatorio_${year}-${month}.pdf`,
        path: pdfPath,
      },
    ],
  });
}
```

---

## 9. Troubleshooting

### Erro: "Cannot find module 'pdfkit'"
```bash
npm install pdfkit
```

### Erro: "Cannot find module 'json2csv'"
```bash
npm install json2csv
```

### Relatório vazio
- Verifique se há dados no banco de dados
- Verifique o período (startDate < endDate)
- Verifique permissões do usuário

### Arquivo não é criado
- Verifique se pasta `/reports` existe
- Verifique permissões de escrita
- Verifique espaço em disco

---

## 10. Performance

### Otimizações

```typescript
// Usar índices no banco de dados
CREATE INDEX idx_payments_created_at ON payments(created_at);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
```

### Cache de Relatórios

```typescript
// Armazenar relatórios em cache por 24 horas
const cache = new Map();

async function getCachedReport(year: number, month: number) {
  const key = `${year}-${month}`;
  
  if (cache.has(key)) {
    return cache.get(key);
  }
  
  const report = await ReportGenerator.generateMonthlyReportPDF(year, month);
  cache.set(key, report);
  
  // Limpar cache após 24 horas
  setTimeout(() => cache.delete(key), 24 * 60 * 60 * 1000);
  
  return report;
}
```

---

## 11. Segurança

### Proteções Implementadas
- ✓ Requer autenticação admin
- ✓ Valida período de datas
- ✓ Sanitiza nomes de arquivo
- ✓ Limita acesso a dados do usuário

### Boas Práticas
- [ ] Armazenar relatórios em local seguro
- [ ] Criptografar relatórios sensíveis
- [ ] Manter logs de acesso
- [ ] Limpar relatórios antigos

---

## 12. Próximos Passos

- [ ] Instalar dependências
- [ ] Testar gerador localmente
- [ ] Integrar com API
- [ ] Agendar geração automática
- [ ] Configurar envio por email
- [ ] Monitorar performance

---

**Status**: ✓ Pronto para uso
