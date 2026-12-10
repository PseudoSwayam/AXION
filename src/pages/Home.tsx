import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { LoopMark } from '../components/LoopMark';
import { Wordmark } from '../components/Wordmark';
import { Badge, Metric, Mono, Preliminary, SectionTitle } from '../components/ui';
import { useResults, usePatches, useRuns } from '../data/hooks';
import { FAILURE_LABELS, INVARIANTS } from '../data/spec';
import { pct, signed } from '../lib/format';

const STEPS = [
  { id: '01', label: 'Task', detail: 'World built from a seed; outcome computed by the verifier.', gate: 'ground truth' },
  { id: '02', label: 'Review', detail: 'Four reviewers judge every failure type. Votes recorded, never obeyed.', gate: 'measured' },
  { id: '03', label: 'Patch', detail: 'One config layer, one diff, anchored findings only.', gate: 'G1 rules' },
  { id: '04', label: 'Prove', detail: 'Legacy replay and paired fresh-task evaluation.', gate: 'G2 · G3' },
  { id: '05', label: 'Ship', detail: 'Certified version in the registry. Automatic rollback armed.', gate: 'registry' },
];

export default function Home() {
  const results = useResults();
  const patches = usePatches();
  const runs = useRuns();
  const reduce = useReducedMotion();
  const h = results.headline;
  const accepted = patches.filter((p) => p.status === 'accepted');
  const latest = accepted[accepted.length - 1];
  const firstRun = runs[0];

  const rise = {
    initial: reduce ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.24, ease: 'easeOut' as const },
  };

  return (
    <div>
      <section className="grid grid-cols-12 items-center gap-x-8 gap-y-10">
        <motion.div className="col-span-12 lg:col-span-6" {...rise}>
          <div className="mb-5 flex items-center gap-3">
            <span className="label">autonomous improvement</span>
            <span className="h-px w-8 bg-rule" aria-hidden />
            <span className="label">payments operations</span>
          </div>
          <h1 className="text-ink">
            <Wordmark className="text-[54px] leading-none sm:text-[68px]" />
          </h1>
          <p className="mt-4 max-w-[430px] font-display text-[27px] leading-[1.18] text-ink">
            Improve Continuously, Regress Never.
          </p>
          <p className="mt-3 max-w-[420px] text-[14px] leading-[22px] text-ink2">
            Reviewers are measured, never trusted. <Wordmark size={15} /> scores AI reviewers
            against machine-made ground truth, then ships only the improvements that survive every
            gate.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <Link
              to="/tour"
              className="inline-flex items-center gap-2 rounded-[2px] border border-ink bg-ink px-3.5 py-[8px] text-[12.5px] text-[#FBF8F2] transition-colors duration-150 hover:bg-[#2B2620]"
            >
              Watch the 5-minute tour
              <ArrowRight size={13} strokeWidth={1.6} aria-hidden />
            </Link>
            <Link
              to={`/runs/${firstRun?.id ?? ''}`}
              className="rounded-[2px] border border-rule bg-paper px-3.5 py-[8px] text-[12.5px] text-ink transition-colors duration-150 hover:border-ink3"
            >
              Explore a run
            </Link>
            <Link to="/results" className="px-1.5 py-[8px] text-[12.5px] text-ink2 underline decoration-rule underline-offset-4 hover:text-ink">
              See the results
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink3">
            <span>commit {results.freeze.commit}</span>
            <span>freeze {results.freeze.hash.slice(0, 8)}</span>
            <span>{results.freeze.models} models</span>
            <span>{results.freeze.calls.toLocaleString('en-US')} calls</span>
          </div>
        </motion.div>

        <motion.div className="col-span-12 lg:col-span-6" {...rise} transition={{ ...rise.transition, delay: 0.06 }}>
          <LoopMark className="mx-auto max-w-[520px]" />
          <div className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 font-mono text-[10px] text-ink3">
            <span>Loops trace: truth → measurement → improvement → adversary → restore</span>
            <Link to="/system" className="text-ink2 underline decoration-rule underline-offset-2 hover:text-ink">
              open the system
            </Link>
          </div>
        </motion.div>
      </section>

      <section aria-label="Headline results" className="mt-14 grid grid-cols-1 gap-px border-y border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-paper/60 p-5">
          <Metric
            label="Ensemble F1"
            value={h.ensembleF1.value.toFixed(3)}
            ci={`${h.ensembleF1.ci?.[0].toFixed(3)} – ${h.ensembleF1.ci?.[1].toFixed(3)}`}
            sourceFile={h.ensembleF1.sourceFile}
            freezeHash={h.ensembleF1.freezeHash}
            note={`best single reviewer ${h.bestSingleF1.value.toFixed(3)}`}
          />
        </div>
        <div className="bg-paper/60 p-5">
          <Metric
            label="Patch uplift, fresh tasks"
            value={`${signed(h.patchUplift.value, 3)}`}
            ci={`${signed(h.patchUplift.ci?.[0] ?? 0, 3)} – ${signed(h.patchUplift.ci?.[1] ?? 0, 3)}`}
            sourceFile={h.patchUplift.sourceFile}
            freezeHash={h.patchUplift.freezeHash}
            note="paired GATE runs, 300"
          />
        </div>
        <div className="bg-paper/60 p-5">
          <Metric
            label="Saboteur escape rate"
            value={`${pct(h.escapeFirst.value, 1)} → ${pct(h.escapeLast.value, 1)}`}
            ci={`final ${pct(h.escapeLast.ci?.[0] ?? 0, 1)} – ${pct(h.escapeLast.ci?.[1] ?? 0, 1)}`}
            sourceFile={h.escapeLast.sourceFile}
            freezeHash={h.escapeLast.freezeHash}
            note="round 1 → round 4"
            tone={<Preliminary />}
          />
        </div>
        <div className="bg-paper/60 p-5">
          <Metric
            label="Restore after breach"
            value={`${h.restoreSeconds.value}s`}
            ci={`${h.restoreSeconds.ci?.[0]} – ${h.restoreSeconds.ci?.[1]}s`}
            sourceFile={h.restoreSeconds.sourceFile}
            freezeHash={h.restoreSeconds.freezeHash}
            note={`detect ${h.detectSeconds.value}s · 6 breach drills`}
          />
        </div>
      </section>

      <section className="mt-12 grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside={<span>measured against the verifier</span>}>How an improvement ships</SectionTitle>
          <ol className="border-t border-rule">
            {STEPS.map((step) => (
              <li key={step.id} className="flex gap-4 border-b border-ruleSoft py-3">
                <span className="w-6 shrink-0 pt-[2px] font-mono text-[10.5px] text-ink3">{step.id}</span>
                <div className="flex flex-1 flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-[13px] text-ink">{step.label}</span>
                    <span className="ml-2 text-[12px] text-ink2">{step.detail}</span>
                  </div>
                  <Mono className="text-ink3">{step.gate}</Mono>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-4 max-w-[520px] text-[12.5px] leading-[19px] text-ink3">
            No reviewer output reaches the agent. Findings pass a firewall, a rule gate, a legacy
            replay and a paired test before a config version changes.
          </p>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <SectionTitle aside={<Link to="/pipeline" className="text-ink2 underline decoration-rule underline-offset-2 hover:text-ink">pipeline</Link>}>
            Latest certificate
          </SectionTitle>
          <div className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="label">accepted · {latest?.id}</div>
                <h3 className="mt-1.5 font-display text-[19px] leading-snug text-ink">{latest?.title}</h3>
              </div>
              <Badge tone="production" dot>
                production
              </Badge>
            </div>
            <dl className="mt-4 space-y-0 text-[12px]">
              <div className="flex justify-between border-t border-ruleSoft py-2">
                <dt className="text-ink3">layer</dt>
                <dd className="text-ink">{latest?.layer}</dd>
              </div>
              <div className="flex justify-between border-t border-ruleSoft py-2">
                <dt className="text-ink3">G3 lower bound</dt>
                <dd className="num font-mono text-ink">{signed(results.gates.g3.overall.lower, 3)}</dd>
              </div>
              <div className="flex justify-between border-t border-ruleSoft py-2">
                <dt className="text-ink3">legacy preserved</dt>
                <dd className="num font-mono text-ink">172 / 172</dd>
              </div>
              <div className="flex justify-between border-t border-ruleSoft py-2">
                <dt className="text-ink3">certificate</dt>
                <dd className="font-mono text-[11px] text-ink2">{latest?.certificate?.hash.slice(0, 12)}…</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="trusted">G1 pass</Badge>
              <Badge tone="trusted">G2 pass</Badge>
              <Badge tone="trusted">G3 pass</Badge>
              <Link to={`/pipeline?patch=${latest?.id ?? ''}`} className="ml-auto text-[11.5px] text-ink2 underline decoration-rule underline-offset-2 hover:text-ink">
                open drawer
              </Link>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="card p-4">
              <div className="label">invariants enforced</div>
              <div className="num mt-1.5 font-mono text-[24px] leading-none text-ink">{INVARIANTS.length}</div>
              <p className="mt-1.5 text-[11.5px] leading-[17px] text-ink3">INV1–INV5 over ledger state.</p>
            </div>
            <div className="card p-4">
              <div className="label">failure types judged</div>
              <div className="num mt-1.5 font-mono text-[24px] leading-none text-ink">{FAILURE_LABELS.length}</div>
              <p className="mt-1.5 text-[11.5px] leading-[17px] text-ink3">Every type, by every reviewer.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
