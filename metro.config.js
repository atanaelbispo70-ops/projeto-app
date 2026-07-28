const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const exclusionList = require("metro-config/src/defaults/exclusionList");

const config = getDefaultConfig(__dirname);

// Adiciona o bloqueio do cache problemático para o build na Vercel
config.resolver.blockList = exclusionList([
  /node_modules\/react-native-css-interop\/\.cache\/.*/,
]);

module.exports = withNativeWind(config, {
  input: "./global.css",
  // Força gravar o CSS no sistema de arquivos para corrigir estilizações
  forceWriteFileSystem: true,
});
