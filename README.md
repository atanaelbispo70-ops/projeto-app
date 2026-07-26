# Gestor de Capital - Bot 3.67

Aplicativo móvel para gerenciamento automatizado de capital em criptomoedas com estratégia de topo/fundo usando indicadores técnicos EMA99 e RSI.

## 📱 Sobre o Aplicativo

O **Gestor de Capital** é um bot de trading automatizado que monitora o par ETH/USDT na Binance e executa operações baseadas em indicadores técnicos:

- **EMA99**: Média Móvel Exponencial de 99 períodos
- **RSI**: Índice de Força Relativa de 14 períodos
- **Capital Fixo**: 200 USDT

### Estratégia de Trading

**Venda no Topo (Sell Top)**:
- Detecta quando o preço está acima de 3% da EMA99
- RSI acima de 70 (sobrecompra)
- Registra o preço do topo

**Recompra no Fundo (Buy Bottom)**:
- Aguarda queda de 2% desde o último topo
- Executa recompra automaticamente

## 🚀 Como Usar

### 1. Obter Credenciais da Binance API

1. Acesse [binance.com](https://www.binance.com) e faça login
2. Vá em **Perfil** → **API Management**
3. Crie uma nova API Key
4. **Importante**: Habilite apenas permissões de **leitura** (read-only)
5. Copie a **API Key** e **Secret Key**

### 2. Configurar o Aplicativo

1. Abra o app e vá para a aba **Configurações**
2. Cole suas credenciais da Binance:
   - API Key
   - Secret Key
3. Clique em **Validar Credenciais** para confirmar
4. Ajuste os parâmetros se desejar (ou use os padrões):
   - Limiar de RSI: 70
   - Multiplicador EMA: 1.03 (3%)
   - % de Queda para Recompra: 2.0%
5. Ative/desative notificações push
6. Clique em **Salvar Configurações**

### 3. Iniciar o Bot

1. Vá para a aba **Dashboard**
2. Verifique o status e os indicadores atuais
3. Toque no botão **Iniciar Bot**
4. O bot começará a monitorar o mercado a cada 2 minutos

### 4. Acompanhar Operações

- **Dashboard**: Veja o status em tempo real, preço atual, indicadores e informações de topo/fundo
- **Histórico**: Acesse todas as operações realizadas com detalhes completos
- **Notificações**: Receba alertas push quando operações forem executadas

## 📊 Funcionalidades

### Dashboard
- Status do bot (Ativo/Pausado/Erro)
- Estado da estratégia (Comprado/Vendido)
- Preço atual do ETH/USDT
- Capital gerenciado (200 USDT)
- Indicadores técnicos (EMA99, RSI)
- Informações de topo e % de queda
- Botão de controle (Iniciar/Pausar)

### Histórico
- Lista completa de operações
- Detalhes de cada operação:
  - Data e hora
  - Tipo (Venda/Compra)
  - Preço
  - RSI e EMA99 no momento
  - Percentual de variação

### Configurações
- Credenciais da Binance API
- Validação de credenciais
- Parâmetros do bot:
  - Capital fixo (visualização)
  - Limiar de RSI
  - Multiplicador EMA
  - % de queda para recompra
- Toggle de notificações

## ⚙️ Parâmetros Padrão

| Parâmetro | Valor Padrão | Descrição |
|-----------|--------------|-----------|
| Capital | 200 USDT | Valor fixo gerenciado |
| Símbolo | ETHUSDT | Par de trading |
| RSI Threshold | 70 | Limiar para detecção de sobrecompra |
| EMA Multiplier | 1.03 | 3% acima da EMA99 para topo |
| Drop % | 2.0% | Queda necessária para recompra |
| Polling Interval | 120s | Intervalo de verificação do mercado |

## 🔔 Notificações

O app envia notificações push locais para:
- ✅ Venda no topo detectada
- ✅ Recompra no fundo detectada
- ⚠️ Erros de conexão ou configuração

## 🛡️ Segurança

- **Credenciais locais**: API Keys são armazenadas apenas no dispositivo usando AsyncStorage
- **Somente leitura**: Configure a API da Binance com permissões read-only
- **Sem execução real**: O bot registra operações lógicas, não executa trades reais na Binance

## 📱 Tecnologias

- **React Native** com Expo SDK 54
- **TypeScript** para type safety
- **NativeWind** (Tailwind CSS) para estilização
- **AsyncStorage** para persistência local
- **Expo Notifications** para alertas push
- **Axios** para integração com Binance API

## 🔧 Desenvolvimento

### Estrutura do Projeto

```
crypto-trading-bot/
├── app/
│   └── (tabs)/
│       ├── index.tsx          # Dashboard
│       ├── history.tsx        # Histórico
│       └── settings.tsx       # Configurações
├── components/
│   ├── status-card.tsx        # Card de status
│   ├── price-display.tsx      # Display de preço
│   ├── indicator-badge.tsx    # Badge de indicador
│   ├── toggle-button.tsx      # Botão de controle
│   └── operation-list-item.tsx # Item de operação
├── lib/
│   ├── binance-client.ts      # Cliente Binance API
│   ├── bot-service.ts         # Lógica do bot
│   ├── indicators.ts          # Cálculo de indicadores
│   └── notification-service.ts # Serviço de notificações
├── hooks/
│   └── use-bot.ts             # Hook React para bot
└── types/
    └── bot.ts                 # Tipos TypeScript
```

### Scripts Disponíveis

```bash
# Desenvolvimento
pnpm dev              # Inicia servidor de desenvolvimento

# Testes em dispositivos
pnpm ios              # Abre no simulador iOS
pnpm android          # Abre no emulador Android
pnpm qr               # Gera QR code para Expo Go

# Build
pnpm build            # Build de produção
```

## 📝 Notas Importantes

1. **Modo Simulado**: O bot atual registra operações lógicas, mas não executa trades reais
2. **Dados em Tempo Real**: Utiliza a API pública da Binance para preços e klines
3. **Persistência Local**: Todos os dados são salvos apenas no dispositivo
4. **Sem Servidor**: Aplicativo 100% local, não requer backend externo

## 🤝 Suporte

Para dúvidas ou problemas:
1. Verifique se as credenciais da Binance estão corretas
2. Confirme que a API Key tem permissões de leitura
3. Teste a conexão com "Validar Credenciais"
4. Verifique os logs do console para erros

## 📄 Licença

Este projeto é apenas para fins educacionais e demonstração. Use por sua conta e risco.

---

**Desenvolvido com ❤️ usando React Native e Expo**
