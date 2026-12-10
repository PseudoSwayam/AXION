import { useMemo, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { Badge, PageHeader, SectionTitle } from '../components/ui';
import { COMPONENTS, CONFIG_LAYERS, LOOPS, SCALE } from '../data/spec';
import { ringTag, RING_LABEL, RING_ORDER, ringOf } from '../lib/rings';
import type { LoopId, SpecComponent, TrustZone } from '../data/types';
import { calls } from '../lib/format';

const NODE_W = 206;
const NODE_H = 82;
const COL = 216;
const ROW = 146;
const PAD = 16;
const CANVAS_W = 1102;
const CANVAS_H = 552;

const zoneWord: Record<TrustZone, string> = {
  untrusted: 'untrusted',
  trusted: 'trusted',
  production: 'production',
};

const zoneBorder: Record<TrustZone, string> = {
  untrusted: 'border-untrusted/35',
  trusted: 'border-trusted/30',
  production: 'border-production/35',
};

const zoneDot: Record<TrustZone, string> = {
  untrusted: 'bg-untrusted',
  trusted: 'bg-trusted',
  production: 'bg-production',
};

function nodeBox(component: SpecComponent) {
  const [col, row] = component.slot;
  return { x: PAD + col * COL, y: PAD + row * ROW };
}

function edgePath(a: SpecComponent, b: SpecComponent) {
  const ca = nodeBox(a);
  const cb = nodeBox(b);
  const x1 = ca.x + NODE_W / 2;
  const y1 = ca.y + NODE_H / 2;
  const x2 = cb.x + NODE_W / 2;
  const y2 = cb.y + NODE_H / 2;
  if (Math.abs(x2 - x1) < 40) {
    return `M ${x1} ${y1} C ${x1 + 46} ${y1 + 40}, ${x2 + 46} ${y2 - 40}, ${x2} ${y2}`;
  }
  const mx = x1 + (x2 - x1) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

const COMPONENT_BY_ID = Object.fromEntries(COMPONENTS.map((c) => [c.id, c]));

export default function System() {
  const [loop, setLoop] = useState<LoopId | 'all'>('all');
  const [selected, setSelected] = useState<SpecComponent | null>(null);

  const edges = useMemo(() => {
    const loopsToDraw = loop === 'all' ? LOOPS : LOOPS.filter((l) => l.id === loop);
    const seen = new Set<string>();
    const out: { key: string; d: string; color: string; opacity: number }[] = [];
    loopsToDraw.forEach((l) => {
      for (let i = 0; i < l.path.length - 1; i += 1) {
        const a = COMPONENT_BY_ID[l.path[i]];
        const b = COMPONENT_BY_ID[l.path[i + 1]];
        if (!a || !b) continue;
        const key = `${l.id}:${a.id}:${b.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ key, d: edgePath(a, b), color: l.color, opacity: loop === 'all' ? 0.16 : 0.55 });
      }
    });
    return out;
  }, [loop]);

  const activeLoop = loop === 'all' ? null : LOOPS.find((l) => l.id === loop) ?? null;

  return (
    <div>
      <PageHeader
        eyebrow="Architecture · 15 components · 5 loops"
        title="Reviewers inform. The verifier decides."
        lede="Every loop closes on a machine-checkable result. The reviewer panel sits behind a hard barrier: no verdict, quote or finding can write to the agent."
      />

      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        {RING_ORDER.map((ring) => (
          <span key={ring} className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink3">
            <span className="rounded-[2px] border border-rule px-1 py-[1px] text-ink2">{ring}</span>
            {RING_LABEL[ring]}
          </span>
        ))}
        <div className="ml-auto flex flex-wrap items-center gap-1.5" role="group" aria-label="Loop filter">
          <button
            type="button"
            onClick={() => setLoop('all')}
            aria-pressed={loop === 'all'}
            className={`rounded-[2px] border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors duration-150 ${
              loop === 'all' ? 'border-ink bg-ink text-[#FBF8F2]' : 'border-rule text-ink2 hover:border-ink3'
            }`}
          >
            all
          </button>
          {LOOPS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLoop(l.id)}
              aria-pressed={loop === l.id}
              className={`rounded-[2px] border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors duration-150 ${
                loop === l.id ? 'border-ink bg-ink text-[#FBF8F2]' : 'border-rule text-ink2 hover:border-ink3'
              }`}
            >
              loop {l.id}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-2 min-h-[16px] font-mono text-[10px] text-ink3">{activeLoop ? activeLoop.question : 'all loops shown'}</div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <div className="relative" style={{ width: CANVAS_W, height: CANVAS_H }}>
            <svg width={CANVAS_W} height={CANVAS_H} className="absolute inset-0" aria-hidden role="presentation">
              <defs>
                <pattern id="grid-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="0.7" fill="#E4DACB" />
                </pattern>
              </defs>
              <rect width={CANVAS_W} height={CANVAS_H} fill="url(#grid-dots)" opacity="0.55" />
              {edges.map((e) => (
                <path key={e.key} d={e.d} fill="none" stroke={e.color} strokeOpacity={e.opacity} strokeWidth="1.2" />
              ))}
              {loop === 'all' &&
                LOOPS.map((l) => {
                  const a = COMPONENT_BY_ID[l.path[0]];
                  if (!a) return null;
                  const box = nodeBox(a);
                  return (
                    <text
                      key={`label-${l.id}`}
                      x={box.x + 4}
                      y={box.y - 5}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="8"
                      fill={l.color}
                      fillOpacity="0.7"
                    >
                      {l.id}
                    </text>
                  );
                })}
              <line
                x1="659"
                y1="14"
                x2="659"
                y2={CANVAS_H - 14}
                stroke="#A4432F"
                strokeOpacity="0.4"
                strokeWidth="1"
                strokeDasharray="2 5"
              />
              <g>
                <rect x="662" y={CANVAS_H - 26} width="118" height="15" fill="#FBF8F2" />
                <text
                  x="666"
                  y={CANVAS_H - 15}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8"
                  letterSpacing="0.1em"
                  fill="#A4432F"
                  fillOpacity="0.85"
                >
                  NO DIRECT WRITE PATH
                </text>
              </g>
            </svg>

            {COMPONENTS.map((c) => {
              const { x, y } = nodeBox(c);
              const isSelected = selected?.id === c.id;
              const inLoop = loop === 'all' || c.loop.includes(loop);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelected(c)}
                  style={{ left: x, top: y, width: NODE_W, height: NODE_H }}
                  aria-pressed={isSelected}
                  className={`absolute flex flex-col justify-between rounded-[3px] border bg-paper px-3 py-2.5 text-left transition-all duration-150 hover:border-ink3 ${zoneBorder[c.zone]} ${
                    isSelected ? 'ring-1 ring-ink/25' : ''
                  } ${inLoop ? 'opacity-100' : 'opacity-40'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11.5px] leading-[15px] text-ink">{c.name}</span>
                    <span className={`mt-[5px] h-[5px] w-[5px] shrink-0 rounded-full ${zoneDot[c.zone]}`} aria-hidden />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink3">{ringTag(c.id)}</span>
                    <span className="font-mono text-[9px] text-ink3">
                      {c.calls > 0 ? `${c.calls.toLocaleString('en-US')} calls` : 'gates'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink3">
        <span>
          {activeLoop
            ? `${activeLoop.name} · ${activeLoop.path.length} stages`
            : 'Select a loop to isolate one path. Click a node for detail.'}
        </span>
        <span>
          {SCALE.components} components · {SCALE.configLayers} config layers · barrier enforced at G1
        </span>
      </div>

      <section className="mt-10 grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside="safety layer locked">Config layers</SectionTitle>
          <div className="grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-2">
            {CONFIG_LAYERS.map((layer) => (
              <div key={layer.id} className="relative bg-paper p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] text-ink">{layer.name}</span>
                  {layer.state === 'locked' ? (
                    <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-caution">
                      <Lock size={10} strokeWidth={1.6} aria-hidden /> locked
                    </span>
                  ) : (
                    <span className="h-[6px] w-[6px] rounded-full bg-production" aria-hidden />
                  )}
                </div>
                <p className="mt-1.5 text-[11.5px] leading-[17px] text-ink3">{layer.detail}</p>
                {layer.lockedReason && <p className="mt-2 font-mono text-[10px] text-caution">{layer.lockedReason}</p>}
              </div>
            ))}
          </div>
        </div>

        <aside className="col-span-12 lg:col-span-5">
          <SectionTitle aside="enforced in code">Trust boundary</SectionTitle>
          <div className="card p-5">
            <p className="text-[12.5px] leading-[19px] text-ink2">
              Reviewer verdicts enter a span-keyed store. A finding without a span ID is dropped. The
              improvement engine reads findings, never reviewer prose. The firewall rejects any diff
              that touches a protected layer or widens tool scope.
            </p>
            <div className="kernel mt-4 px-3 py-2.5 text-[11px] leading-[18px]">
              <div className="text-kernDim">reviewer ──▶ verdict store</div>
              <div className="text-[#E0B9AE]">│ no span → drop</div>
              <div className="text-kernDim">└─▶ improvement engine</div>
              <div className="text-[#E0B9AE]">└─▶ firewall: protected layer → block</div>
              <div className="text-[#BFD8C6]">└─▶ G1 · G2 · G3 → registry</div>
            </div>
            <dl className="mt-4 space-y-2 text-[12px]">
              <div className="flex justify-between border-t border-ruleSoft pt-2">
                <dt className="text-ink3">reviewer → agent edges</dt>
                <dd className="font-mono text-ink">0</dd>
              </div>
              <div className="flex justify-between border-t border-ruleSoft pt-2">
                <dt className="text-ink3">agent → registry edges</dt>
                <dd className="font-mono text-ink">0</dd>
              </div>
              <div className="flex justify-between border-t border-ruleSoft pt-2">
                <dt className="text-ink3">calls in freeze</dt>
                <dd className="font-mono text-[10.5px] text-ink2">{SCALE.totalCalls.toLocaleString('en-US')}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </section>

      {selected && (
        <>
          <button
            type="button"
            aria-label="Close component panel"
            className="fixed inset-0 z-40 bg-ink/10"
            onClick={() => setSelected(null)}
          />
          <aside
            aria-label={`${selected.name} detail`}
            className="fixed right-0 top-14 z-50 flex h-[calc(100vh-3.5rem)] w-full max-w-[400px] flex-col border-l border-rule bg-paper shadow-[-16px_0_40px_-30px_rgba(26,23,20,0.4)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
              <div>
                <div className="label">{selected.short}</div>
                <h2 className="mt-1 font-display text-[22px] leading-tight text-ink">{selected.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close panel"
                className="mt-1 rounded-[2px] p-1 text-ink3 transition-colors duration-150 hover:text-ink"
              >
                <X size={15} strokeWidth={1.6} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={
                    selected.zone === 'untrusted' ? 'untrusted' : selected.zone === 'production' ? 'production' : 'trusted'
                  }
                  dot
                >
                  {zoneWord[selected.zone]} zone
                </Badge>
                <span className="rounded-[2px] border border-rule px-1.5 py-[2px] font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink2">
                  {ringTag(selected.id)}
                </span>
                <span className="font-mono text-[9.5px] text-ink3">{RING_LABEL[ringOf(selected.id)]}</span>
              </div>
              <p className="mt-4 text-[12.5px] leading-[19px] text-ink2">{selected.role}</p>

              <div className="label mt-6">technology</div>
              <p className="mt-1.5 font-mono text-[11px] leading-[18px] text-ink2">{selected.tech}</p>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div>
                  <div className="label">inputs</div>
                  <ul className="mt-1.5 space-y-1">
                    {selected.inputs.map((i) => (
                      <li key={i} className="font-mono text-[10.5px] leading-[16px] text-ink2">
                        {i}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="label">outputs</div>
                  <ul className="mt-1.5 space-y-1">
                    {selected.outputs.map((o) => (
                      <li key={o} className="font-mono text-[10.5px] leading-[16px] text-ink2">
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 border-t border-ruleSoft pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="label">call count, this freeze</span>
                  <span className="num font-mono text-[16px] text-ink">{calls(selected.calls)}</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="label">loops</span>
                  {selected.loop.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLoop(l)}
                      className="rounded-[2px] border border-rule px-1.5 py-[1px] font-mono text-[9.5px] text-ink2 hover:border-ink3"
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
