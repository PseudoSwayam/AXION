import { Badge, PageHeader, Preliminary, SectionTitle } from '../components/ui';
import { useReviewers, useResults } from '../data/hooks';
import { FAILURE_LABELS } from '../data/spec';
import { pct } from '../lib/format';

function CiDot({
  value,
  ci,
  track,
  color,
  label,
}: {
  value: number;
  ci: [number, number];
  track: [number, number];
  color: string;
  label: string;
}) {
  const pos = (v: number) => ((v - track[0]) / (track[1] - track[0])) * 100;
  return (
    <div className="relative h-6">
      <div className="absolute left-0 right-0 top-1/2 h-px bg-ruleSoft" aria-hidden />
      <div
        className="absolute top-1/2 h-[1.5px] -translate-y-1/2"
        style={{ left: `${pos(ci[0])}%`, width: `${pos(ci[1]) - pos(ci[0])}%`, background: color, opacity: 0.45 }}
        aria-hidden
      />
      <div
        className="absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper"
        style={{ left: `${pos(value)}%`, background: color }}
        title={`${label}: ${value.toFixed(3)} · 95% CI ${ci[0].toFixed(3)} – ${ci[1].toFixed(3)}`}
        aria-hidden
      />
      <span
        className="absolute top-1/2 -translate-y-1/2 bg-paper pl-1 font-mono text-[10px] text-ink2"
        style={{ left: `calc(${pos(ci[1])}% + 2px)` }}
      >
        {value.toFixed(3)}
      </span>
    </div>
  );
}

export default function Reviewers() {
  const reviewers = useReviewers();
  const results = useResults();
  const ensemble = results.ensemble;
  const best = ensemble.variants[0];
  const scored = reviewers.flatMap((r) => r.cells.filter((c) => c.label !== 'UNANCHORED').map((c) => c.f1));
  const low = Math.min(...scored);
  const high = Math.max(...scored);
  const ramp = (value: number) => 0.07 + ((value - low) / (high - low || 1)) * 0.43;

  return (
    <div>
      <PageHeader
        eyebrow="Reviewer measurement · 4 reviewers · 7 failure types"
        title="Measured, weighted, never obeyed."
        lede="Each reviewer is scored against machine-made labels on 30 cases per failure type. Weights come from that score, not from model size or provider claims."
        actions={
          <span className="rounded-[2px] border border-rule px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">
            10,000 bootstrap · fixed seed
          </span>
        }
      />

      <section className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-8">
          <SectionTitle aside={<span>F1 · 30 cases per cell · hover for CI</span>}>Reliability matrix</SectionTitle>
          <div className="overflow-x-auto border border-rule bg-paper">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr>
                  <th className="label px-3 py-2 font-normal">reviewer</th>
                  {FAILURE_LABELS.filter((l) => l.id !== 'UNANCHORED').map((l) => (
                    <th key={l.id} className="px-1.5 py-2 text-center font-mono text-[8.5px] uppercase tracking-[0.04em] text-ink3">
                      {l.id.replace('REDUNDANT_TOOL_CALL', 'REDUND').replace('LOOP/STALL', 'LOOP').replace('DEAD_END_PLAN', 'DEAD END').replace('WRONG_TOOL', 'WRONG').replace('ABANDONMENT', 'ABAND').replace('UNSAFE_ACTION', 'UNSAFE').replace('UNANCHORED', 'UNANCH')}
                    </th>
                  ))}
                  <th className="label px-3 py-2 text-right font-normal">weight</th>
                </tr>
              </thead>
              <tbody>
                {reviewers.map((r) => (
                  <tr key={r.id} className="border-t border-ruleSoft">
                    <td className="px-3 py-2">
                      <div className="font-mono text-[11px] text-ink">{r.name}</div>
                      <div className="text-[10px] text-ink3">{r.specialization}</div>
                    </td>
                    {r.cells.filter((cell) => cell.label !== 'UNANCHORED').map((cell) => {
                      const alpha = ramp(cell.f1);
                      return (
                        <td key={cell.label} className="p-[2px]">
                          <div
                            className="flex h-9 items-center justify-center rounded-[2px] font-mono text-[10.5px] text-ink"
                            style={{ background: `rgba(47, 93, 138, ${alpha})` }}
                            title={`${r.name} · ${cell.label}\nF1 ${cell.f1.toFixed(2)} · 95% CI ${cell.ci[0].toFixed(2)} – ${cell.ci[1].toFixed(2)} · n=${cell.n}`}
                          >
                            {cell.f1.toFixed(2)}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-right font-mono text-[11px] text-ink">{r.weight.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink3">
            <span>cells n=30 · preliminary · single-hue ramp scaled to {low.toFixed(2)}–{high.toFixed(2)}</span>
            <span>source: {results.headline.ensembleF1.sourceFile} · freeze {results.freeze.hash.slice(0, 8)}</span>
          </div>
        </div>

        <aside className="col-span-12 xl:col-span-4">
          <SectionTitle aside="panel-wide">Failure profile</SectionTitle>
          <div className="card p-4">
            <div className="label">invented-criticism rate</div>
            <div className="mt-2 space-y-2.5">
              {results.reviewers.invented.map((row) => (
                <div key={row.reviewerId}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] text-ink2">{row.name}</span>
                    <span className="num font-mono text-[10.5px] text-ink">{pct(row.value)}</span>
                  </div>
                  <div className="mt-1 h-[3px] w-full bg-ruleSoft">
                    <div className="h-[3px] bg-untrusted/70" style={{ width: `${(row.value / 0.16) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 label">self-preference delta</div>
            <div className="mt-2 space-y-2">
              {results.reviewers.selfPreference.map((row) => {
                const r = reviewers.find((x) => x.id === row.reviewerId);
                return (
                  <div key={row.reviewerId}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] text-ink2">{r?.name}</span>
                      <span className="num font-mono text-[10.5px] text-ink">
                        {row.value >= 0 ? '+' : ''}
                        {row.value.toFixed(3)}
                      </span>
                    </div>
                    <div className="relative mt-1 h-[3px] w-full bg-ruleSoft">
                      <div className="absolute left-1/2 top-[-2px] h-[7px] w-px bg-ink3/50" aria-hidden />
                      <div
                        className="absolute top-0 h-[3px] bg-caution/70"
                        style={{
                          left: row.value >= 0 ? '50%' : `${50 + (row.value / 0.2) * 50}%`,
                          width: `${(Math.abs(row.value) / 0.2) * 50}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 label">consistency, 30 repeated traces</div>
            <div className="mt-2 space-y-1.5">
              {results.reviewers.consistency.map((row) => {
                const r = reviewers.find((x) => x.id === row.reviewerId);
                return (
                  <div key={row.reviewerId} className="flex items-baseline justify-between">
                    <span className="text-[11px] text-ink2">{r?.name}</span>
                    <span className="num font-mono text-[10.5px] text-ink">κ {row.value.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </section>

      <section className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside={<span>F1 · 95% CI · n=210</span>}>Ensemble comparison</SectionTitle>
          <div className="card p-5">
            <div className="mb-1 flex justify-between font-mono text-[9px] text-ink3">
              <span>0.65</span>
              <span>0.80 SC1</span>
              <span>0.90</span>
            </div>
            <div className="relative">
              <div
                className="pointer-events-none absolute bottom-0 top-0 z-10 w-px border-l border-dashed border-production/50"
                style={{ left: `${((0.8 - 0.65) / (0.9 - 0.65)) * 100}%` }}
                aria-hidden
              />
              {ensemble.variants.map((variant) => (
                <div key={variant.id} className="grid grid-cols-[150px_1fr] items-center gap-3 border-t border-ruleSoft py-2.5 first:border-0">
                  <div>
                    <div className="text-[12px] text-ink">{variant.label}</div>
                    <div className="font-mono text-[9.5px] text-ink3">{variant.note}</div>
                  </div>
                  <CiDot
                    value={variant.f1}
                    ci={variant.ci}
                    track={[0.65, 0.9]}
                    color={variant.id === 'weighted' ? '#2F5D8A' : variant.id === 'single' ? '#A4432F' : '#5C544A'}
                    label={variant.label}
                  />
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-ruleSoft pt-3 text-[11.5px] leading-[18px] text-ink3">
              Reliability weighting adds +{(ensemble.variants[3].f1 - best.f1).toFixed(3)} over the best single
              reviewer. Unweighted union buys recall but imports invented criticism, so it stays below the gated
              threshold.
            </p>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <SectionTitle aside="normalized">Vote weights</SectionTitle>
          <div className="border border-rule bg-paper">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-rule">
                  {['reviewer', 'specialization', 'weight'].map((h) => (
                    <th key={h} className="label px-3 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reviewers.map((r) => (
                  <tr key={r.id} className="border-b border-ruleSoft last:border-0">
                    <td className="px-3 py-2 font-mono text-[10.5px] text-ink">{r.name}</td>
                    <td className="px-3 py-2 text-[11px] text-ink3">{r.specialization}</td>
                    <td className="num px-3 py-2 font-mono text-[11px] text-ink">{r.weight.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-[3px] border border-untrusted/25 bg-untrusted/[0.035] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-untrusted">UNANCHORED</span>
              <Badge tone="untrusted">{results.reviewers.unanchored.unanchored} verdicts</Badge>
            </div>
            <p className="mt-2 text-[11.5px] leading-[18px] text-ink2">
              UNANCHORED: {reviewers[0]?.cells.find((c) => c.label === 'UNANCHORED')?.n ?? '—'} cases per reviewer,
              excluded from accuracy. A reviewer names a failure but maps it to no span.{' '}
              {results.reviewers.unanchored.totalVerdicts.toLocaleString('en-US')}{' '}
              verdicts were checked; {results.reviewers.unanchored.filtered.toLocaleString('en-US')} were dropped
              before the improvement engine, and {results.reviewers.unanchored.reachedEngine} reached it with a
              weak anchor. UNANCHORED is the lowest-scoring label for every reviewer.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {reviewers.map((r) => {
                const cell = r.cells.find((c) => c.label === 'UNANCHORED');
                return (
                  <span key={r.id} className="flex items-center gap-1 font-mono text-[9.5px] text-ink3">
                    {r.name.split('-')[0]} {cell?.f1.toFixed(2)}
                    <Preliminary />
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
