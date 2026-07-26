# Design do Aplicativo - Gestor de Capital Bot 3.67

## Visão Geral
Aplicativo móvel para monitoramento e controle de bot de trading automatizado de criptomoedas. O app permite acompanhar em tempo real a estratégia de compra/venda baseada em indicadores técnicos (EMA99 e RSI) para o par ETH/USDT.

## Orientação e Uso
- **Orientação**: Portrait (9:16) - uso com uma mão
- **Plataforma**: iOS/Android seguindo Apple Human Interface Guidelines
- **Estilo**: Minimalista, profissional, com foco em dados financeiros

## Lista de Telas

### 1. Home (Dashboard Principal)
**Conteúdo**:
- Status atual do bot (Ativo/Pausado)
- Preço atual do ETH/USDT em tempo real
- Capital gerenciado (200 USDT fixo)
- Estado da estratégia (Vendido/Comprado)
- Indicadores atuais: EMA99, RSI
- Último topo registrado (quando aplicável)
- Percentual de queda desde o topo
- Botão de controle: Iniciar/Pausar Bot

**Funcionalidade**:
- Atualização automática dos dados a cada 2 minutos
- Toggle para iniciar/pausar o bot
- Indicadores visuais de status (cores: verde para comprado, vermelho para vendido)

### 2. Histórico
**Conteúdo**:
- Lista cronológica de operações realizadas
- Cada item mostra:
  - Data/hora da operação
  - Tipo (Venda no Topo / Recompra no Fundo)
  - Preço da operação
  - RSI no momento
  - Percentual de variação

**Funcionalidade**:
- Scroll infinito com paginação
- Filtros por tipo de operação
- Detalhes expandíveis ao tocar

### 3. Configurações
**Conteúdo**:
- Credenciais da API Binance (API Key e Secret)
- Parâmetros do bot:
  - Capital fixo (200 USDT - visualização apenas)
  - Limiar de RSI para venda (padrão: 70)
  - Multiplicador EMA para topo (padrão: 1.03 = 3%)
  - Percentual de queda para recompra (padrão: 2%)
- Notificações push (ativar/desativar)
- Tema (claro/escuro)

**Funcionalidade**:
- Campos de entrada seguros para API keys
- Validação de parâmetros
- Salvar configurações localmente

### 4. Gráfico (Opcional - Fase 2)
**Conteúdo**:
- Gráfico de linha do preço ETH/USDT
- Linha de EMA99 sobreposta
- Marcadores de operações realizadas
- Indicador RSI em painel separado

## Fluxos Principais de Usuário

### Fluxo 1: Configuração Inicial
1. Usuário abre o app pela primeira vez
2. É direcionado para tela de Configurações
3. Insere API Key e Secret da Binance
4. Revisa parâmetros padrão do bot
5. Salva configurações
6. É redirecionado para Dashboard

### Fluxo 2: Monitoramento Diário
1. Usuário abre o app
2. Visualiza Dashboard com status atual
3. Verifica preço, indicadores e estado da estratégia
4. Opcionalmente navega para Histórico
5. Fecha o app (bot continua rodando em background)

### Fluxo 3: Iniciar/Pausar Bot
1. Usuário acessa Dashboard
2. Toca no botão "Iniciar Bot" / "Pausar Bot"
3. Recebe confirmação visual (mudança de cor/ícone)
4. Bot inicia/pausa monitoramento
5. Notificação push confirma ação

### Fluxo 4: Receber Notificação de Operação
1. Bot detecta condição de venda/compra
2. Executa operação lógica (atualiza estado)
3. Envia notificação push ao usuário
4. Usuário toca na notificação
5. App abre no Dashboard mostrando nova operação
6. Usuário pode ver detalhes no Histórico

## Escolhas de Cores

### Paleta Principal
- **Primary (Accent)**: `#0a7ea4` (Azul tecnológico - ações principais)
- **Success (Compra)**: `#22C55E` (Verde - estado comprado, operações de compra)
- **Error (Venda)**: `#EF4444` (Vermelho - estado vendido, operações de venda)
- **Warning (Alerta)**: `#F59E0B` (Laranja - alertas de limiar RSI)

### Tema Claro
- **Background**: `#ffffff`
- **Surface**: `#f5f5f5` (cards, painéis)
- **Foreground**: `#11181C` (texto principal)
- **Muted**: `#687076` (texto secundário)
- **Border**: `#E5E7EB`

### Tema Escuro
- **Background**: `#151718`
- **Surface**: `#1e2022` (cards, painéis)
- **Foreground**: `#ECEDEE` (texto principal)
- **Muted**: `#9BA1A6` (texto secundário)
- **Border**: `#334155`

## Componentes Principais

### StatusCard
Card grande no topo do Dashboard mostrando status do bot com ícone animado e cor dinâmica.

### PriceDisplay
Componente de exibição de preço em tempo real com formatação monetária e indicador de variação (seta ↑/↓).

### IndicatorBadge
Badge pequeno para mostrar valores de indicadores (EMA99, RSI) com código de cores baseado em limiares.

### OperationListItem
Item de lista para histórico com ícone de tipo, timestamp, preço e badge de variação percentual.

### ToggleButton
Botão grande de toggle com estados visuais distintos (Iniciar/Pausar) e feedback háptico.

## Notas de Implementação
- Usar AsyncStorage para persistência local do estado do bot
- Implementar polling a cada 2 minutos para atualização de dados
- Notificações push locais para operações (não requer servidor externo)
- Validação de API keys antes de permitir iniciar o bot
- Tratamento de erros de conexão com Binance API
- Modo offline: mostrar último estado conhecido com indicador de desconexão
