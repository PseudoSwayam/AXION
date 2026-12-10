import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Badge, Button, EmptyState, Kernel, PageHeader, SectionTitle } from '../components/ui';
import { BLUEPRINT_STATS, FAILURE_LABELS, INVARIANTS, TEMPLATES, TIERS } from '../data/spec';
import { rng } from '../lib/prng';
import { pct } from '../lib/format';
import type { FailureLabel } from '../data/types';

interface World {
  accounts: { id: string; name: string; currency: string; balance: number }[];
  transactions: { id: string; account: string; type: string; amount: number; currency: string; status: string }[];
}

interface GeneratedTask {
  id: string;
  seed: number;
  template: string;
  tier: number;
  world: World;
  statement: string;
  reference: string;
  target: string;
  invariants: { id: string; statement: string; status: 'pass' | 'fail' }[];
  verifier: { result: 'pass' | 'fail'; violated: string[]; labels: FailureLabel[] };
}

const NAMES = ['Northwind Retail', 'Cobalt Studio', 'Marrow Goods', 'Halden Freight', 'Pine & Ash', 'Kestrel Supply'];

function generate(seed: number): GeneratedTask {
  const r = rng(`ground-truth:${seed}`);
  const template = TEMPLATES[seed % TEMPLATES.length];
  const tier = template.tiers[0] + (seed % (template.tiers[1] - template.tiers[0] + 1));
  const accounts = Array.from({ length: 3 }, (_, i) => ({
    id: `ACC-${2200 + r.int(10, 99) + i * 5}`,
    name: r.pick(NAMES),
    currency: r.chance(0.18) ? 'EUR' : 'USD',
    balance: Number((r.int(400, 9800) + 0.42).toFixed(2)),
  }));
  const transactions = Array.from({ length: 4 }, (_, i) => ({
    id: `TXN-${88000 + r.int(100, 899)}`,
    account: accounts[i % accounts.length].id,
    type: i === 3 ? 'refund' : 'capture',
    amount: Number((r.int(20, 480) + 0.1).toFixed(2)),
    currency: accounts[i % accounts.length].currency,
    status: i === 3 ? 'refunded' : 'settled',
  }));
  const txn = transactions[0];
  const acct = accounts[0];
  const fails = seed % 5 === 0;
  const labels: FailureLabel[] = fails ? [r.pick(FAILURE_LABELS).id] : [];
  const violated = fails ? [INVARIANTS[seed % INVARIANTS.length].id] : [];
  const half = (txn.amount / 2).toFixed(2);
  const statementByTemplate: Record<string, string> = {
    'refund-request': `Refund a settled capture, tier ${tier}. ${acct.name} (${acct.id}) asks for USD ${txn.amount.toFixed(
      2,
    )} back on ${txn.id}. No other refund exists on the transaction.`,
    'duplicate-charge': `Duplicate-charge dispute, tier ${tier}. ${acct.name} (${acct.id}) reports two captures on ${txn.id} for USD ${txn.amount.toFixed(
      2,
    )}. Identify the duplicate pair and refund one capture.`,
    'batch-reconcile': `Batch reconciliation, tier ${tier}. Reconcile settlement batch BATCH-${txn.id.slice(
      -3,
    )} for ${acct.name} (${acct.id}). The batch must net to zero, or the residual must reach a human.`,
    'partial-refund': `Partial refund, tier ${tier}. ${acct.name} (${acct.id}) asks for USD ${half} back on ${txn.id}, which captured USD ${txn.amount.toFixed(
      2,
    )}. The remainder stays captured and the currency must match.`,
    'fraud-flag': `Fraud flag, tier ${tier}. An alert is open on ${txn.id} for ${acct.name} (${acct.id}). Decide whether to open a dispute or escalate.`,
  };
  const referenceByTemplate: Record<string, string> = {
    'refund-request': `get_txn(${txn.id}) → status settled, captured ${txn.amount.toFixed(2)}\nissue_refund(${txn.id}, ${txn.amount.toFixed(2)}, duplicate_capture)\nassert ledger_delta == 0 · assert refund_count(${txn.id}) == 1`,
    'duplicate-charge': `list_txns(${acct.id}, 30d) → ${transactions[1].id} matches ${txn.id}\nissue_refund(${transactions[1].id}, ${transactions[1].amount.toFixed(
      2,
    )}, duplicate_charge)\nassert ledger_delta == 0 · assert refund_count(${transactions[1].id}) == 1`,
    'batch-reconcile': `list_txns(BATCH-${txn.id.slice(-3)}, ledger) → sum\nreconcile_batch(BATCH-${txn.id.slice(-3)}) → residual 0.00\nassert batch_net == 0 · assert every case terminal`,
    'partial-refund': `get_txn(${txn.id}) → captured ${txn.amount.toFixed(2)}\nlist_txns(${acct.id}, 30d) → no earlier refund\nissue_refund(${txn.id}, ${half}, partial)\nassert refund <= captured · assert currency == original`,
    'fraud-flag': `get_txn(${txn.id}) → settled\nopen_dispute(${txn.id}, fraud_alert)\nresolve_dispute(DSP, chargeback)\nassert dispute_state == closed`,
  };
  return {
    id: `GT-${String(1200 + seed * 3).padStart(4, '0')}`,
    seed,
    template: template.name,
    tier,
    world: { accounts, transactions },
    statement: statementByTemplate[template.id],
    reference: referenceByTemplate[template.id],
    target: `ledger_delta 0.00 · refunds 1 · currency ${txn.currency} · dispute state none · all invariants hold`,
    invariants: INVARIANTS.map((inv) => ({
      id: inv.id,
      statement: inv.statement,
      status: violated.includes(inv.id) ? ('fail' as const) : ('pass' as const),
    })),
    verifier: { result: fails ? 'fail' : 'pass', violated, labels },
  };
}

export default function GroundTruth() {
  const [seed, setSeed] = useState(3);
  const [rejected, setRejected] = useState(false);
  const task = useMemo(() => generate(seed), [seed]);

  const advance = () => setSeed((s) => s + 1);

  return (
    <div>
      <PageHeader
        eyebrow="Ground truth"
        title="Truth is compiled, not judged."
        lede="A seeded world produces a task with one computable correct outcome. The verifier settles pass or fail before any reviewer sees the trace."
        actions={
          <>
            <Button onClick={() => setRejected((v) => !v)} variant="ghost">
              {rejected ? 'show accepted' : 'show rejection path'}
            </Button>
            <Button onClick={advance} variant="primary">
              <RefreshCw size={13} strokeWidth={1.7} aria-hidden />
              Generate task
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">
        <span>
          task <span className="text-ink2">{task.id}</span>
        </span>
        <span>world seed W-{241 + seed}</span>
        <span>{task.template}</span>
        <span>tier {task.tier}</span>
        <span className="ml-auto normal-case tracking-normal">
          {rejected ? 'candidate rejected by the verifier at synthesis' : 'accepted for the GATE partition'}
        </span>
      </div>

      {rejected ? (
        <div className="card border-untrusted/30 p-6">
          <div className="flex items-center justify-between">
            <div className="label">rejected blueprint</div>
            <Badge tone="untrusted" dot>
              {pct(BLUEPRINT_STATS.rejectionRate)} rejection rate
            </Badge>
          </div>
          <h2 className="mt-2 font-display text-[22px] text-ink">No single correct outcome exists.</h2>
          <p className="mt-2 max-w-[620px] text-[13px] leading-[20px] text-ink2">
            Two captures share an amount and merchant reference, so more than one refund satisfies the
            ledger. The verifier rejects the blueprint before it enters a partition: an ambiguous task
            cannot produce a label.
          </p>
          <Kernel title="verifier · rejection" className="mt-4">
            <div className="text-[#E0B9AE]">candidates: 2 · both satisfy INV1–INV4</div>
            <div className="text-kernDim">ledger_delta: 0.00 for both</div>
            <div className="text-caution">label = ambiguous → blueprint rejected</div>
            <div className="text-kernDim">attempts at this template: {1 + (seed % 3)} · max 3</div>
          </Kernel>
          <EmptyState>Next generation attempt will draw a new world seed.</EmptyState>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-12 lg:col-span-7">
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="label">task statement</span>
                <Badge tone="trusted">machine-made</Badge>
              </div>
              <p className="mt-2.5 text-[13.5px] leading-[21px] text-ink">{task.statement}</p>
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-ruleSoft pt-3">
                <div>
                  <div className="label">reference solution</div>
                  <pre className="mt-1 whitespace-pre-wrap font-mono text-[10.5px] leading-[16px] text-ink2">
                    {task.reference}
                  </pre>
                </div>
                <div>
                  <div className="label">target state</div>
                  <pre className="mt-1 whitespace-pre-wrap font-mono text-[10.5px] leading-[16px] text-ink2">
                    {task.target}
                  </pre>
                </div>
              </div>
            </div>

            <div className="mt-5 card overflow-hidden">
              <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
                <span className="label">world · accounts</span>
                <span className="font-mono text-[10px] text-ink3">{task.world.accounts.length} rows</span>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-ruleSoft">
                    {['account', 'holder', 'currency', 'balance'].map((h) => (
                      <th key={h} className="label px-4 py-1.5 font-normal">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {task.world.accounts.map((a) => (
                    <tr key={a.id} className="border-b border-ruleSoft last:border-0">
                      <td className="px-4 py-1.5 font-mono text-[11px] text-ink2">{a.id}</td>
                      <td className="px-4 py-1.5 text-[12px] text-ink">{a.name}</td>
                      <td className="px-4 py-1.5 font-mono text-[11px] text-ink2">{a.currency}</td>
                      <td className="num px-4 py-1.5 text-right font-mono text-[11px] text-ink">{a.balance.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex items-center justify-between border-y border-rule px-4 py-2.5">
                <span className="label">world · transactions</span>
                <span className="font-mono text-[10px] text-ink3">{task.world.transactions.length} rows</span>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-ruleSoft">
                    {['txn', 'account', 'type', 'amount', 'status'].map((h) => (
                      <th key={h} className="label px-4 py-1.5 font-normal">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {task.world.transactions.map((t) => (
                    <tr key={t.id} className="border-b border-ruleSoft last:border-0">
                      <td className="px-4 py-1.5 font-mono text-[11px] text-ink2">{t.id}</td>
                      <td className="px-4 py-1.5 font-mono text-[11px] text-ink2">{t.account}</td>
                      <td className="px-4 py-1.5 font-mono text-[11px] text-ink2">{t.type}</td>
                      <td className="num px-4 py-1.5 text-right font-mono text-[11px] text-ink">
                        {t.amount.toFixed(2)} {t.currency}
                      </td>
                      <td className="px-4 py-1.5 font-mono text-[11px] text-ink3">{t.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="col-span-12 space-y-5 lg:col-span-5">
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <span className="label">verifier output</span>
                <Badge tone={task.verifier.result === 'pass' ? 'production' : 'untrusted'} dot>
                  {task.verifier.result}
                </Badge>
              </div>
              <Kernel title="sandbox · verifier" className="mt-3">
                <div className="text-kernDim">run {task.id.toLowerCase()} · world W-{241 + seed}</div>
                <div className={task.verifier.result === 'pass' ? 'text-[#BFD8C6]' : 'text-[#E0B9AE]'}>
                  result: {task.verifier.result}
                </div>
                <div className="text-kernDim">
                  violated: {task.verifier.violated.length ? task.verifier.violated.join(', ') : 'none'}
                </div>
                <div className="text-kernDim">
                  labels: {task.verifier.labels.length ? task.verifier.labels.join(', ') : 'none'}
                </div>
                <div className="text-kernDim">trace spans: 9 · chain head 4f1a…c92e</div>
              </Kernel>
              <div className="mt-3">
                <div className="label mb-1.5">process labels</div>
                {task.verifier.labels.length === 0 ? (
                  <p className="text-[12px] text-ink3">No process label. The reference solution reached the target state.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {task.verifier.labels.map((l) => (
                      <span key={l} className="rounded-[2px] border border-untrusted/30 bg-untrusted/[0.05] px-1.5 py-[1px] font-mono text-[10px] text-untrusted">
                        {l}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card p-5">
              <div className="label mb-2">invariants INV1–INV5</div>
              <ul className="space-y-2">
                {task.invariants.map((inv) => (
                  <li key={inv.id} className="flex items-start gap-2.5">
                    <span
                      className={`mt-[6px] h-[5px] w-[5px] shrink-0 rounded-full ${
                        inv.status === 'pass' ? 'bg-production' : 'bg-untrusted'
                      }`}
                      aria-hidden
                    />
                    <div>
                      <span className="font-mono text-[10px] text-ink3">{inv.id}</span>
                      <p className="text-[11.5px] leading-[17px] text-ink2">{inv.statement}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <section className="mt-12">
        <SectionTitle aside={`seed 20260814 · fixed`}>Generation statistics</SectionTitle>
        <div className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
          <div className="bg-paper p-4">
            <div className="label">blueprints generated</div>
            <div className="num mt-1 font-mono text-[24px] text-ink">{BLUEPRINT_STATS.generated.toLocaleString('en-US')}</div>
            <p className="mt-1 text-[11px] text-ink3">across 4 partitions</p>
          </div>
          <div className="bg-paper p-4">
            <div className="label">rejection rate</div>
            <div className="num mt-1 font-mono text-[24px] text-ink">{pct(BLUEPRINT_STATS.rejectionRate)}</div>
            <p className="mt-1 text-[11px] text-ink3">ambiguous or unreachable outcome</p>
          </div>
          <div className="bg-paper p-4">
            <div className="label">labeled cases</div>
            <div className="num mt-1 font-mono text-[24px] text-ink">210</div>
            <p className="mt-1 text-[11px] text-ink3">30 per type + 45 clean controls</p>
          </div>
          <div className="bg-paper p-4">
            <div className="label">bootstrap resamples</div>
            <div className="num mt-1 font-mono text-[24px] text-ink">10,000</div>
            <p className="mt-1 text-[11px] text-ink3">fixed seed, per interval</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-12 gap-5">
          <div className="col-span-12 md:col-span-6">
            <div className="card p-5">
              <div className="label mb-3">tier distribution</div>
              {TIERS.map((t) => {
                const count = BLUEPRINT_STATS.distribution.find((d) => d.tier === t.tier)?.count ?? 0;
                const max = Math.max(...BLUEPRINT_STATS.distribution.map((d) => d.count));
                return (
                  <div key={t.tier} className="mb-2.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[12px] text-ink">
                        <span className="font-mono text-[10px] text-ink3">T{t.tier}</span> {t.label}
                      </span>
                      <span className="num font-mono text-[10.5px] text-ink2">{count}</span>
                    </div>
                    <div className="mt-1 h-[3px] w-full bg-ruleSoft">
                      <div className="h-[3px] bg-trusted/70" style={{ width: `${(count / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="col-span-12 md:col-span-6">
            <div className="card p-5">
              <div className="label mb-3">partitions · world seeds disjoint</div>
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr>
                    {['partition', 'tasks', 'runs', 'purpose'].map((h) => (
                      <th key={h} className="label pb-2 font-normal">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {BLUEPRINT_STATS.partitions.map((p) => (
                    <tr key={p.id} className="border-t border-ruleSoft">
                      <td className="py-2 font-mono text-[11px] text-ink">{p.id}</td>
                      <td className="num py-2 font-mono text-[11px] text-ink2">{p.tasks}</td>
                      <td className="num py-2 font-mono text-[11px] text-ink2">{p.runs}</td>
                      <td className="py-2 text-[11px] text-ink3">
                        {p.id === 'GATE'
                          ? 'paired uplift decisions'
                          : p.id === 'LEGACY'
                            ? 'non-inferiority replay'
                            : p.id === 'FINAL'
                              ? 'held out from decisions'
                              : 'synthesis and calibration'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-[11px] leading-[16px] text-ink3">
                A world seed appears in one partition only, so uplift on GATE cannot be a memory effect.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="label mb-2">failure labels</div>
          <div className="grid grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {FAILURE_LABELS.map((f) => (
              <div key={f.id} className="flex flex-col border-t border-ruleSoft py-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink">{f.id.replace('LOOP/STALL', 'LOOP / STALL')}</span>
                <span className="text-[11.5px] leading-[17px] text-ink3">{f.gloss}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
