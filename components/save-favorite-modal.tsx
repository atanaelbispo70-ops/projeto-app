/**
 * Componente SaveFavoriteModal - Modal para salvar nova configuração como favorito
 */

import { View, Text, TextInput, TouchableOpacity, Modal, Alert } from "react-native";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface SaveFavoriteModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (name: string, description: string) => void;
  isLoading?: boolean;
}

export function SaveFavoriteModal({
  visible,
  onClose,
  onSave,
  isLoading = false,
}: SaveFavoriteModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert("Erro", "Digite um nome para o favorito", [{ text: "OK" }]);
      return;
    }

    onSave(name.trim(), description.trim());
    setName("");
    setDescription("");
  };

  const handleClose = () => {
    setName("");
    setDescription("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-background rounded-t-3xl p-6 pb-8">
          {/* Header */}
          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-2xl font-bold text-foreground">Salvar como Favorito</Text>
            <TouchableOpacity onPress={handleClose} className="p-2">
              <Text className="text-2xl text-muted">✕</Text>
            </TouchableOpacity>
          </View>

          {/* Nome */}
          <View className="mb-4">
            <Text className="text-sm font-semibold text-foreground mb-2">Nome do Favorito</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex: Simulação Agressiva"
              placeholderTextColor="#9BA1A6"
              editable={!isLoading}
              className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
            />
          </View>

          {/* Descrição */}
          <View className="mb-6">
            <Text className="text-sm font-semibold text-foreground mb-2">Descrição (Opcional)</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Ex: Configuração para mercado em alta"
              placeholderTextColor="#9BA1A6"
              multiline
              numberOfLines={3}
              editable={!isLoading}
              className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
            />
          </View>

          {/* Botões */}
          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={handleClose}
              disabled={isLoading}
              className="flex-1 bg-muted/20 rounded-lg py-3 items-center"
            >
              <Text className="text-foreground font-semibold">Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              disabled={isLoading}
              className={cn(
                "flex-1 bg-primary rounded-lg py-3 items-center",
                isLoading && "opacity-50"
              )}
            >
              <Text className="text-white font-semibold">
                {isLoading ? "Salvando..." : "Salvar"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
