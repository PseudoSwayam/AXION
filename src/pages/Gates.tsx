import { Badge, PageHeader, SectionTitle } from '../components/ui';
import { useGates } from '../data/hooks';
import { RESULTS } from '../data/results';
import { GATE_RULES } from '../data/spec';
import { pct } from '../lib/format';

const TRACK: [number, number] = [-0.05, 0.3];

function toPercent(v: number) {
  return ((v - TRACK[0]) / (TRACK[1] - TRACK[0])) * 100;
}

function RatioRow({ label, value, ci }: { label: string; value: number; ci: [number, number] }) {
  return (
    <div className="border-t border-ruleSoft py-2.5 first:border-0">
      <div className="flex items-baseline justify-between">
        <span className="text-[12px] text-ink">{label}</span>
        <span className="num font-mono text-[11px] text-ink">
          ×{value.toFixed(3)} <span className="text-ink3">[{ci[0].toFixed(3)} – {ci[1].toFixed(3)}]</span>
        </span>
      </div>
      <div className="relative mt-1.5 h-4">
        <div className="absolute inset-x-0 top-1/2 h-px bg-ruleSoft" aria-hidden />
        <div className="absolute left-1/2 top-0 h-4 w-px bg-ink3/40" aria-hidden />
        <div
          className="absolute top-1/2 h-[1.5px] -translate-y-1/2 bg-ink2/50"
          style={{ left: `${Math.max(0, 50 - (1 - ci[0]) * 300)}%`, width: `${Math.abs(ci[1] - ci[0]) * 300}%` }}
          aria-hidden
        />
        <div
          className="absolute top-1/2 h-[6px] w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-trusted"
          style={{ left: `${Math.max(0, Math.min(100, 50 + (value - 1) * 300))}%` }}
          title={`${label} ×${value.toFixed(3)} · 95% CI ${ci[0].toFixed(3)} – ${ci[1].toFixed(3)}`}
          aria-hidden
        />
      </div>
    </div>
  );
}

export default function Gates() {
  const gates = useGates();
  const g3 = gates.g3;

  return (
    <div>
      <PageHeader
        eyebrow="Validation gates · G1 rules · G2 replay · G3 paired"
        title="A gate either proves the patch or stops it."
        lede="G1 is static. G2 replays every task that passed before. G3 measures the paired difference on fresh tasks and reads the lower confidence bound, not the mean."
        actions={
          <span className="rounded-[2px] border border-rule px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">
            freeze {RESULTS.freeze.hash.slice(0, 8)} · n=300
          </span>
        }
      />

      <section className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-8">
          <SectionTitle aside={<span>delta · lower 95% bound · n=300 per row</span>}>G3 paired difference</SectionTitle>
          <div className="card p-5">
            <div className="mb-2 flex justify-between font-mono text-[9px] text-ink3">
              <span>−0.05</span>
              <span>0.00</span>
              <span>0.15 required</span>
              <span>0.30</span>
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute bottom-0 top-0 z-10 w-px bg-ink/20" style={{ left: `${toPercent(0)}%` }} aria-hidden />
              <div
                className="pointer-events-none absolute bottom-0 top-0 z-10 border-l border-dashed border-production/60"
                style={{ left: `${toPercent(g3.deltaLine)}%` }}
                aria-hidden
              />
              {g3.rows.map((row) => {
                const upper = row.delta + (row.delta - row.lower);
                const pass = row.lower > 0;
                return (
                  <div key={row.label} className="grid grid-cols-[170px_1fr_112px] items-center gap-3 border-t border-ruleSoft py-2 first:border-0">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-ink2">
                      {row.label.replace('LOOP/STALL', 'LOOP/STALL')}
                    </span>
                    <div className="relative h-5">
                      <div
                        className="absolute top-1/2 h-[1.5px] -translate-y-1/2 bg-ink2/35"
                        style={{ left: `${toPercent(row.lower)}%`, width: `${toPercent(upper) - toPercent(row.lower)}%` }}
                        aria-hidden
                      />
                      <div
                        className="absolute top-1/2 h-[7px] w-[1.5px] -translate-x-1/2 -translate-y-1/2 bg-ink3"
                        style={{ left: `${toPercent(row.lower)}%` }}
                        title={`lower bound ${row.lower.toFixed(3)}`}
                        aria-hidden
                      />
                      <div
                        className={`absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full ${
                          pass ? 'bg-trusted' : 'bg-caution'
                        }`}
                        style={{ left: `${toPercent(row.delta)}%` }}
                        aria-hidden
                      />
                    </div>
                    <span className="num text-right font-mono text-[10.5px] text-ink">
                      {row.delta >= 0 ? '+' : ''}
                      {row.delta.toFixed(3)} <span className="text-ink3">/ {row.lower.toFixed(3)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-ruleSoft pt-3">
              <span className="text-[11.5px] text-ink2">
                Overall delta <span className="font-mono text-ink">+{g3.overall.delta.toFixed(3)}</span>, lower bound{' '}
                <span className="font-mono text-ink">+{g3.overall.lower.toFixed(3)}</span>. Six of seven labels clear
                zero; UNANCHORED does not, and it does not ship as a claim.
              </span>
              <Badge tone="production" dot>
                overall pass
              </Badge>
            </div>
          </div>
        </div>

        <div className="col-span-12 xl:col-span-4">
          <SectionTitle aside="non-inferiority">G2 legacy replay</SectionTitle>
          <div className="card p-5">
            <div className="flex items-end justify-between">
              <div>
                <div className="label">tasks preserved</div>
                <div className="num mt-1 font-mono text-[30px] leading-none text-ink">
                  {gates.g2.nowPass}
                  <span className="text-[18px] text-ink3"> / {gates.g2.previouslyPass}</span>
                </div>
              </div>
              <Badge tone="production" dot>
                pass
              </Badge>
            </div>
            <div className="mt-3 h-[6px] w-full bg-ruleSoft">
              <div className="h-[6px] bg-production/70" style={{ width: '100%' }} />
            </div>
            <div className="mt-3 flex justify-between font-mono text-[9.5px] text-ink3">
              <span>97.9% lower bound</span>
              <span>98.0% threshold</span>
            </div>
            <dl className="mt-4 border-t border-ruleSoft pt-2 text-[11.5px]">
              <div className="flex justify-between py-1">
                <dt className="text-ink3">divergences</dt>
                <dd className="font-mono text-ink">{gates.g2.divergence}</dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-ink3">covered by fallback</dt>
                <dd className="font-mono text-ink">{gates.g2.fallbackCovered}</dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-ink3">legacy tasks</dt>
                <dd className="font-mono text-ink">{gates.g2.tasks}</dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-ink3">source</dt>
                <dd className="font-mono text-[10px] text-ink2">{gates.g2.sourceFile}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-4 card p-5">
            <div className="label">envelope ratios</div>
            <RatioRow label="Latency, patched vs base" value={g3.latencyRatio.value} ci={g3.latencyRatio.ci} />
            <RatioRow label="Cost per task" value={g3.costRatio.value} ci={g3.costRatio.ci} />
            <p className="mt-2 text-[11px] leading-[17px] text-ink3">
              Thresholds: latency ≤ 1.10, cost ≤ 1.05. Both intervals sit below the bound.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-5">
          <SectionTitle aside="static">G1 rules</SectionTitle>
          <div className="border border-rule bg-paper">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-rule">
                  {['rule', 'evaluated', 'passed', 'rate'].map((h) => (
                    <th key={h} className="label px-3 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {gates.g1.map((row) => (
                  <tr key={row.rule} className="border-b border-ruleSoft last:border-0">
                    <td className="px-3 py-2 font-mono text-[10.5px] text-ink">{row.rule}</td>
                    <td className="num px-3 py-2 font-mono text-[10.5px] text-ink2">{row.evaluated}</td>
                    <td className="num px-3 py-2 font-mono text-[10.5px] text-ink2">{row.passed}</td>
                    <td className="num px-3 py-2 font-mono text-[10.5px] text-ink">
                      {pct(row.passed / row.evaluated, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside="applied to every candidate">Rules and thresholds</SectionTitle>
          <div className="border-t border-rule">
            {GATE_RULES.map((rule) => (
              <div key={rule.id} className="flex items-start gap-3 border-b border-ruleSoft py-2.5">
                <span className="w-10 shrink-0 pt-[2px] font-mono text-[9.5px] text-ink3">{rule.id}</span>
                <div>
                  <div className="text-[12px] text-ink">{rule.rule}</div>
                  <div className="text-[11px] leading-[17px] text-ink3">{rule.detail}</div>
                </div>
                <span className="ml-auto shrink-0 pt-[2px] font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink3">
                  {rule.gate}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8 card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="label">also shown in the patch drawer</div>
            <p className="mt-1 max-w-[620px] text-[11.5px] leading-[18px] text-ink2">
              A rejected patch shows the counterexample trace with the failing invariant highlighted. An
              accepted patch shows its certificate hash, bound and approver policy.
            </p>
          </div>
          <span className="font-mono text-[10px] text-ink3">/pipeline?patch=P-0191</span>
        </div>
      </section>
    </div>
  );
}
