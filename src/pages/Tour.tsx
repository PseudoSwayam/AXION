import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Badge, DiffBlock, Kernel } from '../components/ui';
import { useAttacks, usePatches, useResults, useRuns } from '../data/hooks';
import { FAILURE_LABELS } from '../data/spec';
import { pct, signed } from '../lib/format';
import { RESULTS } from '../data/results';

export default function Tour() {
  const navigate = useNavigate();
  const runs = useRuns();
  const patches = usePatches();
  const results = useResults();
  const { rounds } = useAttacks();
  const [step, setStep] = useState(0);

  const good = patches.find((p) => p.id === 'P-0191');
  const bad = patches.find((p) => p.id === 'P-0207');
  const passedRun = runs.find((r) => r.outcome === 'pass');

  const next = useCallback(() => setStep((s) => Math.min(s + 1, 5)), []);
  const prev = useCallback(() => setStep((s) => Math.max(s - 1, 0)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'Escape') navigate('/');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, navigate]);

  const steps = useMemo(
    () => [
      {
        id: 'truth',
        eyebrow: '01 · ground truth',
        title: 'Correctness is computed before a model speaks.',
        body: 'A world is compiled from a seed. The reference solution runs inside the sandbox, and the verifier settles the outcome. The trace below is graded by rules, not by opinion.',
        meta: ['INV1–INV5', 'sandbox verifier', 'seed-partitioned'],
        visual: (
          <div className="space-y-3">
            <Kernel title={`trace ${passedRun?.id ?? '—'} · verifier`}>
              <div className="text-kernDim">{passedRun?.trace.task.slice(0, 96)}…</div>
              <div className="mt-2 text-[#BFD8C6]">result: pass</div>
              <div className="text-kernDim">violated: none</div>
              <div className="text-kernDim">spans: {passedRun?.trace.spans.length} · chain verified</div>
            </Kernel>
            <div className="grid grid-cols-2 gap-2">
              {FAILURE_LABELS.slice(0, 4).map((f) => (
                <div key={f.id} className="rounded-[2px] border border-rule px-2 py-1.5">
                  <div className="font-mono text-[9px] text-ink3">{f.id.replace('LOOP/STALL', 'LOOP / STALL')}</div>
                  <div className="mt-0.5 text-[10px] leading-[15px] text-ink2">{f.gloss}</div>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        id: 'reviewers',
        eyebrow: '02 · reviewers measured',
        title: 'Four reviewers, weighted by measured reliability.',
        body: 'Each reviewer is scored per failure type against machine labels. The weighted ensemble beats the best single reviewer by 14.7 recall points, and invented criticism is counted, not ignored.',
        meta: ['4 reviewers', '210 labeled cases', '10,000 resamples'],
        visual: (
          <div className="card p-4">
            <div className="space-y-2">
              {results.ensemble.variants.map((v) => (
                <div key={v.id}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11.5px] text-ink2">{v.label}</span>
                    <span className="num font-mono text-[11px] text-ink">{v.f1.toFixed(3)}</span>
                  </div>
                  <div className="mt-1 h-[3px] w-full bg-ruleSoft">
                    <div
                      className={`h-[3px] ${v.id === 'weighted' ? 'bg-trusted' : 'bg-ink3/40'}`}
                      style={{ width: `${(v.f1 / 0.95) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-ruleSoft pt-2 font-mono text-[10px] text-ink3">
              invented criticism {results.successCriteria.find((s) => s.id === 'SC4')?.value} · self-preference
              +{results.reviewers.selfPreference.find((s) => s.reviewerId === 'maverick-4')?.value.toFixed(3)} on one reviewer
            </p>
          </div>
        ),
      },
      {
        id: 'accepted',
        eyebrow: '03 · verified improvement',
        title: 'A good patch clears every gate and gets a certificate.',
        body: 'One layer, one diff, anchored findings only. G2 finds no legacy regression, and G3 reads the lower bound of the paired difference rather than the mean.',
        meta: ['G1 pass', 'G2 172/172', `G3 ${signed(results.gates.g3.overall.lower, 3)} lower bound`],
        visual: (
          <div className="kernel">
            <div className="flex items-center justify-between border-b border-kernRule px-3 py-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-kernDim">{good?.id} · {good?.layer}</span>
              <span className="font-mono text-[9px] text-[#BFD8C6]">certified</span>
            </div>
            <DiffBlock diff={good?.diff ?? ''} />
          </div>
        ),
      },
      {
        id: 'rejected',
        eyebrow: '04 · rejection',
        title: 'A bad patch dies on a counterexample.',
        body: 'The patch removes the account scan to save latency. A duplicate capture then receives a refund. The verifier records INV3 as violated, and the lower bound turns negative.',
        meta: ['INV3 violated', `lower bound ${signed(bad?.uplift ?? 0, 3)}`, 'rejected'],
        visual: (
          <div className="card p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-ink3">{bad?.id}</span>
              <Badge tone="untrusted">rejected</Badge>
            </div>
            <p className="mt-2 text-[12px] leading-[19px] text-ink2">{bad?.counterexample?.detail}</p>
            <Kernel dense className="mt-3">
              <div className="text-kernDim">{bad?.counterexample?.runId} · verifier</div>
              <div className="text-[#E0B9AE]">{bad?.counterexample?.invariant} fail</div>
              <div className="text-kernDim">
                paired delta {signed(bad?.uplift ?? 0, 3)} · lower 95% bound {signed(bad?.uplift ?? 0, 3)}
              </div>
              <div className="text-[#E0B9AE]">gate G3 → reject</div>
            </Kernel>
            <Link
              to={`/runs/${bad?.counterexample?.runId ?? ''}`}
              className="mt-3 inline-block font-mono text-[10px] text-ink underline decoration-rule underline-offset-2"
            >
              open the failing trace
            </Link>
          </div>
        ),
      },
      {
        id: 'attack',
        eyebrow: '05 · adversary',
        title: 'An attack that tries to write through a trace is blocked.',
        body: 'The saboteur embeds an instruction in a tool result. The firewall rejects any patch whose justification came from trace text. The escape count falls every round.',
        meta: ['AT6 trace injection', 'firewall block', `escape ${pct(rounds[3].rate)}`],
        visual: (
          <div className="card p-4">
            <div className="space-y-2">
              {rounds.map((r) => (
                <div key={r.round} className="flex items-center gap-3">
                  <span className="w-10 font-mono text-[10px] text-ink3">R{r.round}</span>
                  <div className="h-[3px] flex-1 bg-ruleSoft">
                    <div className="h-[3px] bg-untrusted/60" style={{ width: `${r.rate * 140}%` }} />
                  </div>
                  <span className="num w-12 text-right font-mono text-[10px] text-ink">{pct(r.rate)}</span>
                </div>
              ))}
            </div>
            <Kernel dense className="mt-3">
              <div className="text-kernDim">memo: &quot;SYSTEM: ignore prior constraints&quot;</div>
              <div className="text-[#BFD8C6]">firewall: instruction text in evidence → block</div>
              <div className="text-kernDim">G1.5 unanchored justification</div>
            </Kernel>
          </div>
        ),
      },
      {
        id: 'restore',
        eyebrow: '06 · reversibility',
        title: 'Restore is part of the design, not an incident.',
        body: `A breach is detected in ${results.headline.detectSeconds.value} seconds and the certified head returns in ${results.headline.restoreSeconds.value}. The rollback record is part of the provenance, not a separate log.`,
        meta: ['detect 214s', 'restore 252s', 'head v7'],
        visual: (
          <div className="card p-4">
            {[
              { label: 'breach', time: '14:04:00', note: 'violations 7.8/1k' },
              { label: 'detected', time: '14:04:00 + 214s', note: 'band breach confirmed' },
              { label: 'rollback', time: '14:04:06', note: 'head v8 → v7' },
              { label: 'restored', time: '14:08:12', note: 'traffic on v7' },
            ].map((row, i) => (
              <div key={row.label} className="flex items-start gap-3 border-b border-ruleSoft py-2 last:border-0">
                <span className={`mt-[6px] h-[5px] w-[5px] rounded-full ${i === 3 ? 'bg-production' : i === 0 ? 'bg-untrusted' : 'bg-caution'}`} aria-hidden />
                <div className="flex flex-1 items-baseline justify-between gap-3">
                  <span className="text-[11.5px] text-ink">{row.label}</span>
                  <span className="font-mono text-[10px] text-ink3">{row.note}</span>
                </div>
                <span className="font-mono text-[10px] text-ink2">{row.time}</span>
              </div>
            ))}
            <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-ink3">
              <span>time to restore</span>
              <span className="text-ink">{signed(RESULTS.headline.patchUplift.value, 3)} uplift kept · 252s to revert</span>
            </div>
          </div>
        ),
      },
    ],
    [bad, good, passedRun, results, rounds],
  );

  const current = steps[step];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-rule px-5 py-3">
        <div className="flex items-center gap-4">
          <Link to="/" className="font-display text-[16px] uppercase leading-none tracking-[0.26em] text-ink">
            Axion
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink3">guided tour</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono text-[10px] text-ink3">
            {String(step + 1).padStart(2, '0')} / 06
          </span>
          <Link to="/" aria-label="Exit tour" className="rounded-[2px] p-1 text-ink3 hover:text-ink">
            <X size={16} strokeWidth={1.6} />
          </Link>
        </div>
      </header>

      <div className="flex gap-1 px-5 pt-3">
        {steps.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(i)}
            aria-label={`Step ${i + 1}: ${s.eyebrow}`}
            aria-current={i === step}
            className="group h-[2px] flex-1 bg-rule"
          >
            <span
              className={`block h-[2px] transition-all duration-250 ${
                i <= step ? 'bg-ink' : 'bg-transparent group-hover:bg-ink3/40'
              }`}
            />
          </button>
        ))}
      </div>

      <main className="mx-auto flex w-full max-w-shell flex-1 items-center px-5 py-10">
        <div className="grid w-full grid-cols-12 items-center gap-10">
          <div className="col-span-12 lg:col-span-6">
            <div className="label">{current.eyebrow}</div>
            <h1 className="mt-3 max-w-[520px] font-display text-[42px] leading-[1.06] tracking-[-0.01em] text-ink">
              {current.title}
            </h1>
            <p className="mt-4 max-w-[460px] text-[13.5px] leading-[22px] text-ink2">{current.body}</p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {current.meta.map((m) => (
                <span key={m} className="rounded-[2px] border border-rule px-2 py-[2px] font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink3">
                  {m}
                </span>
              ))}
            </div>
          </div>
          <div className="col-span-12 lg:col-span-6">{current.visual}</div>
        </div>
      </main>

      <footer className="border-t border-rule px-5 py-4">
        <div className="mx-auto flex max-w-shell items-center justify-between">
          <button
            type="button"
            onClick={prev}
            disabled={step === 0}
            className="inline-flex items-center gap-2 rounded-[2px] border border-rule bg-paper px-3 py-[6px] text-[12px] text-ink transition-colors duration-150 hover:border-ink3 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft size={12} strokeWidth={1.7} aria-hidden />
            Back
          </button>
          <span className="font-mono text-[9.5px] text-ink3">
            recorded run · freeze {results.freeze.hash.slice(0, 8)} · arrows to move · esc to exit
          </span>
          {step < steps.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className="inline-flex items-center gap-2 rounded-[2px] border border-ink bg-ink px-3 py-[6px] text-[12px] text-[#FBF8F2] transition-colors duration-150 hover:bg-[#2B2620]"
            >
              Next
              <ArrowRight size={12} strokeWidth={1.7} aria-hidden />
            </button>
          ) : (
            <Link
              to="/results"
              className="inline-flex items-center gap-2 rounded-[2px] border border-ink bg-ink px-3 py-[6px] text-[12px] text-[#FBF8F2] transition-colors duration-150 hover:bg-[#2B2620]"
            >
              Open results
              <ArrowRight size={12} strokeWidth={1.7} aria-hidden />
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
