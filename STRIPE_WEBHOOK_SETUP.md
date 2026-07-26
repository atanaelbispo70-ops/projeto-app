# 🔗 Configuração do Stripe Webhook

## Visão Geral

Este guia explica como configurar o Stripe Webhook para processar pagamentos automaticamente.

---

## 1. Pré-requisitos

- Conta Stripe criada (https://stripe.com)
- Chaves Stripe obtidas (Publishable e Secret)
- Servidor backend rodando
- URL pública para receber webhooks

---

## 2. Obter Chaves Stripe

### Passo 1: Acessar Dashboard Stripe
1. Acesse https://dashboard.stripe.com
2. Faça login com sua conta
3. Clique em "Developers" no menu lateral

### Passo 2: Copiar Chaves
1. Clique em "API Keys"
2. Copie a **Publishable Key** (começa com `pk_`)
3. Copie a **Secret Key** (começa com `sk_`)

### Passo 3: Adicionar ao Projeto
```bash
# Criar arquivo .env.local
STRIPE_PUBLIC_KEY=pk_live_xxxxxxxxxxxxx
STRIPE_SECRET_KEY=sk_live_xxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
```

---

## 3. Configurar Webhook no Stripe

### Passo 1: Acessar Webhooks
1. No Dashboard Stripe, vá para "Developers" → "Webhooks"
2. Clique em "Add endpoint"

### Passo 2: Configurar Endpoint
1. **URL do Endpoint**: `https://seu-dominio.com/api/webhooks/stripe`
2. **Eventos a Receber**:
   - `payment_intent.succeeded` ✓
   - `payment_intent.payment_failed` ✓
   - `customer.subscription.created` ✓
   - `customer.subscription.updated` ✓
   - `customer.subscription.deleted` ✓
   - `charge.refunded` ✓

### Passo 3: Obter Webhook Secret
1. Após criar o webhook, clique nele
2. Copie o **Signing Secret** (começa com `whsec_`)
3. Adicione ao arquivo `.env.local`:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
   ```

---

## 4. Implementar Webhook no Backend

### Arquivo: `server/webhooks/stripe-webhook.ts`

O arquivo já contém a implementação completa. Você só precisa:

1. **Instalar dependências**:
```bash
npm install stripe pdfkit json2csv
```

2. **Adicionar rota ao servidor**:
```typescript
import stripeWebhook from './webhooks/stripe-webhook';
app.use('/api/webhooks', stripeWebhook);
```

3. **Configurar middleware**:
```typescript
// Importante: Stripe webhook precisa do body bruto
app.post('/api/webhooks/stripe', express.raw({type: 'application/json'}), stripeWebhook);
```

---

## 5. Testar Webhook Localmente

### Opção 1: Usar Stripe CLI

```bash
# Instalar Stripe CLI
# macOS
brew install stripe/stripe-cli/stripe

# Linux
curl https://files.stripe.com/stripe-cli/install.sh -o install.sh && bash install.sh

# Windows
choco install stripe-cli
```

### Opção 2: Fazer Login
```bash
stripe login
```

### Opção 3: Escutar Eventos
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

### Opção 4: Disparar Evento de Teste
```bash
stripe trigger payment_intent.succeeded
```

---

## 6. Fluxo de Pagamento

```
1. Usuário seleciona plano
   ↓
2. App envia dados para Stripe
   ↓
3. Stripe processa pagamento
   ↓
4. Webhook recebe confirmação
   ↓
5. Backend atualiza assinatura
   ↓
6. Email de confirmação enviado
   ↓
7. Usuário tem acesso ao bot
```

---

## 7. Eventos Processados

### `payment_intent.succeeded`
- **O que faz**: Confirma que o pagamento foi bem-sucedido
- **Ação**: Cria/renova assinatura, envia email

### `payment_intent.payment_failed`
- **O que faz**: Notifica que o pagamento falhou
- **Ação**: Marca como falho, envia email de falha

### `customer.subscription.created`
- **O que faz**: Assinatura foi criada no Stripe
- **Ação**: Armazena ID da assinatura

### `customer.subscription.updated`
- **O que faz**: Assinatura foi atualizada
- **Ação**: Atualiza dados da assinatura

### `customer.subscription.deleted`
- **O que faz**: Assinatura foi cancelada
- **Ação**: Marca como cancelada no banco

### `charge.refunded`
- **O que faz**: Reembolso foi processado
- **Ação**: Marca pagamento como reembolsado

---

## 8. Testes de Pagamento

### Cartões de Teste Stripe

| Tipo | Número | Exp | CVC |
|------|--------|-----|-----|
| Sucesso | 4242 4242 4242 4242 | 12/25 | 123 |
| Falha | 4000 0000 0000 0002 | 12/25 | 123 |
| Requer 3D Secure | 4000 0025 0000 3155 | 12/25 | 123 |

---

## 9. Monitoramento

### Verificar Logs
1. No Dashboard Stripe, vá para "Developers" → "Webhooks"
2. Clique no seu endpoint
3. Veja "Events" para histórico de eventos

### Verificar Banco de Dados
```sql
-- Verificar pagamentos
SELECT * FROM payments ORDER BY created_at DESC;

-- Verificar assinaturas
SELECT * FROM subscriptions ORDER BY created_at DESC;

-- Verificar usuários com assinatura ativa
SELECT u.email, s.plan, s.end_date 
FROM users u
JOIN subscriptions s ON u.id = s.user_id
WHERE s.status = 'active';
```

---

## 10. Troubleshooting

### Webhook não recebe eventos
- [ ] URL do webhook está correta?
- [ ] Webhook Secret está correto?
- [ ] Servidor está rodando?
- [ ] Firewall permite conexões?

### Pagamento não cria assinatura
- [ ] Metadados do pagamento contêm `user_id` e `plan`?
- [ ] Banco de dados está acessível?
- [ ] Logs mostram erro?

### Email não é enviado
- [ ] Serviço de email está configurado?
- [ ] Template de email existe?
- [ ] Função `sendConfirmationEmail` está implementada?

---

## 11. Segurança

### Boas Práticas
- ✓ Nunca exponha Secret Key
- ✓ Sempre valide assinatura do webhook
- ✓ Use HTTPS para webhook
- ✓ Implemente retry logic
- ✓ Registre todos os eventos

### Proteção contra Fraude
```typescript
// Validar assinatura
const sig = req.headers['stripe-signature'];
const event = stripe.webhooks.constructEvent(
  req.body,
  sig,
  webhookSecret
);
```

---

## 12. Próximos Passos

- [ ] Instalar Stripe CLI
- [ ] Configurar webhook no Stripe
- [ ] Testar com cartão de teste
- [ ] Verificar logs
- [ ] Implementar email de confirmação
- [ ] Configurar retry logic
- [ ] Monitorar em produção

---

## 📞 Suporte

- Documentação Stripe: https://stripe.com/docs
- Webhook Events: https://stripe.com/docs/api/events
- Stripe CLI: https://stripe.com/docs/stripe-cli

---

**Status**: ✓ Pronto para implementação
