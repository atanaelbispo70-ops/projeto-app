/**
 * Tela de Histórico - Lista de operações realizadas
 */

import { FlatList, Text, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { OperationListItem } from "@/components/operation-list-item";
import { useBot } from "@/hooks/use-bot";
import type { Operation } from "@/types/bot";

export default function HistoryScreen() {
  const { operations, isLoading } = useBot();

  const renderOperation = ({ item }: { item: Operation }) => (
    <OperationListItem operation={item} />
  );

  const renderEmpty = () => (
    <View className="flex-1 items-center justify-center py-20">
      <Text className="text-6xl mb-4">📊</Text>
      <Text className="text-lg font-semibold text-foreground mb-2">
        Nenhuma operação ainda
      </Text>
      <Text className="text-sm text-muted text-center px-8">
        As operações de compra e venda do bot aparecerão aqui
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Carregando...</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-4">
      <View className="flex-1">
        {/* Cabeçalho */}
        <View className="mb-4">
          <Text className="text-3xl font-bold text-foreground">Histórico</Text>
          <Text className="text-sm text-muted mt-1">
            {operations.length} {operations.length === 1 ? "operação" : "operações"} realizadas
          </Text>
        </View>

        {/* Lista de Operações */}
        <FlatList
          data={operations}
          renderItem={renderOperation}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </ScreenContainer>
  );
}
