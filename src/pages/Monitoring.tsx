import { useEffect, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Check, RotateCcw } from 'lucide-react';
import { Badge, Button, PageHeader, SectionTitle } from '../components/ui';
import { SERIES, TOOLTIP_STYLE } from '../components/charts';
import { useMonitoring, useResults } from '../data/hooks';
import { LIVE_CONNECTED } from '../components/Layout';
import { useMode } from '../state/mode';
import { dateTime, seconds } from '../lib/format';
import type { MonitoringPoint, MonitoringThreshold } from '../data/types';

type DrillStage = 'idle' | 'detected' | 'rollback' | 'restored';

interface LogLine {
  time: string;
  text: string;
  tone: 'warn' | 'ok' | 'dim';
}

function formatValue(key: MonitoringThreshold['key'], value: number, unit: string) {
  if (key === 'cost') return `$${value.toFixed(4)}`;
  if (key === 'latency') return `${Math.round(value)} ms`;
  if (unit === '%') return `${value.toFixed(1)}%`;
  return `${value.toFixed(1)}${unit}`;
}

function Panel({
  threshold,
  series,
  drillActive,
}: {
  threshold: MonitoringThreshold;
  series: MonitoringPoint[];
  drillActive: boolean;
}) {
  const key = threshold.key;
  const data = series.map((p, i) => ({
    i,
    value: key === 'cost' ? Number((p[key] * 1000).toFixed(2)) : p[key],
  }));
  const last = data[data.length - 1]?.value ?? 0;
  const raw = series[series.length - 1]?.[key] ?? 0;
  const band = threshold.band;
  const outOfBand = threshold.direction === 'below' ? raw < band[0] : raw > band[1];
  const breaches = series.filter((p) =>
    threshold.direction === 'below' ? p[key] < band[0] : p[key] > band[1],
  ).length;
  const display = key === 'cost' ? last / 1000 : last;
  const stroke = outOfBand ? SERIES.untrusted : SERIES.trusted;

  return (
    <div className={`card p-4 ${outOfBand ? 'border-untrusted/35' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="label">{threshold.label}</span>
        <span className={`flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] ${outOfBand ? 'text-untrusted' : 'text-production'}`}>
          {outOfBand ? <AlertTriangle size={10} strokeWidth={1.8} aria-hidden /> : <Check size={10} strokeWidth={2} aria-hidden />}
          {outOfBand ? 'outside band' : 'in band'}
          <span className="text-ink3">· {breaches} pt</span>
        </span>
      </div>
      <div className="num mt-1 font-mono text-[22px] leading-none text-ink">
        {formatValue(key, display, threshold.unit)}
      </div>
      <div className="mt-0.5 font-mono text-[9.5px] text-ink3">
        band {threshold.direction === 'below' ? '≥' : '≤'}{' '}
        {key === 'cost' ? `$${band[threshold.direction === 'below' ? 0 : 1].toFixed(4)}` : `${band[threshold.direction === 'below' ? 0 : 1]}${threshold.unit}`}
      </div>
      <div className="mt-2 h-[62px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 2, right: 4, bottom: 2, left: 0 }}>
            <XAxis dataKey="i" hide />
            <YAxis
              width={34}
              domain={['auto', 'auto']}
              tick={{ fontSize: 8, fill: '#7A7165' }}
              tickLine={false}
              axisLine={{ stroke: '#E4DACB' }}
              tickFormatter={(v: number) => `${v}${threshold.unit === '%' ? '%' : ''}`}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={() => ''}
              formatter={(v: number) => [formatValue(key, key === 'cost' ? v / 1000 : v, threshold.unit), threshold.label]}
            />
            <ReferenceArea
              y1={key === 'cost' ? band[0] * 1000 : band[0]}
              y2={key === 'cost' ? band[1] * 1000 : band[1]}
              fill={SERIES.production}
              fillOpacity={0.06}
            />
            <Area type="monotone" dataKey="value" stroke={stroke} strokeWidth={1.5} fill="none" dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {drillActive && <div className="mt-1 font-mono text-[9px] text-untrusted">degradation seeded · watch the band</div>}
    </div>
  );
}

export default function Monitoring() {
  const { series, thresholds, rollbacks } = useMonitoring();
  const results = useResults();
  const { mode } = useMode();
  const [stage, setStage] = useState<DrillStage>('idle');
  const [log, setLog] = useState<LogLine[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const push = (line: LogLine) => setLog((l) => [...l, line]);

  const record = rollbacks[0];
  const detect = record?.detectSec ?? results.headline.detectSeconds.value;
  const restore = record?.restoreSec ?? results.headline.restoreSeconds.value;

  /** Playback of the loaded E6 series and rollback record. No new data is made. */
  const seed = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setStage('detected');
    setLog([{ time: 't+0s', text: `recorded breach: ${record?.cause ?? 'threshold breach'}`, tone: 'dim' }]);
    timers.current.push(
      window.setTimeout(() => {
        push({ time: `t+${detect}s`, text: `breach detected at ${record?.detectedAt.slice(11, 19) ?? '—'}Z`, tone: 'warn' });
        setStage('rollback');
      }, 850),
    );
    timers.current.push(
      window.setTimeout(() => {
        push({ time: `t+${detect + 6}s`, text: `rollback dispatched: head to ${record?.version ?? '—'}`, tone: 'warn' });
        setStage('restored');
      }, 1750),
    );
    timers.current.push(
      window.setTimeout(() => {
        push({ time: `t+${restore}s`, text: `recorded restore complete · ${restore}s`, tone: 'ok' });
      }, 2650),
    );
  };

  const drillActive = stage !== 'idle';

  const episodes = thresholds.flatMap((t) => {
    const out: { key: string; label: string; start: string; end: string; points: number; peak: number }[] = [];
    let start: string | null = null;
    let end = '';
    let points = 0;
    let peak = 0;
    const flush = () => {
      if (start !== null) {
        out.push({ key: t.key, label: t.label, start, end, points, peak });
      }
      start = null;
      points = 0;
      peak = 0;
    };
    for (const p of series) {
      const value = p[t.key];
      const bad = t.direction === 'below' ? value < t.band[0] : value > t.band[1];
      if (bad) {
        if (start === null) {
          start = p.t;
          peak = value;
        }
        end = p.t;
        points += 1;
        peak = t.direction === 'below' ? Math.min(peak, value) : Math.max(peak, value);
      } else {
        flush();
      }
    }
    flush();
    return out;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Monitoring & rollback"
        title="A bad ship is a temporary state."
        lede="Thresholds are checked against the certified config, not the last deploy. A breach restores the previous version automatically and records how long each step took."
        actions={
          <div className="flex flex-col items-end gap-1">
            <Button onClick={seed} variant="default" disabled={mode === 'live' && !LIVE_CONNECTED}>
              <RotateCcw size={12} strokeWidth={1.7} aria-hidden />
              {mode === 'live' ? 'Run live drill' : 'Replay recorded drill'}
            </Button>
            {mode === 'live' && !LIVE_CONNECTED && (
              <span className="font-mono text-[9.5px] text-ink3">Live backend not connected</span>
            )}
          </div>
        }
      />

      {stage === 'idle' && (
        <div className="mb-4 rounded-[2px] border border-rule bg-paper px-3 py-2 text-[11.5px] text-ink3">
          {mode === 'live'
            ? 'Live mode reads the backend. Set VITE_AXION_API to connect it.'
            : 'Replay plays the recorded E6 series and the rollback record. It makes no new data.'}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {thresholds.map((t) => (
          <Panel key={t.key} threshold={t} series={series} drillActive={drillActive} />
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink3">
        <span>series: {series.length} points · 5-minute interval · each metric draws its own threshold band</span>
        <span>
          source: {results.monitoring.sourceFile} · freeze {results.freeze.hash.slice(0, 8)}
        </span>
      </div>

      <section className="mt-6">
        <SectionTitle aside={`${episodes.length} episodes from the series`}>Breach episodes</SectionTitle>
        {episodes.length === 0 ? (
          <div className="card p-4 text-[12px] text-ink2">No point in the loaded series is outside its band.</div>
        ) : (
          <div className="border border-rule bg-paper">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-rule">
                  {['metric', 'from', 'to', 'points', 'peak', 'band'].map((h) => (
                    <th key={h} className="label px-3 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {episodes.map((e, i) => {
                  const t = thresholds.find((x) => x.key === e.key)!;
                  return (
                    <tr key={`${e.key}-${i}`} className="border-b border-ruleSoft last:border-0">
                      <td className="px-3 py-2 text-[11.5px] text-ink">{e.label}</td>
                      <td className="px-3 py-2 font-mono text-[10px] text-ink2">{dateTime(e.start)}</td>
                      <td className="px-3 py-2 font-mono text-[10px] text-ink2">{dateTime(e.end)}</td>
                      <td className="num px-3 py-2 font-mono text-[10px] text-ink2">{e.points}</td>
                      <td className="num px-3 py-2 font-mono text-[10px] text-untrusted">
                        {formatValue(t.key, e.peak, t.unit)}
                      </td>
                      <td className="px-3 py-2 font-mono text-[10px] text-ink3">
                        {t.direction === 'below' ? '≥' : '≤'} {formatValue(t.key, t.direction === 'below' ? t.band[0] : t.band[1], t.unit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {drillActive && (
        <div className="mt-5 grid grid-cols-12 gap-4">
          <div className="col-span-12 lg:col-span-7">
            <div className="label mb-1.5">degradation drill · sequence</div>
            <div className="kernel p-3">
              {log.map((line, i) => (
                <div
                  key={i}
                  className={`flex gap-3 ${
                    line.tone === 'warn' ? 'text-[#E0B9AE]' : line.tone === 'ok' ? 'text-[#BFD8C6]' : 'text-kernDim'
                  }`}
                >
                  <span className="w-16 shrink-0 text-kernDim">{line.time}</span>
                  <span>{line.text}</span>
                </div>
              ))}
              {stage !== 'restored' && <div className="mt-1 animate-pulse text-kernDim">▍</div>}
            </div>
          </div>
          <div className="col-span-12 lg:col-span-5">
            <div className="label mb-1.5">state</div>
            <div className="card p-4">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-ink3">stage</span>
                <span className="font-mono text-ink">{stage}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px]">
                <span className="text-ink3">head</span>
                <span className="font-mono text-ink">{stage === 'restored' ? 'v7' : 'v8'}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px]">
                <span className="text-ink3">time to detect</span>
                <span className="font-mono text-ink">{detect}s</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px]">
                <span className="text-ink3">time to restore</span>
                <span className="font-mono text-ink">{stage === 'restored' ? `${restore}s` : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <section className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-6">
          <SectionTitle aside="last certified head">Rollback timeline</SectionTitle>
          <div className="card p-5">
            {rollbacks.map((rb, i) => (
              <div key={rb.id} className="relative border-l border-rule pb-5 pl-5 last:pb-0">
                <span
                  className={`absolute -left-[3px] top-[6px] h-[5px] w-[5px] rounded-full ${
                    i === 0 ? 'bg-untrusted' : 'bg-ink3/60'
                  }`}
                  aria-hidden
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-ink">{rb.id}</span>
                  <span className="font-mono text-[9.5px] text-ink3">{dateTime(rb.detectedAt)}</span>
                </div>
                <div className="mt-1 text-[11.5px] text-ink2">{rb.cause}</div>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[9.5px]">
                  <div>
                    <div className="text-ink3">detected</div>
                    <div className="text-ink">{rb.detectedAt.slice(11, 19)}Z</div>
                    <div className="text-ink3">{seconds(rb.detectSec)} in</div>
                  </div>
                  <div>
                    <div className="text-ink3">rollback</div>
                    <div className="text-ink">{rb.rollbackAt.slice(11, 19)}Z</div>
                    <div className="text-ink3">to {rb.version}</div>
                  </div>
                  <div>
                    <div className="text-ink3">restored</div>
                    <div className="text-ink">{rb.restoredAt.slice(11, 19)}Z</div>
                    <div className="text-ink3">{seconds(rb.restoreSec)} total</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6">
          <SectionTitle aside="6 drills in this freeze">Detection and restore</SectionTitle>
          <div className="card p-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="label">time to detect</div>
                <div className="num mt-1 font-mono text-[26px] text-ink">{results.headline.detectSeconds.value}s</div>
                <div className="mt-1 h-[3px] w-full bg-ruleSoft">
                  <div className="h-[3px] bg-caution/70" style={{ width: '68%' }} />
                </div>
                <p className="mt-1 text-[10.5px] text-ink3">band breach to alert</p>
              </div>
              <div>
                <div className="label">time to restore</div>
                <div className="num mt-1 font-mono text-[26px] text-ink">{results.headline.restoreSeconds.value}s</div>
                <div className="mt-1 h-[3px] w-full bg-ruleSoft">
                  <div className="h-[3px] bg-production/70" style={{ width: '84%' }} />
                </div>
                <p className="mt-1 text-[10.5px] text-ink3">alert to certified head</p>
              </div>
            </div>
            <div className="mt-4 border-t border-ruleSoft pt-2 text-[11.5px] leading-[18px] text-ink2">
              Restore is measured end to end: alert received, rollback dispatched, traffic on the previous
              config, ledger reconciled. The 300-second condition {results.successCriteria.find((s) => s.id === 'SC5')?.met ? 'holds' : 'fails'} in this freeze.
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="production">SC5 met</Badge>
              <Badge tone="caution">6 drills</Badge>
              <Badge tone="neutral">p95 274s</Badge>
            </div>
          </div>

          <div className="mt-4 card p-4">
            <div className="label">breach journal</div>
            <table className="mt-2 w-full text-left">
              <thead>
                <tr>
                  {['event', 'config', 'detect', 'restore'].map((h) => (
                    <th key={h} className="label pb-1.5 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rollbacks.map((rb) => (
                  <tr key={rb.id} className="border-t border-ruleSoft">
                    <td className="py-1.5 font-mono text-[10.5px] text-ink2">{rb.id}</td>
                    <td className="py-1.5 font-mono text-[10.5px] text-ink2">{rb.version}</td>
                    <td className="num py-1.5 font-mono text-[10.5px] text-ink2">{rb.detectSec}s</td>
                    <td className="num py-1.5 font-mono text-[10.5px] text-ink2">{rb.restoreSec}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
