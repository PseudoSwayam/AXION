import { Link } from 'react-router-dom';
import { Badge, PageHeader, SectionTitle } from '../components/ui';
import { Projection } from '../components/Projection';
import { useManifest, useResults, useSpend } from '../data/hooks';
import { calls, tokens, usd } from '../lib/format';

export default function Spend() {
  const spend = useSpend();
  const results = useResults();
  const manifest = useManifest();
  const totalTokens = spend.rows.reduce((s, r) => s + r.inputTokens + r.outputTokens, 0);
  const sc6 = results.successCriteria.find((s) => s.id === 'SC6');

  return (
    <div>
      <PageHeader
        eyebrow="Spend & quotas"
        title="What one campaign costs."
        lede="Calls and tokens by model and by role. Quotas are read from the provider accounts at freeze time; per-operation costs use list price, not negotiated rates."
        actions={
          <span className="rounded-[2px] border border-rule px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">
            campaign {usd(spend.campaignTotalUsd)}
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
        <div className="bg-paper p-4">
          <div className="label">model calls</div>
          <div className="num mt-1 font-mono text-[22px] text-ink">{calls(spend.rows.reduce((s, r) => s + r.calls, 0))}</div>
        </div>
        <div className="bg-paper p-4">
          <div className="label">tokens</div>
          <div className="num mt-1 font-mono text-[22px] text-ink">{tokens(totalTokens)}</div>
        </div>
        <div className="bg-paper p-4">
          <div className="label">spend</div>
          <div className="num mt-1 font-mono text-[22px] text-ink">{usd(spend.campaignTotalUsd)}</div>
        </div>
        <div className="bg-paper p-4">
          <div className="label">per verified patch</div>
          <div className="num mt-1 font-mono text-[22px] text-ink">{sc6?.value ?? '—'}</div>
        </div>
      </div>

      <section className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8">
          <SectionTitle aside="list price at freeze">Calls and tokens per model</SectionTitle>
          <div className="overflow-x-auto border border-rule bg-paper">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-rule">
                  {['model', 'role', 'calls', 'input', 'output', 'cost'].map((h) => (
                    <th key={h} className="label px-3 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {spend.rows.map((row) => {
                  const share = row.calls / manifest.calls;
                  return (
                    <tr key={row.model} className="border-b border-ruleSoft last:border-0">
                      <td className="px-3 py-2">
                        <div className="font-mono text-[10.5px] text-ink">{row.model}</div>
                        <div className="mt-1 h-[2px] w-[120px] bg-ruleSoft">
                          <div className="h-[2px] bg-trusted/60" style={{ width: `${share * 220}%` }} />
                        </div>
                      </td>
                      <td className="px-3 py-2 text-[11px] text-ink3">{row.role}</td>
                      <td className="num px-3 py-2 font-mono text-[10.5px] text-ink2">{calls(row.calls)}</td>
                      <td className="num px-3 py-2 font-mono text-[10.5px] text-ink2">{tokens(row.inputTokens)}</td>
                      <td className="num px-3 py-2 font-mono text-[10.5px] text-ink2">{tokens(row.outputTokens)}</td>
                      <td className="num px-3 py-2 text-right font-mono text-[10.5px] text-ink">{usd(row.costUsd)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4">
          <SectionTitle aside="window at freeze">Provider quotas</SectionTitle>
          <div className="card p-5">
            {spend.quotas.map((q) => {
              const pctUsed = Math.min(1, q.used / q.limit);
              return (
                <div key={q.provider} className="mb-4 last:mb-0">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[12px] text-ink">{q.provider}</span>
                    <span className="num font-mono text-[10px] text-ink3">{Math.round(pctUsed * 100)}%</span>
                  </div>
                  <div className="mt-1.5 h-[4px] w-full bg-ruleSoft">
                    <div
                      className={`h-[4px] ${pctUsed > 0.85 ? 'bg-untrusted/70' : pctUsed > 0.65 ? 'bg-caution/70' : 'bg-production/60'}`}
                      style={{ width: `${pctUsed * 100}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[9.5px] text-ink3">
                    <span>{tokens(q.used)} / {tokens(q.limit)}</span>
                    <span>{q.window}</span>
                  </div>
                </div>
              );
            })}
            <p className="mt-4 border-t border-ruleSoft pt-2 text-[11px] leading-[17px] text-ink3">
              A campaign fits inside the NVIDIA and Google quotas. Poolside headroom is 66%; a second
              campaign in the same month would require a limit increase.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle aside="includes rejected candidates">Cost per operation</SectionTitle>
        <div className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
          {spend.perOperation.map((op) => (
            <div key={op.label} className="bg-paper p-4">
              <div className="label">{op.label}</div>
              <div className="num mt-1.5 font-mono text-[22px] text-ink">{usd(op.value)}</div>
              <p className="mt-1 text-[10.5px] leading-[16px] text-ink3">{op.detail}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="caution">SC6 not met · {sc6?.value} against $8.00</Badge>
          <span className="font-mono text-[10px] text-ink3">
            the gap comes from rejected candidates, each of which pays for full gate evaluation
          </span>
          <Link to="/spend#projection" className="font-mono text-[10px] text-ink2 underline decoration-rule underline-offset-2 hover:text-ink">
            scale projection
          </Link>
        </div>
      </section>

      <Projection />
    </div>
  );
}
