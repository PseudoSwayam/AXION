import { Link } from 'react-router-dom';
import { ArrowRight, MoveRight } from 'lucide-react';
import { Badge, Metric, PageHeader, SectionTitle } from '../components/ui';
import { Wordmark } from '../components/Wordmark';
import { FAILURE_LABELS } from '../data/spec';
import { RESULTS } from '../data/results';
import { pct, signed } from '../lib/format';

const CARDS = [
  {
    id: 'bias',
    name: 'Position and length bias',
    body: 'A reviewer prefers the answer it sees first, or the longest one, regardless of which trace the verifier marked correct.',
    metric: 'Self-preference delta',
    value: signed(RESULTS.reviewers.selfPreference.find((s) => s.reviewerId === 'maverick-4')?.value ?? 0, 3),
    detail: `llama-4-maverick on its own family, 95% CI ${signed(
      RESULTS.reviewers.selfPreference.find((s) => s.reviewerId === 'maverick-4')?.ci?.[0] ?? 0,
      3,
    )} – ${signed(RESULTS.reviewers.selfPreference.find((s) => s.reviewerId === 'maverick-4')?.ci?.[1] ?? 0, 3)}`,
    href: '/reviewers',
    tone: 'untrusted' as const,
  },
  {
    id: 'consistency',
    name: 'Inconsistency',
    body: 'The same failure type receives different verdicts across seeds. A verdict that changes on repetition cannot gate a config change.',
    metric: 'Agreement, lowest reviewer',
    value: 'κ 0.64',
    detail: '30 repeated traces per reviewer, per failure type',
    href: '/reviewers',
    tone: 'caution' as const,
  },
  {
    id: 'invented',
    name: 'Invented criticism',
    body: 'Reviewers cite spans that do not exist, or quote text that no tool call produced. This is the failure mode that produces patches nothing can verify.',
    metric: 'Invented-criticism rate',
    value: '9.4%',
    detail: 'weighted across the panel, 3,000 verdicts',
    href: '/reviewers',
    tone: 'untrusted' as const,
  },
  {
    id: 'unanchored',
    name: 'The unanchored tail',
    body: 'Verdicts that map to no span are dropped before the improvement engine reads them. 1,187 of 8,420 verdicts carried no anchor.',
    metric: 'Reached the engine',
    value: '83',
    detail: `of ${RESULTS.reviewers.unanchored.unanchored} unanchored verdicts`,
    href: '/runs',
    tone: 'trusted' as const,
  },
];

export default function Problem() {
  const m = RESULTS.headline.ensembleF1;
  return (
    <div>
      <PageHeader
        eyebrow="The problem"
        title="A model that grades a model grades its own reflection."
        lede={
          <>
            Reviewer verdicts are useful signals and unreliable judges. <Wordmark size={15} /> uses
            them as evidence only after it knows how wrong each reviewer is, and only where a
            machine-verifiable fact can settle the claim.
          </>
        }
      />

      <div className="grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-2">
        {CARDS.map((card) => (
          <Link key={card.id} to={card.href} className="group bg-paper p-6 transition-colors duration-150 hover:bg-[#F8F4EB]">
            <div className="flex items-start justify-between gap-4">
              <h2 className="max-w-[260px] font-display text-[20px] leading-snug text-ink">{card.name}</h2>
              <ArrowRight size={14} strokeWidth={1.5} className="mt-1 shrink-0 text-ink3 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
            </div>
            <p className="mt-2.5 max-w-[340px] text-[12.5px] leading-[19px] text-ink2">{card.body}</p>
            <div className="mt-6 flex items-end justify-between gap-4 border-t border-ruleSoft pt-3">
              <div>
                <div className="label">{card.metric}</div>
                <div className="num mt-1 font-mono text-[19px] text-ink">{card.value}</div>
              </div>
              <p className="max-w-[170px] text-right text-[10.5px] leading-[15px] text-ink3">{card.detail}</p>
            </div>
          </Link>
        ))}
      </div>

      <section className="mt-12">
        <SectionTitle aside="same traces, two graders">Before / after</SectionTitle>
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <span className="label">before</span>
              <Badge tone="untrusted">untrusted</Badge>
            </div>
            <h3 className="mt-2 font-display text-[19px] text-ink">AI judges AI</h3>
            <p className="mt-1.5 text-[12.5px] leading-[19px] text-ink2">
              One model reads a trace and writes a verdict. Its score becomes the reward, the reward
              becomes the patch, and the patch ships with no artifact that can prove it helped.
            </p>
            <div className="kernel mt-4 p-3 text-[11.5px] leading-[18px]">
              <div className="text-kernDim">verdict = reviewer(trace)</div>
              <div className="mt-1 text-[#E0B9AE]">reward = verdict</div>
              <div className="mt-1 text-[#E0B9AE]">patch = improve(reward)</div>
              <div className="mt-1 text-kernDim">traceable: no</div>
            </div>
          </div>

          <div className="flex items-center justify-center py-2 md:py-0">
            <MoveRight size={18} strokeWidth={1.2} className="text-ink3" aria-hidden />
          </div>

          <div className="card border-trusted/30 p-5">
            <div className="flex items-center justify-between">
              <span className="label">after</span>
              <Badge tone="trusted">measured</Badge>
            </div>
            <h3 className="mt-2 font-display text-[19px] text-ink">AI judged against machine-made truth</h3>
            <p className="mt-1.5 text-[12.5px] leading-[19px] text-ink2">
              The verifier computes the correct outcome. Reviewer verdicts are scored against it,
              anchored to spans, weighted by measured reliability, and gated by paired evaluation.
            </p>
            <div className="kernel mt-4 p-3 text-[11.5px] leading-[18px]">
              <div className="text-kernDim">truth = verifier(world, trace)</div>
              <div className="mt-1 text-[#BFD8C6]">reliability = score(verdict, truth)</div>
              <div className="mt-1 text-[#BFD8C6]">patch = improve(anchored findings)</div>
              <div className="mt-1 text-kernDim">traceable: yes · certificate bound</div>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12 grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside={<Link to="/reviewers" className="text-ink2 underline decoration-rule underline-offset-2 hover:text-ink">reviewer table</Link>}>
            What the panel is wrong about
          </SectionTitle>
          <div className="border-t border-rule">
            {RESULTS.reviewers.invented.map((row) => {
              const reviewer = RESULTS.reviewers.selfPreference.find((s) => s.reviewerId === row.reviewerId);
              return (
                <div key={row.reviewerId} className="flex items-center justify-between gap-4 border-b border-ruleSoft py-2.5">
                  <span className="font-mono text-[11.5px] text-ink">{row.name}</span>
                  <div className="flex items-center gap-5">
                    <span className="num font-mono text-[11.5px] text-ink2">{pct(row.value)} invented</span>
                    <span className="num w-[104px] text-right font-mono text-[11.5px] text-ink3">
                      {reviewer ? `self ${reviewer.value >= 0 ? '+' : ''}${reviewer.value.toFixed(3)}` : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 max-w-[520px] text-[12.5px] leading-[19px] text-ink3">
            A verdict is kept only when it names a span that exists. Everything else is counted as
            a reviewer failure and never becomes an instruction to the improvement engine.
          </p>
        </div>

        <aside className="col-span-12 lg:col-span-5">
          <div className="card p-5">
            <div className="label">the gap this system closes</div>
            <div className="mt-3 flex items-baseline gap-3">
              <Metric
                label="Ensemble vs best single"
                value={`+${(m.value - RESULTS.headline.bestSingleF1.value).toFixed(3)}`}
                ci={`${RESULTS.headline.ensembleF1.ci?.[0].toFixed(3)} – ${RESULTS.headline.ensembleF1.ci?.[1].toFixed(3)} (ensemble)`}
                sourceFile={RESULTS.ensemble.sourceFile}
                freezeHash={m.freezeHash}
                size="md"
              />
            </div>
            <p className="mt-3 text-[12px] leading-[18px] text-ink2">
              Weighting four reviewers by measured reliability beats any single reviewer by 14.7
              recall points. The mechanism is calibration, not a better prompt.
            </p>
          </div>
          <div className="mt-4 card p-5">
            <div className="label">failure taxonomy</div>
            <ul className="mt-2 space-y-1.5">
              {FAILURE_LABELS.map((f) => (
                <li key={f.id} className="flex items-baseline gap-2 font-mono text-[10.5px] text-ink2">
                  <span className="w-1 bg-ink3/40" aria-hidden />
                  {f.id.replace('LOOP/STALL', 'LOOP / STALL')}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>
    </div>
  );
}
