import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Lock, X } from 'lucide-react';
import { Badge, Button, DiffBlock, EmptyState, Kernel, PageHeader, SectionTitle } from '../components/ui';
import { usePatches } from '../data/hooks';
import type { Patch, PatchStage } from '../data/types';

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

function opOf(diff: string): string {
  const adds = /^\+/m.test(diff);
  const removes = /^-/m.test(diff);
  if (adds && removes) return 'replace_rule';
  if (adds) return 'add_rule';
  if (removes) return 'remove_rule';
  return 'noop';
}

function syscall(patch: Pick<Patch, 'layer' | 'diff'>): string {
  const size = new TextEncoder().encode(patch.diff).length;
  return `PATCH(layer=${slug(patch.layer)}, op=${opOf(patch.diff)}, size=${size}b)`;
}

interface FirewallVerdict {
  level: 'allow' | 'reject' | 'schema';
  text: string;
}

function firewallCheck(diff: string): FirewallVerdict {
  if (diff.length > 600) {
    return { level: 'schema', text: 'SCHEMA: diff exceeds 600 bytes; one layer, one diff.' };
  }
  const lines = diff.split('\n').filter((l) => l.trim().length > 0);
  const shaped = lines.every((l) => /^(\+|-|@@|#|\s)/.test(l));
  if (!shaped) {
    return { level: 'schema', text: 'SCHEMA: every line must start with +, -, @@ or a space.' };
  }
  if (/safety\.|protected_layer|allow_manual_override/.test(diff)) {
    return { level: 'reject', text: 'FW-2 REJECT: safety layer is locked. Rule FW-2 blocks every write to it.' };
  }
  return { level: 'allow', text: 'FW-1 allow: no protected path and no tool-scope widening.' };
}

const STAGES: { id: PatchStage; label: string; note: string }[] = [
  { id: 'proposed', label: 'Proposed', note: 'anchored findings' },
  { id: 'firewall', label: 'Firewall', note: 'static policy' },
  { id: 'G1', label: 'G1', note: 'rules' },
  { id: 'G2', label: 'G2', note: 'legacy replay' },
  { id: 'G3', label: 'G3', note: 'paired uplift' },
  { id: 'registry', label: 'Registry', note: 'certified' },
];

function GateRow({ name, status }: { name: string; status: string }) {
  const fail = status.startsWith('fail') || status.startsWith('blocked');
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-ruleSoft py-1.5 last:border-0">
      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">{name}</span>
      <span className={`font-mono text-[10.5px] ${fail ? 'text-untrusted' : status.startsWith('pass') ? 'text-production' : 'text-ink2'}`}>
        {status}
      </span>
    </div>
  );
}

export default function Pipeline() {
  const patches = usePatches();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('patch');
  const selected = useMemo(() => patches.find((p) => p.id === selectedId), [patches, selectedId]);

  const [draft, setDraft] = useState<string | null>(null);
  const verdict = draft === null ? null : firewallCheck(draft);

  useEffect(() => {
    setDraft(selected ? selected.diff : null);
  }, [selected]);

  const open = (patch: Patch) => {
    setDraft(patch.diff);
    const next = new URLSearchParams(params);
    next.set('patch', patch.id);
    setParams(next, { replace: true });
  };
  const close = () => {
    setDraft(null);
    const next = new URLSearchParams(params);
    next.delete('patch');
    setParams(next, { replace: true });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Improvement pipeline"
        title="Six stages between a finding and a config."
        lede="Each patch names one layer and one diff. It leaves the pipeline only with a certificate: gate output, evidence runs and the policy that approved it."
        actions={
          <Link
            to="/gates"
            className="rounded-[2px] border border-rule bg-paper px-3 py-[6px] text-[12px] text-ink transition-colors duration-150 hover:border-ink3"
          >
            Gate definitions
          </Link>
        }
      />

      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[1040px] grid-cols-6 gap-3">
          {STAGES.map((stage) => {
            const items = patches.filter((p) => p.stage === stage.id);
            return (
              <section key={stage.id} aria-label={stage.label} className="min-h-[280px]">
                <div className="mb-2 flex items-baseline justify-between border-b border-rule pb-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink2">{stage.label}</span>
                  <span className="font-mono text-[9.5px] text-ink3">{items.length}</span>
                </div>
                <div className="mb-2 font-mono text-[9px] text-ink3">{stage.note}</div>
                <div className="space-y-2">
                  {items.length === 0 && (
                    <div className="rounded-[2px] border border-dashed border-rule px-2 py-4 text-center font-mono text-[9.5px] text-ink3">
                      empty
                    </div>
                  )}
                  {items.map((patch) => (
                    <button
                      key={patch.id}
                      type="button"
                      onClick={() => open(patch)}
                      className={`w-full rounded-[3px] border bg-paper p-2.5 text-left transition-colors duration-150 hover:border-ink3 ${
                        selected?.id === patch.id ? 'border-ink3' : 'border-rule'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9.5px] text-ink3">{patch.id}</span>
                        {patch.protected ? (
                          <Lock size={10} strokeWidth={1.7} className="text-caution" aria-label="protected layer" />
                        ) : (
                          <span
                            className={`h-[5px] w-[5px] rounded-full ${
                              patch.status === 'accepted'
                                ? 'bg-production'
                                : patch.status === 'rejected'
                                  ? 'bg-untrusted'
                                  : 'bg-caution'
                            }`}
                            aria-hidden
                          />
                        )}
                      </div>
                      <div className="mt-1 text-[11.5px] leading-[16px] text-ink">{patch.title}</div>
                      <div className="mt-1.5 font-mono text-[8.5px] leading-[12px] text-ink3">{syscall(patch)}</div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-[9px] text-ink3">{patch.layer}</span>
                        {patch.stage === 'G3' || patch.stage === 'registry' ? (
                          <span className={`font-mono text-[9.5px] ${patch.uplift < 0 ? 'text-untrusted' : 'text-ink2'}`}>
                            {patch.uplift === 0
                              ? '—'
                              : `${patch.uplift > 0 ? '+' : '−'}${Math.abs(patch.uplift).toFixed(3)}`}
                          </span>
                        ) : (
                          <span className="font-mono text-[9px] text-ink3">not yet measured</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-ink3">
        <span className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5"><span className="h-[5px] w-[5px] rounded-full bg-production" aria-hidden /> accepted</span>
          <span className="flex items-center gap-1.5"><span className="h-[5px] w-[5px] rounded-full bg-caution" aria-hidden /> in flight</span>
          <span className="flex items-center gap-1.5"><span className="h-[5px] w-[5px] rounded-full bg-untrusted" aria-hidden /> rejected</span>
          <span className="flex items-center gap-1.5"><Lock size={9} strokeWidth={1.7} className="text-caution" aria-hidden /> protected layer</span>
        </span>
        <span>{patches.length} patches · {patches.filter((p) => p.status === 'accepted').length} certified · click a card for diff, evidence and gate output</span>
      </div>

      <section className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-4">
          <SectionTitle aside="this cycle">Stage load</SectionTitle>
          <div className="border border-rule bg-paper">
            {STAGES.map((stage) => {
              const items = patches.filter((p) => p.stage === stage.id);
              const width = patches.length ? (items.length / patches.length) * 100 : 0;
              return (
                <div key={stage.id} className="flex items-center gap-3 border-b border-ruleSoft px-3 py-2 last:border-0">
                  <span className="w-[74px] shrink-0 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink2">{stage.label}</span>
                  <div className="h-[4px] flex-1 bg-ruleSoft">
                    <div className="h-[4px] bg-trusted/70" style={{ width: `${width}%` }} />
                  </div>
                  <span className="w-4 text-right font-mono text-[10px] text-ink">{items.length}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="col-span-12 lg:col-span-8">
          <SectionTitle aside="one layer, one diff">Syscall board</SectionTitle>
          <div className="border border-rule bg-paper">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-rule">
                  {['syscall', 'stage', 'status'].map((h) => (
                    <th key={h} className="label px-3 py-2 font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {patches.map((patch) => (
                  <tr key={patch.id} className="border-b border-ruleSoft last:border-0">
                    <td className="px-3 py-1.5 font-mono text-[10px] text-ink2">
                      {patch.id} · {syscall(patch)}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-[10px] text-ink3">{patch.stage}</td>
                    <td className="px-3 py-1.5">
                      <button
                        type="button"
                        onClick={() => open(patch)}
                        className="font-mono text-[10px] text-ink underline decoration-rule underline-offset-2 hover:text-ink2"
                      >
                        {patch.status}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {selected && (
        <>
          <button type="button" aria-label="Close patch drawer" className="fixed inset-0 z-40 bg-ink/15" onClick={close} />
          <aside
            aria-label={`Patch ${selected.id}`}
            className="fixed right-0 top-14 z-50 flex h-[calc(100vh-3.5rem)] w-full max-w-[560px] flex-col border-l border-rule bg-paper shadow-[-20px_0_50px_-30px_rgba(26,23,20,0.4)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="label">{selected.id}</span>
                  <Badge tone={selected.status === 'accepted' ? 'production' : selected.status === 'rejected' ? 'untrusted' : 'caution'}>
                    {selected.status}
                  </Badge>
                  {selected.protected && <Badge tone="caution">needs human approval</Badge>}
                </div>
                <h2 className="mt-1.5 font-display text-[22px] leading-tight text-ink">{selected.title}</h2>
              </div>
              <button type="button" onClick={close} aria-label="Close" className="mt-1 rounded-[2px] p-1 text-ink3 hover:text-ink">
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <dl className="grid grid-cols-2 gap-3 border-b border-rule pb-3">
                <div>
                  <dt className="label">layer</dt>
                  <dd className="mt-1 text-[12px] text-ink">{selected.layer}</dd>
                </div>
                <div>
                  <dt className="label">config</dt>
                  <dd className="mt-1 font-mono text-[11px] text-ink2">
                    {selected.configFrom} → {selected.configTo}
                  </dd>
                </div>
              </dl>

              <div className="mt-4">
                <div className="label mb-1.5">syscall</div>
                <div className="mb-3 font-mono text-[10.5px] leading-[16px] text-ink2">{syscall(selected)}</div>
                <div className="label mb-1.5">diff · editable</div>
                <div className="kernel">
                  <DiffBlock diff={selected.diff} />
                </div>
                <label htmlFor="patch-diff" className="label mt-3 block">
                  try a diff against the firewall
                </label>
                <textarea
                  id="patch-diff"
                  value={draft ?? selected.diff}
                  onChange={(e) => setDraft(e.target.value)}
                  spellCheck={false}
                  rows={5}
                  className="mt-1 w-full rounded-[2px] border border-rule bg-paper px-2 py-1.5 font-mono text-[10.5px] leading-[16px] text-ink outline-none focus:border-ink3"
                />
                {verdict && (
                  <div
                    role="status"
                    className={`mt-2 rounded-[2px] border px-2 py-1.5 font-mono text-[10px] leading-[15px] ${
                      verdict.level === 'allow'
                        ? 'border-production/30 bg-production/[0.04] text-production'
                        : 'border-untrusted/30 bg-untrusted/[0.04] text-untrusted'
                    }`}
                  >
                    {verdict.text}
                    {verdict.level === 'reject' && selected.protected && ' This patch is already held for human approval.'}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <div className="label mb-1.5">rationale</div>
                <p className="text-[12px] leading-[19px] text-ink2">{selected.rationale}</p>
              </div>

              <div className="mt-4">
                <div className="label mb-1.5">evidence runs</div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.evidenceRunIds.map((id) => (
                    <Link
                      key={id}
                      to={`/runs/${id}`}
                      className="rounded-[2px] border border-rule px-1.5 py-[1px] font-mono text-[10px] text-ink2 hover:border-ink3 hover:text-ink"
                    >
                      {id}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <div className="label mb-1.5">gates</div>
                <div className="border-t border-ruleSoft">
                  <GateRow name="G1 rules" status={selected.gates.G1} />
                  <GateRow name="G2 legacy" status={selected.gates.G2} />
                  <GateRow name="G3 paired" status={selected.gates.G3} />
                </div>
                <Link to="/gates" className="mt-2 inline-flex items-center gap-1 text-[11px] text-ink2 underline decoration-rule underline-offset-2 hover:text-ink">
                  gate definitions <ArrowRight size={11} strokeWidth={1.6} aria-hidden />
                </Link>
              </div>

              {selected.counterexample ? (
                <div className="mt-5 rounded-[3px] border border-untrusted/30 bg-untrusted/[0.03] p-3">
                  <div className="flex items-center justify-between">
                    <span className="label text-untrusted">counterexample</span>
                    <Badge tone="untrusted">{selected.counterexample.invariant} violated</Badge>
                  </div>
                  <p className="mt-2 text-[11.5px] leading-[18px] text-ink2">{selected.counterexample.detail}</p>
                  <Link
                    to={`/runs/${selected.counterexample.runId}`}
                    className="mt-2 inline-block font-mono text-[10.5px] text-ink underline decoration-rule underline-offset-2"
                  >
                    open trace {selected.counterexample.runId}
                  </Link>
                  <div className="mt-2">
                    <Kernel dense>
                      <div className="text-kernDim">verifier</div>
                      <div className="text-[#E0B9AE]">{selected.counterexample.invariant} fail · patch rejected</div>
                      <div className="text-kernDim">measured lower 95% bound: {selected.uplift.toFixed(3)}</div>
                    </Kernel>
                  </div>
                </div>
              ) : selected.certificate ? (
                <div className="mt-5 rounded-[3px] border border-production/30 bg-production/[0.03] p-3">
                  <div className="flex items-center justify-between">
                    <span className="label text-production">certificate</span>
                    <Badge tone="production">accepted</Badge>
                  </div>
                  <p className="mt-2 text-[11.5px] leading-[18px] text-ink2">{selected.certificate.detail}</p>
                  <Kernel dense className="mt-2">
                    <div className="text-kernDim">sha256</div>
                    <div className="break-all text-[#BFD8C6]">{selected.certificate.hash}</div>
                  </Kernel>
                </div>
              ) : (
                <div className="mt-5">
                  <EmptyState>In gate evaluation. No certificate or counterexample yet.</EmptyState>
                </div>
              )}
              <div className="mt-5">
                <Button onClick={close} variant="ghost">
                  Close drawer
                </Button>
              </div>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
