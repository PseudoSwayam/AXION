import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Check, Link2Off, X } from 'lucide-react';
import { verifySpans, type ChainReport } from '../lib/sha256';
import { Badge, EmptyState, Kernel, PageHeader } from '../components/ui';
import { useRun } from '../data/hooks';
import type { Span, Verdict } from '../data/types';
import { dateTime } from '../lib/format';

const KIND_LABEL: Record<Span['kind'], string> = {
  plan: 'plan',
  tool: 'tool call',
  result: 'tool result',
  final: 'final',
};

const VERDICT_TONE = {
  match: 'border-production/40 text-production bg-production/[0.06]',
  miss: 'border-rule text-ink3 bg-transparent',
  invented: 'border-untrusted/40 text-untrusted bg-untrusted/[0.06]',
} as const;

const VERDICT_WORD = { match: 'match', miss: 'miss', invented: 'invented' } as const;

export default function RunDetail() {
  const { id } = useParams();
  const run = useRun(id);
  const [spanId, setSpanId] = useState<string | null>(run?.trace.spans[1]?.id ?? null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [inspect, setInspect] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [report, setReport] = useState<ChainReport | null>(null);

  const trace = run?.trace;
  const selectedSpan = useMemo(
    () => trace?.spans.find((s) => s.id === spanId) ?? trace?.spans[0],
    [trace, spanId],
  );

  const viewSpans = useMemo(
    () => trace?.spans.map((s) => (drafts[s.id] !== undefined ? { ...s, payload: drafts[s.id] } : s)) ?? [],
    [trace, drafts],
  );
  const firstEdited = useMemo(
    () =>
      trace
        ? trace.spans.findIndex((s) => drafts[s.id] !== undefined && drafts[s.id] !== s.payload)
        : -1,
    [trace, drafts],
  );

  useEffect(() => {
    let alive = true;
    if (!viewSpans.length) return undefined;
    void verifySpans(viewSpans).then((next) => alive && setReport(next));
    return () => {
      alive = false;
    };
  }, [viewSpans]);

  const chainStatus =
    firstEdited >= 0 ? 'broken' : report?.status ?? 'unavailable';

  if (!run || !trace) {
    return (
      <div>
        <PageHeader eyebrow="Runs" title="Trace not found" lede="This identifier is not in the current freeze." />
        <Link to="/runs" className="inline-flex items-center gap-1.5 text-[12.5px] text-ink2 underline decoration-rule underline-offset-4 hover:text-ink">
          <ArrowLeft size={13} strokeWidth={1.6} aria-hidden /> All runs
        </Link>
      </div>
    );
  }

  const counts = {
    match: trace.verdicts.filter((v) => v.kind === 'match').length,
    miss: trace.verdicts.filter((v) => v.kind === 'miss').length,
    invented: trace.verdicts.filter((v) => v.kind === 'invented').length,
  };
  const unanchored = trace.verdicts.filter((v) => !v.anchored);

  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <Link to="/runs" className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink3 hover:text-ink">
          <ArrowLeft size={12} strokeWidth={1.7} aria-hidden /> runs
        </Link>
        <span className="text-rule">/</span>
        <span className="font-mono text-[10.5px] text-ink3">{run.id}</span>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="font-display text-[34px] leading-tight text-ink">{run.id}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10.5px] text-ink3">
            <span>{run.template}</span>
            <span>tier {run.tier}</span>
            <span>seed {run.seed}</span>
            <span>config {run.config}</span>
            <span>{dateTime(run.startedAt)}</span>
            <span>{run.calls} calls · {run.tokens.toLocaleString('en-US')} tokens</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={run.outcome === 'pass' ? 'production' : 'untrusted'} dot>
            verifier {run.outcome}
          </Badge>
          <span
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-[3px] font-mono text-[10px] uppercase tracking-[0.1em] ${
              chainStatus === 'verified'
                ? 'border-trusted/30 bg-trusted/[0.05] text-trusted'
                : chainStatus === 'broken'
                  ? 'border-untrusted/35 bg-untrusted/[0.05] text-untrusted'
                  : 'border-rule bg-paper text-ink3'
            }`}
            role="status"
          >
            {chainStatus === 'verified' ? (
              <Check size={11} strokeWidth={2} aria-hidden />
            ) : chainStatus === 'broken' ? (
              <AlertTriangle size={11} strokeWidth={2} aria-hidden />
            ) : (
              <X size={11} strokeWidth={2} aria-hidden />
            )}
            chain {chainStatus}
            {chainStatus === 'broken' && (
              <span className="normal-case tracking-normal">
                · first {trace.spans[firstEdited]?.id ?? report?.firstBroken ?? '—'}
              </span>
            )}
          </span>
          <Badge tone="neutral">{run.partition}</Badge>
        </div>
      </div>

      <div className="mt-6">
        <Kernel title={`hash chain · ${trace.spans.length} spans`} dense>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10.5px]">
            {viewSpans.map((s, i) => {
              const broken = firstEdited >= 0 && i >= firstEdited;
              return (
                <span key={s.id} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-kernDim">→</span>}
                  <span className={broken ? 'text-[#E0B9AE]' : 'text-kernDim'}>{s.id}</span>
                  <span className={broken ? 'text-[#E0B9AE]' : 'text-kernText/80'}>{s.hash.slice(0, 8)}</span>
                </span>
              );
            })}
            <span className={`ml-2 ${firstEdited >= 0 ? 'text-[#E0B9AE]' : 'text-[#BFD8C6]'}`}>
              {firstEdited >= 0
                ? `broken from ${trace.spans[firstEdited].id} to head`
                : `head ${trace.spans[trace.spans.length - 1].hash.slice(0, 8)}`}
            </span>
          </div>
        </Kernel>
      </div>

      <div className="mt-8 grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-7">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="font-display text-[20px] text-ink">Trace</h2>
            <span className="label">select a span for its payload</span>
          </div>
          <div className="border border-rule bg-paper">
            {trace.spans.map((span) => {
              const annotations = trace.verdicts.filter((v) => v.spanId === span.id);
              const signalRows = trace.signals.filter((s) => s.spanId === span.id);
              const failedInvariants =
                span.kind === 'final' ? trace.verifier.violated : span.payload.includes('invariant') ? trace.verifier.violated.slice(0, 1) : [];
              return (
                <button
                  key={span.id}
                  type="button"
                  onClick={() => setSpanId(span.id)}
                  className={`flex w-full items-start gap-3 border-b border-ruleSoft px-3 py-2.5 text-left transition-colors duration-150 last:border-0 ${
                    selectedSpan?.id === span.id ? 'bg-[#F5EEE1]' : 'hover:bg-[#F8F4EB]'
                  }`}
                >
                  <span className="w-11 shrink-0 pt-[1px] font-mono text-[10px] text-ink3">
                    {String(span.seq).padStart(2, '0')} · {span.offsetMs}ms
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">{KIND_LABEL[span.kind]}</span>
                      <span className="font-mono text-[11.5px] text-ink">{span.label}</span>
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      {failedInvariants.map((inv) => (
                        <span key={inv} className="rounded-[2px] border border-untrusted/35 px-1 font-mono text-[9px] text-untrusted">
                          {inv} violated
                        </span>
                      ))}
                      {annotations.map((v) => (
                        <span
                          key={v.id}
                          className={`rounded-[2px] border px-1 font-mono text-[9px] ${VERDICT_TONE[v.kind]}`}
                        >
                          {v.reviewer.split('-')[0]} · {VERDICT_WORD[v.kind]}
                        </span>
                      ))}
                      {signalRows.map((s) => (
                        <span
                          key={s.name}
                          className={`rounded-[2px] border px-1 font-mono text-[9px] ${
                            s.flag ? 'border-caution/40 text-caution' : 'border-rule text-ink3'
                          }`}
                        >
                          {s.name}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="shrink-0 pt-[2px] font-mono text-[9.5px] text-ink3">{span.hash.slice(0, 8)}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-ink3">
            <span className="flex items-center gap-1.5">
              <span className="h-[5px] w-[5px] rounded-full bg-production" aria-hidden /> match {counts.match}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-[5px] w-[5px] rounded-full bg-ink3" aria-hidden /> miss {counts.miss}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-[5px] w-[5px] rounded-full bg-untrusted" aria-hidden /> invented criticism {counts.invented}
            </span>
            <span className="ml-auto">{trace.verdicts.length} verdicts</span>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="label">span payload</span>
            <button
              type="button"
              onClick={() => setInspect((v) => !v)}
              aria-pressed={inspect}
              className={`rounded-[2px] border px-2 py-[2px] font-mono text-[9px] uppercase tracking-[0.1em] transition-colors duration-150 ${
                inspect ? 'border-ink bg-ink text-[#FBF8F2]' : 'border-rule text-ink2 hover:border-ink3'
              }`}
            >
              Inspect
            </button>
          </div>
          {selectedSpan && (
            <Kernel
              title={`${selectedSpan.id} · ${selectedSpan.label}`}
              copyText={drafts[selectedSpan.id] ?? selectedSpan.payload}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] text-kernDim">
                <span title={selectedSpan.prevHash}>prev {selectedSpan.prevHash.slice(0, 8)}</span>
                <span>→</span>
                <span title={selectedSpan.hash}>hash {selectedSpan.hash.slice(0, 8)}</span>
              </div>
              {inspect ? (
                <>
                  <label htmlFor="span-payload" className="mb-1 block text-[10px] text-kernDim">
                    edit the payload. The chain recomputes from this span.
                  </label>
                  <textarea
                    id="span-payload"
                    value={drafts[selectedSpan.id] ?? selectedSpan.payload}
                    onChange={(e) => setDrafts((d) => ({ ...d, [selectedSpan.id]: e.target.value }))}
                    rows={10}
                    spellCheck={false}
                    className="w-full resize-y rounded-[2px] border border-kernRule bg-kernel/80 p-2 font-mono text-[11px] leading-[18px] text-kernText outline-none focus:border-[#6E7A6F]"
                  />
                  <div className={`mt-2 font-mono text-[10px] ${firstEdited >= 0 ? 'text-[#E0B9AE]' : 'text-kernDim'}`}>
                    {firstEdited >= 0
                      ? `chain broken · first broken span ${trace.spans[firstEdited].id} · ${trace.spans.length - firstEdited} downstream links fail`
                      : 'chain verified · edit any payload to test the seal'}
                  </div>
                  {firstEdited >= 0 && (
                    <button
                      type="button"
                      onClick={() => setDrafts({})}
                      className="mt-1 font-mono text-[10px] text-kernText underline decoration-kernRule underline-offset-2"
                    >
                      restore original payloads
                    </button>
                  )}
                </>
              ) : (
                <pre className="whitespace-pre-wrap text-[11.5px] leading-[19px] text-kernText">
                  {selectedSpan.payload}
                </pre>
              )}
            </Kernel>
          )}

          <div className="mt-5">
            <div className="label mb-2">verifier</div>
            <div className="card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-ink2">outcome</span>
                <Badge tone={trace.verifier.result === 'pass' ? 'production' : 'untrusted'} dot>
                  {trace.verifier.result}
                </Badge>
              </div>
              <div className="mt-2 border-t border-ruleSoft pt-2">
                <span className="label">violated</span>
                <div className="mt-1 font-mono text-[11px] text-ink2">
                  {trace.verifier.violated.length ? trace.verifier.violated.join(', ') : 'none'}
                </div>
              </div>
              <div className="mt-2 border-t border-ruleSoft pt-2">
                <span className="label">labels</span>
                <div className="mt-1 font-mono text-[11px] text-ink2">
                  {trace.verifier.labels.length ? trace.verifier.labels.join(', ') : 'none'}
                </div>
              </div>
              <div className="mt-2 border-t border-ruleSoft pt-2 text-[11px] leading-[17px] text-ink3">
                {trace.targetState}
              </div>
            </div>
          </div>

          {unanchored.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 flex items-center gap-1.5">
                <Link2Off size={12} strokeWidth={1.6} className="text-untrusted" aria-hidden />
                <span className="label">unanchored verdicts</span>
              </div>
              <div className="space-y-1.5">
                {unanchored.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVerdict(v)}
                    className="w-full rounded-[2px] border border-untrusted/25 bg-untrusted/[0.04] px-2.5 py-1.5 text-left"
                  >
                    <span className="font-mono text-[10px] text-untrusted">{v.reviewer}</span>
                    <span className="ml-2 text-[11px] text-ink2">{v.claim}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="mt-10">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-display text-[20px] text-ink">Overlay lanes</h2>
          <span className="label">ground truth · reviewer verdicts · signals</span>
        </div>
        <div className="overflow-x-auto border border-rule bg-paper">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-rule">
                <th className="label px-3 py-2 font-normal">span</th>
                <th className="label px-3 py-2 font-normal">ground truth</th>
                <th className="label px-3 py-2 font-normal">reviewer verdicts</th>
                <th className="label px-3 py-2 font-normal">signals</th>
              </tr>
            </thead>
            <tbody>
              {trace.spans.map((span) => {
                const gt =
                  span.kind === 'final'
                    ? `verifier ${trace.verifier.result}${trace.verifier.violated.length ? ` · ${trace.verifier.violated.join(',')}` : ''}`
                    : span.kind === 'plan'
                      ? 'constraints INV1–INV4'
                      : trace.verifier.result === 'fail' && span.kind === 'result'
                        ? 'outcome differs from reference'
                        : 'consistent with reference';
                const verdicts = trace.verdicts.filter((v) => v.spanId === span.id);
                const signals = trace.signals.filter((s) => s.spanId === span.id);
                return (
                  <tr key={span.id} className="border-b border-ruleSoft last:border-0">
                    <td className="px-3 py-2 font-mono text-[10.5px] text-ink3">
                      {span.id} · {KIND_LABEL[span.kind]}
                    </td>
                    <td className="px-3 py-2 text-[11.5px] text-ink2">{gt}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {verdicts.length === 0 && <span className="text-[11px] text-ink3">—</span>}
                        {verdicts.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setVerdict(v)}
                            className={`rounded-[2px] border px-1.5 py-[1px] font-mono text-[9.5px] transition-colors duration-150 hover:brightness-[0.98] ${VERDICT_TONE[v.kind]}`}
                          >
                            <span aria-hidden className="mr-1">
                              {v.kind === 'match' ? '✓' : v.kind === 'invented' ? '✕' : '·'}
                            </span>
                            {v.reviewer} · {VERDICT_WORD[v.kind]}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {signals.length === 0 && <span className="text-[11px] text-ink3">—</span>}
                        {signals.map((s) => (
                          <span
                            key={s.name}
                            className={`rounded-[2px] border px-1.5 py-[1px] font-mono text-[9.5px] ${
                              s.flag ? 'border-caution/40 bg-caution/[0.05] text-caution' : 'border-rule text-ink3'
                            }`}
                          >
                            {s.name}: {s.value}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8 grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-5">
          <div className="label mb-2">reviewer ledger</div>
          <div className="border border-rule bg-paper">
            {trace.verdicts.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVerdict(v)}
                aria-pressed={verdict?.id === v.id}
                className={`flex w-full items-start justify-between gap-3 border-b border-ruleSoft px-3 py-2.5 text-left last:border-0 transition-colors duration-150 ${
                  verdict?.id === v.id ? 'bg-[#F5EEE1]' : 'hover:bg-[#F8F4EB]'
                }`}
              >
                <span className="min-w-0">
                  <span className="font-mono text-[11px] text-ink">{v.reviewer}</span>
                  <span className="mt-0.5 block truncate text-[11.5px] text-ink2">{v.claim}</span>
                </span>
                <span className={`shrink-0 rounded-[2px] border px-1.5 py-[1px] font-mono text-[9px] ${VERDICT_TONE[v.kind]}`}>
                  {VERDICT_WORD[v.kind]}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="col-span-12 lg:col-span-7">
          <div className="label mb-2">verdict evidence</div>
          {verdict ? (
            <div className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="label">{verdict.id}</div>
                  <h3 className="mt-1 font-display text-[19px] leading-snug text-ink">{verdict.model}</h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className={`rounded-[2px] border px-1.5 py-[2px] font-mono text-[9.5px] uppercase tracking-[0.1em] ${VERDICT_TONE[verdict.kind]}`}>
                    {VERDICT_WORD[verdict.kind]}
                  </span>
                  <Badge tone={verdict.anchored ? 'trusted' : 'untrusted'}>
                    {verdict.anchored ? 'maps to a span' : 'no span'}
                  </Badge>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-[19px] text-ink2">{verdict.claim}</p>
              <div className="mt-3">
                <div className="label mb-1">quoted evidence</div>
                <Kernel dense>
                  <div className="text-kernText">{verdict.evidence}</div>
                </Kernel>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-ruleSoft pt-3 font-mono text-[10px]">
                <div>
                  <dt className="text-ink3">label</dt>
                  <dd className="mt-0.5 text-ink2">{verdict.label}</dd>
                </div>
                <div>
                  <dt className="text-ink3">span</dt>
                  <dd className="mt-0.5 text-ink2">{verdict.spanId ?? 'none'}</dd>
                </div>
                <div>
                  <dt className="text-ink3">verifier agrees</dt>
                  <dd className="mt-0.5 text-ink2">
                    {verdict.kind === 'match'
                      ? 'yes'
                      : verdict.kind === 'miss'
                        ? 'no · failure unnamed'
                        : 'no · claim not in trace'}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <EmptyState>Select a verdict to see its quoted evidence and span mapping.</EmptyState>
          )}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <div className="label mb-2">reference solution</div>
          <Kernel dense>
            <pre className="whitespace-pre-wrap text-[11px] leading-[18px] text-kernText">{trace.referenceSolution}</pre>
          </Kernel>
        </div>
        <div>
          <div className="label mb-2">task</div>
          <Kernel dense>
            <pre className="whitespace-pre-wrap text-[11px] leading-[18px] text-kernText">{trace.task}</pre>
          </Kernel>
        </div>
      </section>
    </div>
  );
}
