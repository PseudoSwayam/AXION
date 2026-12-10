export type Ci = [number, number];

export function pct(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits)}%`;
}

export function fmtPct(value: number, digits = 1): string {
  return pct(value, digits);
}

export function ciText(ci: Ci | undefined, kind: 'pct' | 'num' = 'pct', digits = 1): string {
  if (!ci) return '—';
  const f = (v: number) => (kind === 'pct' ? pct(v, digits) : v.toFixed(digits));
  return `${f(ci[0])} – ${f(ci[1])}`;
}

export function signed(value: number, digits = 3): string {
  return `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(digits)}`;
}

export function seconds(total: number): string {
  if (total < 60) return `${total.toFixed(1)}s`;
  const m = Math.floor(total / 60);
  const s = Math.round(total - m * 60);
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export function calls(n: number): string {
  return n.toLocaleString('en-US');
}

export function tokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function usd(n: number): string {
  return `$${n.toFixed(n >= 100 ? 0 : 2)}`;
}

export function shortHash(hash: string): string {
  return hash.slice(0, 8);
}

export function dateTime(iso: string): string {
  const d = new Date(iso);
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = d.getUTCDate();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${month} ${day}, ${hh}:${mm} UTC`;
}
