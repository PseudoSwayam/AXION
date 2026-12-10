import type { ReactNode } from 'react';
import { Check, Copy, Minus } from 'lucide-react';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow?: string;
  title: string;
  lede?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-[720px]">
        {eyebrow && <div className="label mb-3">{eyebrow}</div>}
        <h1 className="font-display text-[38px] leading-[1.08] tracking-[-0.01em] text-ink">{title}</h1>
        {lede && <p className="mt-3 max-w-[620px] text-[14.5px] leading-[23px] text-ink2">{lede}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({
  children,
  aside,
  className = '',
}: {
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-4 flex items-baseline justify-between gap-4 ${className}`}>
      <h2 className="font-display text-[21px] leading-tight text-ink">{children}</h2>
      {aside && <div className="label flex items-center gap-3">{aside}</div>}
    </div>
  );
}

const ZONE_STYLES = {
  trusted: 'border-trusted/30 text-trusted bg-trusted/[0.055]',
  untrusted: 'border-untrusted/30 text-untrusted bg-untrusted/[0.055]',
  production: 'border-production/30 text-production bg-production/[0.055]',
  caution: 'border-caution/35 text-caution bg-caution/[0.06]',
  neutral: 'border-rule text-ink2 bg-transparent',
} as const;

export type Tone = keyof typeof ZONE_STYLES;

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  className = '',
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border px-1.5 py-[2px] font-mono text-[10px] uppercase tracking-[0.12em] ${ZONE_STYLES[tone]} ${className}`}
    >
      {dot && <span className="h-[5px] w-[5px] rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function Preliminary() {
  return (
    <span
      className="inline-flex items-center rounded-[2px] border border-rule px-1.5 py-[1px] font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink3"
      title="n below 50; interval is wide"
    >
      preliminary
    </span>
  );
}

export function StatusMark({ met, children }: { met: boolean; children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink2">
      {met ? (
        <Check size={13} strokeWidth={1.6} className="text-production" aria-hidden />
      ) : (
        <Minus size={13} strokeWidth={1.6} className="text-ink3" aria-hidden />
      )}
      <span className={met ? 'text-ink' : 'text-ink2'}>{children ?? (met ? 'met' : 'not met')}</span>
    </span>
  );
}

export function Metric({
  label,
  value,
  ci,
  sourceFile,
  freezeHash,
  note,
  size = 'md',
  tone,
}: {
  label: string;
  value: string;
  ci?: string;
  sourceFile: string;
  freezeHash: string;
  note?: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: ReactNode;
}) {
  const sizes = {
    sm: 'text-[22px]',
    md: 'text-[30px]',
    lg: 'text-[42px]',
  };
  return (
    <div className="group relative">
      <div className="flex items-center justify-between gap-2">
        <div className="label">{label}</div>
        {tone}
      </div>
      <div className={`num mt-2 font-mono ${sizes[size]} leading-none tracking-[-0.02em] text-ink`}>{value}</div>
      {ci && <div className="num mt-2 font-mono text-[11.5px] text-ink3">95% CI {ci}</div>}
      {note && <div className="mt-1 text-[12px] leading-[18px] text-ink3">{note}</div>}
      <div
        role="tooltip"
        className="pointer-events-none absolute -top-2 left-0 z-30 w-max max-w-[300px] -translate-y-full rounded-[3px] border border-kernRule bg-kernel px-2.5 py-1.5 font-mono text-[10.5px] leading-[16px] text-kernText opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        source: {sourceFile} · freeze {freezeHash}
      </div>
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        });
      }}
      className="inline-flex items-center gap-1.5 rounded-[2px] border border-kernRule px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-kernDim transition-colors duration-150 hover:border-kernDim hover:text-kernText"
      aria-label={`${label}: ${text.slice(0, 24)}`}
    >
      {copied ? <Check size={11} strokeWidth={1.8} /> : <Copy size={11} strokeWidth={1.6} />}
      {copied ? 'copied' : label}
    </button>
  );
}

export function Kernel({
  title,
  children,
  copyText,
  className = '',
  dense = false,
}: {
  title?: string;
  children: ReactNode;
  copyText?: string;
  className?: string;
  dense?: boolean;
}) {
  return (
    <div className={`kernel overflow-hidden ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-kernRule px-3 py-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-kernDim">{title}</span>
          {copyText && <CopyButton text={copyText} />}
        </div>
      )}
      <div className={`overflow-x-auto ${dense ? 'px-3 py-2' : 'p-3'} font-mono text-[12.5px] leading-[20px]`}>
        {children}
      </div>
    </div>
  );
}

export function DiffBlock({ diff, animate = false }: { diff: string; animate?: boolean }) {
  const reduce = useReducedMotion();
  const stagger = animate && !reduce;
  return (
    <pre className="overflow-x-auto p-3 font-mono text-[12px] leading-[19px]">
      {diff.split('\n').map((line, i) => {
        const added = line.startsWith('+');
        const removed = line.startsWith('-');
        return (
          <motion.div
            key={i}
            initial={stagger ? { opacity: 0, x: -4 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, delay: stagger ? i * 0.05 : 0, ease: 'easeOut' }}
            className={
              added
                ? 'bg-production/15 pl-2 text-[#BFD8C6]'
                : removed
                  ? 'bg-untrusted/15 pl-2 text-[#E0B9AE]'
                  : line.startsWith('@@')
                    ? 'pl-2 text-caution'
                    : 'pl-2 text-kernDim'
            }
          >
            {line || ' '}
          </motion.div>
        );
      })}
    </pre>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[3px] border border-dashed border-rule px-6 py-10 text-center text-[13px] text-ink3">
      {children}
    </div>
  );
}

export function KeyValue({ k, v, mono = false }: { k: string; v: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-ruleSoft py-2 last:border-0">
      <dt className="text-[12px] text-ink3">{k}</dt>
      <dd className={`text-right text-[12.5px] text-ink ${mono ? 'font-mono text-[11.5px]' : ''}`}>{v}</dd>
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-[3px] border border-rule bg-paper p-[2px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-[2px] px-2.5 py-[3px] font-mono text-[10.5px] uppercase tracking-[0.1em] transition-colors duration-150 ${
            value === o.value ? 'bg-ink text-[#FBF8F2]' : 'text-ink2 hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = 'default',
  type = 'button',
  className = '',
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'ghost';
  type?: 'button' | 'submit';
  className?: string;
  disabled?: boolean;
}) {
  const styles =
    variant === 'primary'
      ? 'bg-ink text-[#FBF8F2] border-ink hover:bg-[#2B2620]'
      : variant === 'ghost'
        ? 'border-transparent text-ink2 hover:text-ink'
        : 'border-rule bg-paper text-ink hover:border-ink3';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-[2px] border px-3.5 py-[7px] text-[12.5px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function Mono({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-mono text-[11.5px] tracking-[-0.01em] ${className}`}>{children}</span>;
}
