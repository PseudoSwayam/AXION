/**
 * SHA-256 helpers. Browser-native crypto only.
 */
export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface ChainSpan {
  seq: number;
  payload: string;
  prevHash: string;
  hash: string;
}

export interface ChainReport {
  status: 'verified' | 'broken' | 'unavailable';
  firstBroken: string | null;
  checked: number;
}

/** Recompute every span hash from its payload and the previous hash. */
export async function sealSpans<T extends ChainSpan>(spans: T[], rootSeed: string): Promise<T[]> {
  let prev = await sha256Hex(rootSeed);
  const out: T[] = [];
  for (const span of spans) {
    const hash = await sha256Hex(`${prev}${span.payload}`);
    out.push({ ...span, prevHash: prev, hash });
    prev = hash;
  }
  return out;
}

/** Verify stored hashes against a fresh recomputation. */
export async function verifySpans<T extends ChainSpan>(spans: T[]): Promise<ChainReport> {
  if (!globalThis.crypto?.subtle) {
    return { status: 'unavailable', firstBroken: null, checked: 0 };
  }
  let prev: string | null = null;
  let firstBroken: string | null = null;
  for (const span of spans) {
    const expectedPrev = prev ?? span.prevHash;
    if (prev !== null && span.prevHash !== prev) {
      firstBroken = firstBroken ?? `s${span.seq}`;
    }
    const hash = await sha256Hex(`${expectedPrev}${span.payload}`);
    if (hash !== span.hash) {
      firstBroken = firstBroken ?? `s${span.seq}`;
    }
    prev = span.hash;
  }
  return {
    status: firstBroken ? 'broken' : 'verified',
    firstBroken,
    checked: spans.length,
  };
}
