# 🔗 Guia Completo de Integração Stripe

## Visão Geral

Este guia configura a integração completa com Stripe para processar pagamentos reais e gerenciar assinaturas.

---

## 1. Configuração Inicial no Stripe

### Passo 1: Criar Conta Stripe
1. Acesse https://stripe.com
2. Clique em "Sign up"
3. Preencha dados da conta
4. Verifique email

### Passo 2: Obter Chaves API
1. Acesse https://dashboard.stripe.com
2. Clique em "Developers" → "API keys"
3. Copie:
   - **Publishable Key** (pk_live_...)
   - **Secret Key** (sk_live_...)

### Passo 3: Configurar Variáveis de Ambiente

```bash
# .env.local
STRIPE_PUBLIC_KEY=pk_live_xxxxxxxxxxxxx
STRIPE_SECRET_KEY=sk_live_xxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
JWT_ADMIN_SECRET=seu-secret-muito-seguro
```

---

## 2. Criar Produtos e Preços

### Passo 1: Criar Produto
1. No Dashboard Stripe, vá para "Products"
2. Clique em "Add product"
3. Nome: "Trading Bot Subscription"
4. Descrição: "Assinatura do Bot 3.67"
5. Clique em "Create product"

### Passo 2: Criar Preços

Para cada plano, crie um preço:

**Plano Semanal ($19)**
- Tipo: Recurring
- Intervalo: Weekly
- Preço: $19.00
- Copie o **Price ID** (price_...)

**Plano Mensal ($36)**
- Tipo: Recurring
- Intervalo: Monthly
- Preço: $36.00
- Copie o **Price ID**

**Plano Anual ($239.99)**
- Tipo: Recurring
- Intervalo: Yearly
- Preço: $239.99
- Copie o **Price ID**

### Passo 3: Adicionar Price IDs ao .env

```bash
STRIPE_PRICE_WEEKLY_ID=price_xxxxxxxxxxxxx
STRIPE_PRICE_MONTHLY_ID=price_xxxxxxxxxxxxx
STRIPE_PRICE_ANNUAL_ID=price_xxxxxxxxxxxxx
```

---

## 3. Configurar Webhook

### Passo 1: Criar Endpoint
1. No Dashboard Stripe, vá para "Developers" → "Webhooks"
2. Clique em "Add endpoint"
3. URL: `https://seu-dominio.com/api/webhooks/stripe`
4. Selecione eventos:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `charge.refunded`

### Passo 2: Obter Webhook Secret
1. Após criar, copie o **Signing Secret** (whsec_...)
2. Adicione ao .env:
   ```bash
   STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
   ```

---

## 4. Implementar Fluxo de Pagamento

### Fluxo Completo

```
1. Usuário seleciona plano
   ↓
2. Frontend chama POST /api/checkout/create-session
   ↓
3. Backend cria Payment Intent
   ↓
4. Frontend redireciona para Stripe Checkout
   ↓
5. Usuário preenche dados de cartão
   ↓
6. Stripe processa pagamento
   ↓
7. Webhook recebe confirmação
   ↓
8. Backend atualiza assinatura no BD
   ↓
9. Email de confirmação enviado
   ↓
10. Usuário tem acesso ao bot
```

### Endpoint: Criar Sessão de Checkout

```typescript
// POST /api/checkout/create-session
router.post('/checkout/create-session', verifyUserAuth, async (req, res) => {
  const { plan } = req.body;
  const userId = req.user.id;

  try {
    // Obter ou criar cliente Stripe
    let stripeCustomerId = req.user.stripe_customer_id;
    
    if (!stripeCustomerId) {
      const customer = await createStripeCustomer(
        req.user.email,
        req.user.name
      );
      stripeCustomerId = customer.id;
      
      // Atualizar usuário no BD
      await updateUserStripeId(userId, stripeCustomerId);
    }

    // Obter preço do plano
    const planConfig = SUBSCRIPTION_PLANS[plan];
    if (!planConfig || !planConfig.stripePriceId) {
      return res.status(400).json({
        success: false,
        error: 'Plano inválido',
      });
    }

    // Criar sessão de checkout
    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: planConfig.stripePriceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.APP_URL}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.APP_URL}/subscription/cancel`,
      metadata: {
        userId,
        plan,
      },
    });

    res.json({
      success: true,
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error('Erro ao criar sessão:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao criar sessão de checkout',
    });
  }
});
```

---

## 5. Processar Webhook

### Eventos Principais

**payment_intent.succeeded**
```typescript
// Pagamento bem-sucedido
// Ações:
// - Criar/renovar assinatura
// - Enviar email de confirmação
// - Atualizar status do usuário
```

**customer.subscription.created**
```typescript
// Assinatura criada
// Ações:
// - Armazenar subscription ID
// - Definir data de renovação
// - Ativar acesso ao bot
```

**customer.subscription.updated**
```typescript
// Assinatura atualizada
// Ações:
// - Atualizar plano
// - Atualizar data de renovação
```

**customer.subscription.deleted**
```typescript
// Assinatura cancelada
// Ações:
// - Marcar como cancelada
// - Desativar acesso ao bot
// - Enviar email de confirmação
```

---

## 6. Testar Pagamentos

### Cartões de Teste

| Tipo | Número | Exp | CVC |
|------|--------|-----|-----|
| Sucesso | 4242 4242 4242 4242 | 12/25 | 123 |
| Falha | 4000 0000 0000 0002 | 12/25 | 123 |
| 3D Secure | 4000 0025 0000 3155 | 12/25 | 123 |

### Teste Local

```bash
# 1. Instalar Stripe CLI
brew install stripe/stripe-cli/stripe

# 2. Fazer login
stripe login

# 3. Escutar webhooks
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# 4. Disparar evento de teste
stripe trigger payment_intent.succeeded

# 5. Verificar logs
stripe logs tail
```

---

## 7. Segurança

### Boas Práticas
- ✓ Nunca exponha Secret Key
- ✓ Sempre valide assinatura do webhook
- ✓ Use HTTPS em produção
- ✓ Implemente rate limiting
- ✓ Registre todas as transações

### Proteção contra Fraude
```typescript
// Validar assinatura do webhook
const sig = req.headers['stripe-signature'];
const event = stripe.webhooks.constructEvent(
  req.body,
  sig,
  STRIPE_WEBHOOK_SECRET
);
```

---

## 8. Monitoramento

### Dashboard Stripe
- Visualizar transações
- Verificar assinaturas ativas
- Monitorar taxa de churn
- Analisar receita

### Logs do Servidor
```bash
# Ver logs de pagamento
tail -f /var/log/app/payments.log

# Ver logs de webhook
tail -f /var/log/app/webhooks.log
```

---

## 9. Troubleshooting

### Webhook não recebe eventos
- [ ] URL do webhook está correta?
- [ ] Webhook Secret está correto?
- [ ] Servidor está rodando?
- [ ] Firewall permite conexões?

### Pagamento não cria assinatura
- [ ] Price ID está correto?
- [ ] Banco de dados está acessível?
- [ ] Logs mostram erro?

### Email não é enviado
- [ ] Serviço de email está configurado?
- [ ] Template de email existe?
- [ ] Função sendEmail está implementada?

---

## 10. Próximos Passos

- [ ] Instalar Stripe CLI
- [ ] Criar produtos e preços
- [ ] Configurar webhook
- [ ] Testar com cartões de teste
- [ ] Implementar email de confirmação
- [ ] Monitorar em produção

---

**Status**: ✓ Pronto para implementação
