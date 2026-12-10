import type { ReactNode } from 'react';

export const AXIS = {
  stroke: '#B7AD9E',
  tick: { fill: '#7A7165', fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace' },
  tickLine: false,
  axisLine: { stroke: '#E4DACB' },
} as const;

export const GRID = { stroke: '#E4DACB', strokeDasharray: '1 4', vertical: false } as const;

export const TOOLTIP_STYLE = {
  background: '#161412',
  border: '1px solid #2A2622',
  borderRadius: 3,
  color: '#E8E0D2',
  fontFamily: 'JetBrains Mono, monospace',
  fontSize: 11,
  padding: '6px 8px',
} as const;

export const SERIES = {
  trusted: '#2F5D8A',
  untrusted: '#A4432F',
  production: '#3E6B4F',
  caution: '#A9822B',
  ink: '#1A1714',
  muted: '#8F8578',
} as const;

export function ChartFrame({
  children,
  height = 240,
  className = '',
}: {
  children: ReactNode;
  height?: number;
  className?: string;
}) {
  return (
    <div className={`w-full ${className}`} style={{ height }} role="img">
      {children}
    </div>
  );
}

export function ChartNote({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-[11.5px] leading-[17px] text-ink3">{children}</p>;
}
