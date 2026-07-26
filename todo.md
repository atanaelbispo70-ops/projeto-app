# TODO - Gestor de Capital Bot 3.67

## Configuração Inicial
- [x] Gerar logo personalizado para o app
- [x] Atualizar app.config.ts com nome e logo

## Backend e Lógica de Trading
- [x] Criar tipos TypeScript para estado do bot e operações
- [x] Implementar cliente da Binance API
- [x] Implementar cálculo de indicadores (EMA99, RSI)
- [x] Implementar lógica de detecção de topo (venda)
- [x] Implementar lógica de detecção de fundo (recompra)
- [x] Criar serviço de monitoramento com polling a cada 2 minutos
- [x] Implementar persistência de estado com AsyncStorage

## Interface - Dashboard (Home)
- [x] Criar componente StatusCard com status do bot
- [x] Criar componente PriceDisplay para preço atual ETH/USDT
- [x] Criar componente IndicatorBadge para EMA99 e RSI
- [x] Criar display de capital gerenciado
- [x] Criar display de estado da estratégia (vendido/comprado)
- [x] Criar display de último topo e % de queda
- [x] Criar botão toggle Iniciar/Pausar Bot
- [x] Implementar atualização automática de dados

## Interface - Histórico
- [x] Criar tela de histórico de operações
- [x] Criar componente OperationListItem
- [x] Implementar lista com FlatList
- [ ] Adicionar filtros por tipo de operação
- [ ] Implementar detalhes expansíveis

## Interface - Configurações
- [x] Criar tela de configurações
- [x] Criar campos seguros para API Key e Secret
- [x] Criar inputs para parâmetros do bot
- [x] Implementar validação de credenciais
- [x] Implementar toggle de notificações
- [ ] Implementar seletor de tema

## Sistema de Notificações
- [x] Configurar expo-notifications
- [x] Implementar notificação de venda no topo
- [x] Implementar notificação de recompra no fundo
- [x] Implementar notificação de erros

## Navegação
- [x] Configurar tabs com ícones (Dashboard, Histórico, Configurações)
- [x] Adicionar mapeamento de ícones em icon-symbol.tsx

## Testes
- [x] Criar testes unitários para cálculo de indicadores
- [x] Criar testes para lógica de detecção de topo/fundo
- [x] Testar persistência de estado
- [x] Testar fluxo completo de configuração e monitoramento

## Documentação
- [x] Atualizar README com instruções de uso
- [x] Documentar como obter API keys da Binance
- [x] Criar guia de primeiros passos


## Modo Simulador
- [x] Criar serviço de simulação com dados históricos
- [x] Implementar carregamento de dados históricos da Binance
- [x] Criar interface de configuração do simulador
- [x] Implementar replay de operações com dados passados
- [x] Exibir resultados da simulação (win rate, lucro/prejuízo)

## Indicadores de Análise Automática
- [x] Implementar cálculo de MACD
- [x] Implementar cálculo de Bandas de Bollinger
- [x] Implementar cálculo de Estocástico
- [x] Criar sistema de sinais automáticos
- [x] Implementar análise de força de tendência
- [x] Exibir recomendações de compra/venda


## Exportação de Relatórios
- [x] Criar serviço de exportação para PDF
- [x] Criar serviço de exportação para CSV
- [x] Adicionar botões de exportação na tela do simulador
- [x] Implementar compartilhamento de arquivos
- [x] Testar exportação em diferentes plataformas


## Sistema de Favoritos
- [x] Criar tipos para configurações favoritas
- [x] Implementar serviço de persistência de favoritos
- [x] Adicionar botão "Salvar como Favorito" na tela do simulador
- [x] Criar interface para gerenciar favoritos
- [x] Implementar carregamento rápido de favoritos
- [x] Adicionar opção de deletar favoritos
- [x] Adicionar opção de renomear favoritos


## Gráfico de Performance
- [x] Criar tipos para dados de performance
- [x] Implementar cálculo de curva de lucro/prejuízo
- [x] Integrar biblioteca de gráficos (react-native-chart-kit ou similar)
- [x] Criar componente de gráfico de performance
- [x] Exibir gráfico nos resultados da simulação

## Comparação de Favoritos
- [x] Criar interface para seleção múltipla de favoritos
- [x] Implementar execução paralela de simulações
- [x] Criar tabela comparativa de resultados
- [x] Adicionar filtros e ordenação na comparação
- [x] Permitir exportação de comparação

## Alertas Inteligentes
- [x] Criar tipos para alertas e notificações
- [x] Implementar monitoramento de preço em tempo real
- [x] Criar sistema de gatilhos de alertas
- [x] Integrar notificações push
- [x] Adicionar interface de gerenciamento de alertas


## Radar de Oportunidade
- [x] Criar tipos para análise de volume e baleias
- [x] Implementar detector de acumulação de baleias
- [x] Criar analisador de agressão de mercado
- [x] Implementar detector de rompimentos com confirmação
- [x] Criar mapa de pressão de volume
- [x] Desenvolver componente visual do radar
- [x] Integrar sinais de oportunidade no dashboard
- [x] Adicionar notificações para oportunidades detectadas


## Feed de Notícias em Tempo Real
- [x] Criar tipos para notícias e análise de sentimento
- [x] Implementar serviço de busca de notícias (CoinGecko, NewsAPI)
- [x] Criar analisador de sentimento de notícias
- [x] Implementar correlação notícias-sinais
- [x] Desenvolver componente de feed de notícias
- [x] Adicionar filtros e busca no feed
- [x] Integrar notícias na aba Radar
- [x] Implementar atualização periódica de notícias


## Integração com Telegram
- [x] Criar tipos para configuração e mensagens do Telegram
- [x] Implementar serviço de integração com Telegram Bot API
- [x] Criar formatação de mensagens para oportunidades
- [x] Criar formatação de mensagens para notícias
- [x] Implementar envio de alertas de oportunidades
- [x] Implementar envio de alertas de notícias
- [x] Criar interface de configuração do bot Telegram
- [x] Adicionar campos para Token e Chat ID
- [x] Implementar validação de credenciais
- [x] Testar envio de mensagens
