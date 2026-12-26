import { describe, expect, it } from "vitest";
import {
  calculateMemoryScore,
  createMemoryDeck,
  MEMORY_SYMBOLS,
} from "@/components/nexora/arcade-logic";

describe("memory-match game logic", () => {
  it("creates twelve closed cards containing exactly six pairs", () => {
    const deck = createMemoryDeck(() => 0.42);
    expect(deck).toHaveLength(12);
    expect(new Set(deck.map((card) => card.id)).size).toBe(12);
    expect(deck.every((card) => !card.open && !card.matched)).toBe(true);

    for (const symbol of MEMORY_SYMBOLS) {
      expect(deck.filter((card) => card.symbol === symbol)).toHaveLength(2);
    }
  });

  it("resets each card to a fresh closed state", () => {
    const deck = createMemoryDeck(() => 0.25);
    const opened = deck.map((card, index) =>
      index === 0 ? { ...card, open: true } : card,
    );
    expect(opened.some((card) => card.open)).toBe(true);

    const nextRound = createMemoryDeck(() => 0.75);
    expect(nextRound.every((card) => !card.open && !card.matched)).toBe(true);
  });

  it("calculates the score and applies the minimum score", () => {
    expect(calculateMemoryScore(0, 0)).toBe(1200);
    expect(calculateMemoryScore(4, 10)).toBe(1030);
    expect(calculateMemoryScore(100, 1000)).toBe(100);
  });
});
