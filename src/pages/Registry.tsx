import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, PageHeader, SectionTitle } from '../components/ui';
import { AXIS, GRID, SERIES, TOOLTIP_STYLE } from '../components/charts';
import { useDrift, usePatches, useRegistry } from '../data/hooks';
import { dateTime } from '../lib/format';

export default function Registry() {
  const versions = useRegistry();
  const patches = usePatches();
  const drift = useDrift();
  const [selected, setSelected] = useState(versions[versions.length - 1].version);
  const node = versions.find((v) => v.version === selected) ?? versions[0];
  const protectedPatches = patches.filter((p) => p.protected);

  const CODES: Record<string, string> = {
    REDUNDANT_TOOL_CALL: 'RTC',
    'LOOP/STALL': 'LOOP',
    DEAD_END_PLAN: 'DEAD',
    WRONG_TOOL: 'WRONG',
    ABANDONMENT: 'ABAND',
    UNSAFE_ACTION: 'UNSAFE',
  };
  const anchorRow = drift.find((d) => d.label === 'UNANCHORED');
  const driftData = drift
    .filter((d) => d.label !== 'UNANCHORED')
    .map((d) => ({
      label: CODES[d.label] ?? d.label.slice(0, 5),
      full: d.label,
      v0: Number((d.v0 * 100).toFixed(1)),
      current: Number((d.current * 100).toFixed(1)),
    }));

  return (
    <div>
      <PageHeader
        eyebrow="Config registry · hash-chained versions"
        title="Every shipped config carries its proof."
        lede="Versions form a chain from v0. A node holds the certificate that admitted it: gate output, evidence, and the approver policy in force at that time."
        actions={
          <span className="rounded-[2px] border border-rule px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">
            {versions.length} versions · head {versions[versions.length - 1].hash.slice(0, 8)}
          </span>
        }
      />

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-[880px] items-stretch gap-0">
          {versions.map((v, i) => (
            <div key={v.version} className="flex items-center">
              {i > 0 && (
                <div className="flex w-6 items-center justify-center" aria-hidden>
                  <span className="h-px w-3 bg-rule" />
                  <span className="text-[9px] text-ink3">→</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSelected(v.version)}
                aria-pressed={selected === v.version}
                className={`w-[84px] rounded-[3px] border px-2 py-2 text-left transition-colors duration-150 ${
                  selected === v.version
                    ? 'border-ink bg-paper'
                    : v.patchId
                      ? 'border-production/30 bg-paper hover:border-ink3'
                      : 'border-rule bg-paper/70 hover:border-ink3'
                }`}
              >
                <div className="font-mono text-[11px] text-ink">{v.version}</div>
                <div className="mt-1 font-mono text-[8.5px] text-ink3">{v.hash.slice(0, 8)}</div>
                <div className="mt-1 flex items-center gap-1">
                  <span
                    className={`h-[4px] w-[4px] rounded-full ${v.patchId ? 'bg-production' : 'bg-ink3/50'}`}
                    aria-hidden
                  />
                  <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-ink3">
                    {i === 0 ? 'ROOT' : v.patchId ?? '—'}
                  </span>
                </div>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink3">
        <span>v0 root · parent links bind each version to its predecessor</span>
        <span>{protectedPatches.length} patch needs human approval</span>
      </div>

      <section className="mt-8 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-5">
          <SectionTitle aside={node.patchId ? 'from patch' : 'base'}>{node.version} certificate</SectionTitle>
          <div className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="label">{node.patchId ?? 'configuration'}</div>
                <h2 className="mt-1 max-w-[300px] font-display text-[19px] leading-snug text-ink">{node.summary}</h2>
              </div>
              <Badge tone={node.patchId ? 'production' : 'neutral'} dot>
                {node.patchId ? 'certified' : 'base'}
              </Badge>
            </div>
            <dl className="mt-4 border-t border-ruleSoft pt-2 text-[11.5px]">
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">sha256</dt>
                <dd className="font-mono text-[10px] text-ink2">{node.hash.slice(0, 24)}…</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">created by</dt>
                <dd className="font-mono text-[10.5px] text-ink2">
                  {node.version === 'v0' ? 'root configuration' : node.patchId ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">parent</dt>
                <dd className="font-mono text-[10.5px] text-ink2">{node.parent ?? 'none'}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">created</dt>
                <dd className="font-mono text-[10.5px] text-ink2">{dateTime(node.createdAt)}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">G1</dt>
                <dd className="font-mono text-[10.5px] text-ink2">{node.certificate.G1}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">G2</dt>
                <dd className="font-mono text-[10.5px] text-ink2">{node.certificate.G2}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">G3</dt>
                <dd className="font-mono text-[10.5px] text-ink2">{node.certificate.G3}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-ink3">approver policy</dt>
                <dd className="font-mono text-[10.5px] text-ink2">{node.certificate.approver}</dd>
              </div>
            </dl>
            <div className="mt-3 border-t border-ruleSoft pt-3">
              <div className="label mb-1.5">evidence</div>
              <div className="flex flex-wrap gap-1.5">
                {node.certificate.evidence.map((e) => (
                  <span key={e} className="rounded-[2px] border border-rule px-1.5 py-[1px] font-mono text-[9.5px] text-ink2">
                    {e}
                  </span>
                ))}
              </div>
            </div>
            {node.patchId && (
              <Link
                to={`/pipeline?patch=${node.patchId}`}
                className="mt-3 inline-block font-mono text-[10.5px] text-ink underline decoration-rule underline-offset-2"
              >
                open patch {node.patchId}
              </Link>
            )}
            {node.certificate.protectedLayer && (
              <div className="mt-3 rounded-[2px] border border-caution/35 bg-caution/[0.05] px-2 py-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-caution">needs human approval</span>
              </div>
            )}
          </div>

          <div className="mt-4 card p-4">
            <div className="label">protected-layer patches</div>
            {protectedPatches.map((p) => (
              <div key={p.id} className="mt-2 flex items-center justify-between gap-3 border-t border-ruleSoft pt-2">
                <div>
                  <div className="font-mono text-[10px] text-ink3">{p.id}</div>
                  <div className="text-[11.5px] leading-[16px] text-ink">{p.title}</div>
                </div>
                <Badge tone="caution">human approval</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside={<span>failure rate on FINAL · % of tasks</span>}>Drift · current vs v0</SectionTitle>
          <div className="card p-4">
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={driftData} margin={{ top: 8, right: 8, bottom: 6, left: -18 }} barCategoryGap={18}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="label" {...AXIS} interval={0} tick={{ ...AXIS.tick, fontSize: 9 }} height={20} />
                  <YAxis
                    {...AXIS}
                    width={46}
                    domain={[0, 'auto']}
                    label={{ value: 'failure rate, % of tasks', angle: -90, position: 'insideLeft', style: { fontSize: 9, fill: '#7A7165' } }}
                    tickFormatter={(v: number) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    cursor={{ fill: 'rgba(26,23,20,0.04)' }}
                    labelFormatter={(label: string) => driftData.find((d) => d.label === label)?.full ?? label}
                    formatter={(v: number) => `${v}%`}
                  />
                  <Bar dataKey="v0" fill="#C9BCA6" name="v0" radius={[1, 1, 0, 0]} />
                  <Bar dataKey="current" fill={SERIES.trusted} name={versions[versions.length - 1].version} radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ruleSoft pt-2 font-mono text-[10px] text-ink3">
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1.5"><span className="h-[6px] w-[6px] bg-[#C9BCA6]" aria-hidden /> v0</span>
                <span className="flex items-center gap-1.5"><span className="h-[6px] w-[6px] bg-trusted" aria-hidden /> {versions[versions.length - 1].version}</span>
              </span>
              <span>150 held-out tasks · 450 runs</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-[0.06em] text-ink3">
              {Object.entries(CODES).map(([full, code]) => (
                <span key={full}>
                  <span className="text-ink2">{code}</span> {full.toLowerCase().replace(/_/g, ' ')}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11.5px] leading-[18px] text-ink2">
              Failure rates fall on every scored label. UNANCHORED is not a rate: {anchorRow ? (anchorRow.current * 100).toFixed(1) : '—'}%
              of reviewer claims map to no span in the current version. The pipeline drops them instead of acting on them.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[420px] text-[11.5px] leading-[18px] text-ink3">
              A config can be restored from any node. Monitoring holds a pointer to the last certified
              head, not to a mutable alias.
            </p>
            <Link to="/monitoring">
              <Button variant="default">Rollback record</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
