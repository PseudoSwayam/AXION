/** Seeded pseudo-random generator. Deterministic across sessions and clients. */

export function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i += 1) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rng = {
  next: () => number;
  int: (min: number, max: number) => number;
  pick: <T>(items: readonly T[]) => T;
  chance: (p: number) => boolean;
  shuffle: <T>(items: readonly T[]) => T[];
  hex: (length: number) => string;
};

export function rng(seed: string): Rng {
  const next = mulberry32(xmur3(seed)());
  const int = (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min;
  return {
    next,
    int,
    pick: <T,>(items: readonly T[]) => items[Math.floor(next() * items.length)] as T,
    chance: (p: number) => next() < p,
    shuffle: <T,>(items: readonly T[]) => {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const a = copy[i];
        const b = copy[j];
        copy[i] = b;
        copy[j] = a;
      }
      return copy;
    },
    hex: (length: number) => {
      let out = '';
      while (out.length < length) out += Math.floor(next() * 16).toString(16);
      return out.slice(0, length);
    },
  };
}

/** Deterministic SHA-256-shaped hash for chained records. */
const HEX = '0123456789abcdef';
export function chainHash(input: string): string {
  const r = mulberry32(xmur3(input)());
  let out = '';
  for (let i = 0; i < 64; i += 1) out += HEX[Math.floor(r() * 16)];
  return out;
}
