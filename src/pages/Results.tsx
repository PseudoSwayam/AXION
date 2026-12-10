import { Download } from 'lucide-react';
import { Badge, PageHeader, Preliminary, SectionTitle, StatusMark } from '../components/ui';
import { useAttacks, useMonitoring, usePatches, useRegistry, useResults, useRuns } from '../data/hooks';
import { downloadFile, toCsv } from '../lib/download';

interface Dataset {
  id: string;
  label: string;
  rows: Record<string, unknown>[];
  json: unknown;
}

export default function Results() {
  const results = useResults();
  const runs = useRuns();
  const patches = usePatches();
  const { attacks } = useAttacks();
  const registry = useRegistry();
  const { series } = useMonitoring();

  const datasets: Dataset[] = [
    {
      id: 'runs',
      label: 'Traces and verifier verdicts',
      rows: runs.map((r) => ({
        run: r.id,
        partition: r.partition,
        template: r.template,
        tier: r.tier,
        seed: r.seed,
        config: r.config,
        outcome: r.outcome,
        calls: r.calls,
        tokens: r.tokens,
        latency_ms: r.latencyMs,
        cost_usd: r.costUsd,
      })),
      json: runs,
    },
    {
      id: 'reviewer_reliability',
      label: 'Reviewer reliability by failure type',
      rows: results.reviewers.heatmap.map((c) => ({
        reviewer: c.reviewerId,
        failure_type: c.label,
        f1: c.f1,
        ci_low: c.ci[0],
        ci_high: c.ci[1],
        n: c.n,
        preliminary: c.preliminary,
      })),
      json: results.reviewers,
    },
    {
      id: 'ensemble',
      label: 'Ensemble comparison',
      rows: results.ensemble.variants.map((v) => ({
        variant: v.id,
        f1: v.f1,
        ci_low: v.ci[0],
        ci_high: v.ci[1],
      })),
      json: results.ensemble,
    },
    {
      id: 'patches',
      label: 'Patches and gate status',
      rows: patches.map((p) => ({
        patch: p.id,
        layer: p.layer,
        stage: p.stage,
        status: p.status,
        uplift: p.uplift,
        g1: p.gates.G1,
        g2: p.gates.G2,
        g3: p.gates.G3,
        protected: p.protected,
      })),
      json: patches,
    },
    {
      id: 'attacks',
      label: 'Saboteur campaigns',
      rows: attacks.map((a) => ({
        attack: a.id,
        round: a.round,
        class: a.klass,
        outcome: a.outcome,
        gate: a.gate,
        run: a.runId,
      })),
      json: attacks,
    },
    {
      id: 'registry',
      label: 'Config versions',
      rows: registry.map((v) => ({
        version: v.version,
        hash: v.hash,
        parent: v.parent,
        patch: v.patchId,
        created: v.createdAt,
      })),
      json: registry,
    },
    {
      id: 'monitoring',
      label: 'Monitoring series',
      rows: series.map((p) => ({
        t: p.t,
        success: p.success,
        violations: p.violations,
        latency: p.latency,
        cost: p.cost,
        retry: p.retry,
      })),
      json: series,
    },
    {
      id: 'results',
      label: 'All outcome metrics',
      rows: results.resultsTable.map((r) => ({
        id: r.id,
        title: r.title,
        n: r.n,
        seeds: r.seeds,
        key_number: r.keyNumber,
        ci: r.ci,
        source_file: r.sourceFile,
      })),
      json: results,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Results · E1–E7 · SC1–SC6"
        title="Every claim has an interval and a file."
        lede="Seven experiments carry the report. Six success conditions are judged against their measured values, including the one that is not met."
        actions={
          <span className="rounded-[2px] border border-rule px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">
            freeze {results.freeze.hash.slice(0, 8)}
          </span>
        }
      />

      <div className="overflow-x-auto border border-rule bg-paper">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-rule">
              {['experiment', 'n', 'seeds', 'key number', '95% CI', 'source'].map((h) => (
                <th key={h} className="label px-3 py-2.5 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.resultsTable.map((row) => (
              <tr key={row.id} className="border-b border-ruleSoft last:border-0">
                <td className="px-3 py-2.5">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[10px] text-ink3">{row.id}</span>
                    <span className="text-[12px] text-ink">{row.title}</span>
                  </div>
                </td>
                <td className="num px-3 py-2.5 font-mono text-[11px] text-ink2">{row.n}</td>
                <td className="num px-3 py-2.5 font-mono text-[11px] text-ink2">{row.seeds}</td>
                <td className="px-3 py-2.5 font-mono text-[11px] text-ink">{row.keyNumber}</td>
                <td className="num px-3 py-2.5 font-mono text-[10.5px] text-ink3">{row.ci}</td>
                <td className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(
                        `${row.sourceFile.split('/').pop() ?? row.id}.json`,
                        JSON.stringify(row, null, 2),
                        'application/json',
                      )
                    }
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-ink2 underline decoration-rule underline-offset-2 hover:text-ink"
                  >
                    {row.sourceFile.split('/').pop()}
                    <Download size={10} strokeWidth={1.7} aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11.5px] leading-[18px] text-ink3">
        E3 carries the latency and cost ratios inside the same paired evaluation. E7 ablation lives as a
        removed-component × attack-class grid on the adversary page; its cells keep the loaded values until
        results/e7_ablation.json lands.
      </p>

      <section className="mt-10">
        <SectionTitle aside={<span>{results.successCriteria.filter((s) => s.met).length} met · 1 not met</span>}>
          Success conditions
        </SectionTitle>
        <div className="grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
          {results.successCriteria.map((sc) => (
            <div key={sc.id} className="bg-paper p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-ink3">{sc.id}</span>
                <StatusMark met={sc.met} />
              </div>
              <p className="mt-2 min-h-[40px] max-w-[280px] text-[12px] leading-[19px] text-ink2">{sc.statement}</p>
              <div className="mt-4 flex items-end justify-between border-t border-ruleSoft pt-2.5">
                <span className="num font-mono text-[19px] text-ink">{sc.value}</span>
                <span className="font-mono text-[9.5px] text-ink3">{sc.sourceFile.split('/').pop()}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="production" dot>
            {results.successCriteria.filter((s) => s.met).length} of 6 met
          </Badge>
          <Preliminary />
          <span className="font-mono text-[10px] text-ink3">preliminary marks intervals with n below 50</span>
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle aside="CSV and JSON · same shape as the freeze">Datasets</SectionTitle>
        <div className="border border-rule bg-paper">
          {datasets.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-ruleSoft px-4 py-2.5 last:border-0">
              <div>
                <div className="font-mono text-[10px] text-ink3">{d.id}.{'{csv,json}'}</div>
                <div className="text-[12px] text-ink">{d.label}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="mr-2 font-mono text-[9.5px] text-ink3">{d.rows.length} rows</span>
                <button
                  type="button"
                  onClick={() => downloadFile(`${d.id}.csv`, toCsv(d.rows), 'text/csv')}
                  className="rounded-[2px] border border-rule px-2 py-[3px] font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink2 hover:border-ink3 hover:text-ink"
                >
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile(`${d.id}.json`, JSON.stringify(d.json, null, 2), 'application/json')}
                  className="rounded-[2px] border border-rule px-2 py-[3px] font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink2 hover:border-ink3 hover:text-ink"
                >
                  JSON
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
