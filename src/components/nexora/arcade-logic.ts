export const MEMORY_SYMBOLS = ["🍋", "🚀", "🎮", "🌙", "🍀", "⭐"] as const;

export type MemoryCard = {
  id: number;
  symbol: (typeof MEMORY_SYMBOLS)[number];
  open: boolean;
  matched: boolean;
};

export function createMemoryDeck(random: () => number = Math.random): MemoryCard[] {
  const deck: MemoryCard[] = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map((symbol, id) => ({
    id,
    symbol,
    open: false,
    matched: false,
  }));

  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = deck[index];
    const target = deck[swap];
    if (current && target) {
      deck[index] = target;
      deck[swap] = current;
    }
  }

  return deck;
}

export function calculateMemoryScore(moves: number, seconds: number): number {
  return Math.max(100, 1200 - moves * 35 - seconds * 3);
}
