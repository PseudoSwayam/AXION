import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { Badge, EmptyState, PageHeader, Segmented } from '../components/ui';
import { useRuns } from '../data/hooks';
import type { Partition } from '../data/types';
import { dateTime } from '../lib/format';

type Filter = 'ALL' | Partition;

export default function Runs() {
  const runs = useRuns();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return runs.filter((r) => {
      const byPartition = filter === 'ALL' || r.partition === filter;
      const byQuery =
        !q ||
        `${r.id} ${r.template} ${r.config} ${r.trace.verifier.labels.join(' ')}`.toLowerCase().includes(q);
      return byPartition && byQuery;
    });
  }, [runs, filter, query]);

  const failed = filtered.filter((r) => r.outcome === 'fail').length;

  return (
    <div>
      <PageHeader
        eyebrow={`${runs.length} traces in this freeze`}
        title="Run explorer"
        lede="Each trace carries a hash chain, a verifier verdict and the raw reviewer verdicts. Open a run to see where a claim sits against a real span."
        actions={
          <Segmented
            label="Partition filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'ALL', label: 'all' },
              { value: 'GATE', label: 'gate' },
              { value: 'LEGACY', label: 'legacy' },
              { value: 'FINAL', label: 'final' },
            ]}
          />
        }
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex w-full max-w-[300px] items-center gap-2 border-b border-rule pb-1.5">
          <Search size={13} strokeWidth={1.6} className="text-ink3" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter runs"
            className="w-full bg-transparent font-mono text-[11.5px] text-ink outline-none"
            spellCheck={false}
          />
        </label>
        <div className="font-mono text-[10.5px] text-ink3">
          {filtered.length} shown · {failed} with a verifier failure · chain verified
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState>No trace matches this filter and query in the current freeze.</EmptyState>
      ) : (
        <div className="overflow-x-auto border border-rule bg-paper">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b border-rule">
                {['run', 'partition', 'template', 'tier', 'verdict', 'labels', 'calls', 'latency', 'started', ''].map(
                  (h) => (
                    <th key={h} className="label px-3.5 py-2 font-normal">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((run) => (
                <tr key={run.id} className="group border-b border-ruleSoft transition-colors duration-150 last:border-0 hover:bg-[#F8F4EB]">
                  <td className="px-3.5 py-2 font-mono text-[11.5px] text-ink">{run.id}</td>
                  <td className="px-3.5 py-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">{run.partition}</span>
                  </td>
                  <td className="px-3.5 py-2 text-[12px] text-ink2">{run.template}</td>
                  <td className="num px-3.5 py-2 font-mono text-[11px] text-ink3">T{run.tier}</td>
                  <td className="px-3.5 py-2">
                    <Badge tone={run.outcome === 'pass' ? 'production' : 'untrusted'} dot>
                      {run.outcome}
                    </Badge>
                  </td>
                  <td className="px-3.5 py-2 font-mono text-[10px] text-ink3">
                    {run.trace.verifier.labels.length ? run.trace.verifier.labels[0] : '—'}
                  </td>
                  <td className="num px-3.5 py-2 font-mono text-[11px] text-ink2">{run.calls}</td>
                  <td className="num px-3.5 py-2 font-mono text-[11px] text-ink2">{run.latencyMs} ms</td>
                  <td className="px-3.5 py-2 font-mono text-[10.5px] text-ink3">{dateTime(run.startedAt)}</td>
                  <td className="px-3.5 py-2 text-right">
                    <Link
                      to={`/runs/${run.id}`}
                      aria-label={`Open trace ${run.id}`}
                      className="inline-flex items-center gap-1 text-[11px] text-ink2 transition-colors duration-150 hover:text-ink"
                    >
                      trace
                      <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 font-mono text-[10px] text-ink3">
        source: runs/2026-09-02T0412Z · freeze {runs[0]?.trace.spans[0].hash.slice(0, 8)} · viewer shows traces
        held with reviewer overlays
      </p>
    </div>
  );
}
