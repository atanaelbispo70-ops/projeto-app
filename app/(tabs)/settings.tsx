/**
 * Tela de Configurações - Gerenciamento de credenciais e parâmetros do bot
 */

import { ScrollView, Text, View, TextInput, TouchableOpacity, Alert, Switch } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { TelegramConfigCard } from "@/components/telegram-config-card";
import { useBot } from "@/hooks/use-bot";
import { getTelegramService } from "@/lib/telegram-service";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export default function SettingsScreen() {
  const { config, updateConfig, validateCredentials, isLoading } = useBot();
  const telegramService = getTelegramService();

  const [apiKey, setApiKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [rsiThreshold, setRsiThreshold] = useState("70");
  const [emaMultiplier, setEmaMultiplier] = useState("1.03");
  const [dropPercentage, setDropPercentage] = useState("2.0");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (config) {
      setApiKey(config.apiKey || "");
      setSecretKey(config.secretKey || "");
      setRsiThreshold(config.rsiThreshold.toString());
      setEmaMultiplier(config.emaMultiplier.toString());
      setDropPercentage(config.dropPercentage.toString());
      setNotificationsEnabled(config.notificationsEnabled);
    }
  }, [config]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateConfig({
        apiKey,
        secretKey,
        rsiThreshold: parseFloat(rsiThreshold),
        emaMultiplier: parseFloat(emaMultiplier),
        dropPercentage: parseFloat(dropPercentage),
        notificationsEnabled,
      });

      Alert.alert("Sucesso", "Configurações salvas com sucesso!", [{ text: "OK" }]);
    } catch (error) {
      Alert.alert("Erro", "Erro ao salvar configurações: " + String(error), [{ text: "OK" }]);
    } finally {
      setIsSaving(false);
    }
  };

  const handleValidateCredentials = async () => {
    if (!apiKey || !secretKey) {
      Alert.alert("Atenção", "Preencha API Key e Secret Key antes de validar.", [{ text: "OK" }]);
      return;
    }

    setIsSaving(true);
    try {
      await updateConfig({ apiKey, secretKey });
      const isValid = await validateCredentials();

      if (isValid) {
        Alert.alert("Sucesso", "Credenciais válidas!", [{ text: "OK" }]);
      } else {
        Alert.alert("Erro", "Credenciais inválidas. Verifique suas chaves da Binance.", [
          { text: "OK" },
        ]);
      }
    } catch (error) {
      Alert.alert("Erro", "Erro ao validar credenciais: " + String(error), [{ text: "OK" }]);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !config) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Carregando...</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
        <View className="gap-6">
          {/* Título */}
          <View className="mb-2">
            <Text className="text-3xl font-bold text-foreground">Configurações</Text>
            <Text className="text-sm text-muted mt-1">Credenciais e parâmetros do bot</Text>
          </View>

          {/* Credenciais da Binance */}
          <View className="bg-surface rounded-2xl p-6 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-4">
              Credenciais Binance API
            </Text>

            <View className="gap-4">
              <View>
                <Text className="text-sm text-muted mb-2">API Key</Text>
                <TextInput
                  value={apiKey}
                  onChangeText={setApiKey}
                  placeholder="Digite sua API Key"
                  placeholderTextColor="#9BA1A6"
                  autoCapitalize="none"
                  autoCorrect={false}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-2">Secret Key</Text>
                <TextInput
                  value={secretKey}
                  onChangeText={setSecretKey}
                  placeholder="Digite sua Secret Key"
                  placeholderTextColor="#9BA1A6"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                />
              </View>

              <TouchableOpacity
                onPress={handleValidateCredentials}
                disabled={isSaving}
                activeOpacity={0.8}
                className={cn("bg-primary rounded-xl py-3 items-center", isSaving && "opacity-50")}
              >
                <Text className="text-white font-semibold">
                  {isSaving ? "Validando..." : "Validar Credenciais"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Parâmetros do Bot */}
          <View className="bg-surface rounded-2xl p-6 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-4">
              Parâmetros do Bot
            </Text>

            <View className="gap-4">
              {/* Capital Fixo (somente leitura) */}
              <View>
                <Text className="text-sm text-muted mb-2">Capital Fixo (USDT)</Text>
                <View className="bg-muted/10 border border-border rounded-xl px-4 py-3">
                  <Text className="text-foreground font-semibold">{config.capitalUSDT} USDT</Text>
                </View>
                <Text className="text-xs text-muted mt-1">Valor fixo não editável</Text>
              </View>

              {/* Limiar RSI */}
              <View>
                <Text className="text-sm text-muted mb-2">Limiar de RSI para Venda</Text>
                <TextInput
                  value={rsiThreshold}
                  onChangeText={setRsiThreshold}
                  placeholder="70"
                  keyboardType="decimal-pad"
                  placeholderTextColor="#9BA1A6"
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                />
                <Text className="text-xs text-muted mt-1">Padrão: 70 (sobrecompra)</Text>
              </View>

              {/* Multiplicador EMA */}
              <View>
                <Text className="text-sm text-muted mb-2">Multiplicador EMA (topo)</Text>
                <TextInput
                  value={emaMultiplier}
                  onChangeText={setEmaMultiplier}
                  placeholder="1.03"
                  keyboardType="decimal-pad"
                  placeholderTextColor="#9BA1A6"
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                />
                <Text className="text-xs text-muted mt-1">Padrão: 1.03 (3% acima da EMA99)</Text>
              </View>

              {/* Percentual de Queda */}
              <View>
                <Text className="text-sm text-muted mb-2">% de Queda para Recompra</Text>
                <TextInput
                  value={dropPercentage}
                  onChangeText={setDropPercentage}
                  placeholder="2.0"
                  keyboardType="decimal-pad"
                  placeholderTextColor="#9BA1A6"
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                />
                <Text className="text-xs text-muted mt-1">Padrão: 2.0% de queda desde o topo</Text>
              </View>
            </View>
          </View>

          {/* Notificações */}
          <View className="bg-surface rounded-2xl p-6 border border-border">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-4">
                <Text className="text-base font-semibold text-foreground mb-1">
                  Notificações Push
                </Text>
                <Text className="text-sm text-muted">Receber alertas de operações</Text>
              </View>
              <Switch value={notificationsEnabled} onValueChange={setNotificationsEnabled} />
            </View>
          </View>

          {/* Telegram */}
          <TelegramConfigCard
            config={telegramService.getConfig()}
            stats={telegramService.getStats()}
            onSave={(config) => telegramService.saveConfig(config)}
            onValidate={(token, chatId) => telegramService.validateCredentials(token, chatId)}
          />

          {/* Botão Salvar */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
            className={cn("bg-success rounded-2xl py-5 items-center", isSaving && "opacity-50")}
          >
            <Text className="text-white text-lg font-bold">
              {isSaving ? "Salvando..." : "Salvar Configurações"}
            </Text>
          </TouchableOpacity>

          {/* Informações */}
          <View className="bg-primary/10 rounded-xl p-4 border border-primary/20">
            <Text className="text-sm text-primary font-semibold mb-2">
              ℹ️ Como obter API Keys
            </Text>
            <Text className="text-xs text-muted leading-relaxed">
              1. Acesse binance.com e faça login{"\n"}
              2. Vá em Perfil → API Management{"\n"}
              3. Crie uma nova API Key{"\n"}
              4. Habilite apenas permissões de leitura{"\n"}
              5. Copie e cole as chaves aqui
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
