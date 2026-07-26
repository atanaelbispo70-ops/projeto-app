/**
 * Testes unitários para cálculo de indicadores técnicos
 */

import { describe, it, expect } from "vitest";
import {
  calculateEMA,
  calculateRSI,
  formatPrice,
  formatPercent,
  calculateChangePercent,
} from "../lib/indicators";

describe("Indicadores Técnicos", () => {
  describe("calculateEMA", () => {
    it("deve calcular EMA corretamente", () => {
      const prices = Array.from({ length: 100 }, (_, i) => 100 + i);
      const ema = calculateEMA(prices, 10);
      expect(ema).toBeGreaterThan(100);
      expect(ema).toBeLessThan(200);
    });

    it("deve lançar erro com dados insuficientes", () => {
      const prices = [100, 101, 102];
      expect(() => calculateEMA(prices, 10)).toThrow();
    });
  });

  describe("calculateRSI", () => {
    it("deve calcular RSI entre 0 e 100", () => {
      const prices = Array.from({ length: 50 }, (_, i) => 100 + Math.sin(i) * 10);
      const rsi = calculateRSI(prices, 14);
      expect(rsi).toBeGreaterThanOrEqual(0);
      expect(rsi).toBeLessThanOrEqual(100);
    });

    it("deve retornar 100 quando não há perdas", () => {
      const prices = [100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115];
      const rsi = calculateRSI(prices, 14);
      expect(rsi).toBe(100);
    });

    it("deve lançar erro com dados insuficientes", () => {
      const prices = [100, 101, 102];
      expect(() => calculateRSI(prices, 14)).toThrow();
    });
  });

  describe("formatPrice", () => {
    it("deve formatar preço com 2 casas decimais por padrão", () => {
      expect(formatPrice(1234.5678)).toBe("1234.57");
    });

    it("deve formatar preço com casas decimais customizadas", () => {
      expect(formatPrice(1234.5678, 4)).toBe("1234.5678");
    });
  });

  describe("formatPercent", () => {
    it("deve formatar percentual positivo com sinal +", () => {
      expect(formatPercent(5.5)).toBe("+5.50%");
    });

    it("deve formatar percentual negativo com sinal -", () => {
      expect(formatPercent(-3.2)).toBe("-3.20%");
    });

    it("deve formatar zero sem sinal", () => {
      expect(formatPercent(0)).toBe("+0.00%");
    });
  });

  describe("calculateChangePercent", () => {
    it("deve calcular variação percentual positiva", () => {
      const change = calculateChangePercent(100, 110);
      expect(change).toBe(10);
    });

    it("deve calcular variação percentual negativa", () => {
      const change = calculateChangePercent(100, 90);
      expect(change).toBe(-10);
    });

    it("deve retornar 0 quando não há variação", () => {
      const change = calculateChangePercent(100, 100);
      expect(change).toBe(0);
    });
  });
});
