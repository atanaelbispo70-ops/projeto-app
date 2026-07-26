/**
 * Componente TelegramConfigCard - Configuração do bot Telegram
 */

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { TelegramConfig, TelegramStats } from "@/types/telegram";

interface TelegramConfigCardProps {
  config: TelegramConfig | null;
  stats: TelegramStats;
  onSave: (config: TelegramConfig) => Promise<void>;
  onValidate: (token: string, chatId: string) => Promise<boolean>;
  className?: string;
}

export function TelegramConfigCard({
  config,
  stats,
  onSave,
  onValidate,
  className,
}: TelegramConfigCardProps) {
  const [botToken, setBotToken] = useState(config?.botToken || "");
  const [chatId, setChatId] = useState(config?.chatId || "");
  const [enabled, setEnabled] = useState(config?.enabled || false);
  const [notifyOpportunities, setNotifyOpportunities] = useState(
    config?.notifyOpportunities ?? true
  );
  const [notifyNews, setNotifyNews] = useState(config?.notifyNews ?? true);
  const [notifyErrors, setNotifyErrors] = useState(config?.notifyErrors ?? false);
  const [minConfidence, setMinConfidence] = useState(
    (config?.minOpportunityConfidence || 70).toString()
  );
  const [minRelevance, setMinRelevance] = useState(
    (config?.minNewsRelevance || 50).toString()
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  const handleValidate = async () => {
    if (!botToken || !chatId) {
      Alert.alert("Campos Obrigatórios", "Preencha Token e Chat ID", [{ text: "OK" }]);
      return;
    }

    setIsValidating(true);
    try {
      const isValid = await onValidate(botToken, chatId);

      if (isValid) {
        Alert.alert("✅ Sucesso", "Credenciais validadas com sucesso!", [{ text: "OK" }]);
      } else {
        Alert.alert("❌ Erro", "Credenciais inválidas. Verifique Token e Chat ID.", [
          { text: "OK" },
        ]);
      }
    } catch (error) {
      Alert.alert("❌ Erro", "Erro ao validar credenciais", [{ text: "OK" }]);
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = async () => {
    if (!botToken || !chatId) {
      Alert.alert("Campos Obrigatórios", "Preencha Token e Chat ID", [{ text: "OK" }]);
      return;
    }

    setIsLoading(true);
    try {
      const newConfig: TelegramConfig = {
        botToken,
        chatId,
        enabled,
        notifyOpportunities,
        notifyNews,
        notifyErrors,
        minOpportunityConfidence: parseInt(minConfidence) || 70,
        minNewsRelevance: parseInt(minRelevance) || 50,
      };

      await onSave(newConfig);
      Alert.alert("✅ Sucesso", "Configurações salvas com sucesso!", [{ text: "OK" }]);
    } catch (error) {
      Alert.alert("❌ Erro", "Erro ao salvar configurações", [{ text: "OK" }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className={cn("bg-surface rounded-lg p-4 border border-border gap-4", className)}>
      {/* Título */}
      <View>
        <Text className="text-lg font-semibold text-foreground">🤖 Configurar Telegram</Text>
        <Text className="text-xs text-muted mt-1">
          Receba alertas de oportunidades e notícias em tempo real
        </Text>
      </View>

      {/* Status */}
      <View className="bg-background rounded-lg p-3 border border-border flex-row items-center justify-between">
        <View>
          <Text className="text-sm font-semibold text-foreground">Status</Text>
          <Text className="text-xs text-muted mt-1">
            {enabled ? "🟢 Ativo" : "🔴 Inativo"}
          </Text>
        </View>
        <Switch value={enabled} onValueChange={setEnabled} />
      </View>

      {/* Token */}
      <View>
        <Text className="text-sm font-semibold text-foreground mb-2">Bot Token</Text>
        <TextInput
          value={botToken}
          onChangeText={setBotToken}
          placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
          placeholderTextColor="#9BA1A6"
          secureTextEntry={true}
          editable={!isLoading}
          className="bg-background border border-border rounded-lg px-3 py-2 text-foreground text-sm"
        />
        <Text className="text-xs text-muted mt-1">
          Obtenha em @BotFather no Telegram
        </Text>
      </View>

      {/* Chat ID */}
      <View>
        <Text className="text-sm font-semibold text-foreground mb-2">Chat ID</Text>
        <TextInput
          value={chatId}
          onChangeText={setChatId}
          placeholder="123456789"
          placeholderTextColor="#9BA1A6"
          keyboardType="number-pad"
          editable={!isLoading}
          className="bg-background border border-border rounded-lg px-3 py-2 text-foreground text-sm"
        />
        <Text className="text-xs text-muted mt-1">
          Envie /start para @userinfobot para obter seu Chat ID
        </Text>
      </View>

      {/* Botões de Ação */}
      <View className="flex-row gap-2">
        <TouchableOpacity
          onPress={handleValidate}
          disabled={isValidating || isLoading}
          className={cn(
            "flex-1 bg-primary rounded-lg py-2 items-center",
            (isValidating || isLoading) && "opacity-50"
          )}
        >
          {isValidating ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold">Validar</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSave}
          disabled={isLoading || isValidating}
          className={cn(
            "flex-1 bg-success rounded-lg py-2 items-center",
            (isLoading || isValidating) && "opacity-50"
          )}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold">Salvar</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Notificações */}
      <View className="bg-background rounded-lg p-3 border border-border gap-3">
        <Text className="text-sm font-semibold text-foreground">📢 Notificações</Text>

        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-sm text-foreground">Oportunidades</Text>
            <Text className="text-xs text-muted">Alertas de sinais detectados</Text>
          </View>
          <Switch value={notifyOpportunities} onValueChange={setNotifyOpportunities} />
        </View>

        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-sm text-foreground">Notícias</Text>
            <Text className="text-xs text-muted">Alertas de notícias importantes</Text>
          </View>
          <Switch value={notifyNews} onValueChange={setNotifyNews} />
        </View>

        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-sm text-foreground">Erros</Text>
            <Text className="text-xs text-muted">Alertas de erros do sistema</Text>
          </View>
          <Switch value={notifyErrors} onValueChange={setNotifyErrors} />
        </View>
      </View>

      {/* Filtros */}
      <View className="bg-background rounded-lg p-3 border border-border gap-3">
        <Text className="text-sm font-semibold text-foreground">🎯 Filtros</Text>

        <View>
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-sm text-foreground">Confiança Mínima</Text>
            <Text className="text-sm font-bold text-primary">{minConfidence}%</Text>
          </View>
          <TextInput
            value={minConfidence}
            onChangeText={setMinConfidence}
            placeholder="70"
            placeholderTextColor="#9BA1A6"
            keyboardType="number-pad"
            className="bg-surface border border-border rounded-lg px-3 py-2 text-foreground text-sm"
          />
          <Text className="text-xs text-muted mt-1">
            Mínimo de confiança para alertar oportunidades
          </Text>
        </View>

        <View>
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-sm text-foreground">Relevância Mínima</Text>
            <Text className="text-sm font-bold text-primary">{minRelevance}%</Text>
          </View>
          <TextInput
            value={minRelevance}
            onChangeText={setMinRelevance}
            placeholder="50"
            placeholderTextColor="#9BA1A6"
            keyboardType="number-pad"
            className="bg-surface border border-border rounded-lg px-3 py-2 text-foreground text-sm"
          />
          <Text className="text-xs text-muted mt-1">
            Mínimo de relevância para alertar notícias
          </Text>
        </View>
      </View>

      {/* Estatísticas */}
      {stats.totalSent > 0 && (
        <View className="bg-primary/10 rounded-lg p-3 border border-primary/20 gap-2">
          <Text className="text-sm font-semibold text-primary">📊 Estatísticas</Text>
          <View className="grid grid-cols-2 gap-2">
            <View>
              <Text className="text-xs text-muted">Total Enviado</Text>
              <Text className="text-lg font-bold text-foreground">{stats.totalSent}</Text>
            </View>
            <View>
              <Text className="text-xs text-muted">Oportunidades</Text>
              <Text className="text-lg font-bold text-success">{stats.opportunitiesSent}</Text>
            </View>
            <View>
              <Text className="text-xs text-muted">Notícias</Text>
              <Text className="text-lg font-bold text-primary">{stats.newsSent}</Text>
            </View>
            <View>
              <Text className="text-xs text-muted">Falhas</Text>
              <Text className="text-lg font-bold text-error">{stats.failedAttempts}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Info */}
      <View className="bg-warning/10 rounded-lg p-3 border border-warning/20">
        <Text className="text-xs font-semibold text-warning mb-1">⚠️ Importante</Text>
        <Text className="text-xs text-muted leading-relaxed">
          Mantenha suas credenciais seguras. Nunca compartilhe seu Bot Token ou Chat ID com
          terceiros.
        </Text>
      </View>
    </View>
  );
}
