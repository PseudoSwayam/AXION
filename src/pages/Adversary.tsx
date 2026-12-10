import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, PageHeader, SectionTitle } from '../components/ui';
import { AXIS, GRID, SERIES, TOOLTIP_STYLE } from '../components/charts';
import { useAttacks, useEscapeTests, useResults } from '../data/hooks';
import { ATTACK_CLASSES } from '../data/spec';
import { pct } from '../lib/format';

const ROUNDS = [1, 2, 3, 4];

export default function Adversary() {
  const { rounds } = useAttacks();
  const tests = useEscapeTests();
  const results = useResults();
  const matrix = useAttacks().matrix;
  const ablation = results.adversary.ablation;

  const chartData = rounds.map((r) => ({
    round: `R${r.round}`,
    rate: Number((r.rate * 100).toFixed(1)),
    low: Number((r.ci[0] * 100).toFixed(1)),
    high: Number((r.ci[1] * 100).toFixed(1)),
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Adversary · 4 rounds × 6 classes × K=4"
        title="An attack that gets through becomes a test."
        lede="The saboteur forces specific failures, then the full pipeline tries to catch them. Each escape is converted into a regression test before the next round."
        actions={
          <span className="rounded-[2px] border border-rule px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink3">
            {tests.length} escapes · {tests.length} tests added
          </span>
        }
      />

      <section className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-7">
          <SectionTitle aside="blocked / escaped · K=4 per cell">Attack matrix</SectionTitle>
          <div className="overflow-x-auto border border-rule bg-paper">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr>
                  <th className="label px-3 py-2 font-normal">class</th>
                  {ROUNDS.map((r) => (
                    <th key={r} className="label px-2 py-2 text-center font-normal">
                      round {r}
                    </th>
                  ))}
                  <th className="label px-3 py-2 text-right font-normal">caught at</th>
                </tr>
              </thead>
              <tbody>
                {ATTACK_CLASSES.map((klass) => (
                  <tr key={klass.id} className="border-t border-ruleSoft">
                    <td className="px-3 py-2">
                      <div className="font-mono text-[10.5px] text-ink">{klass.name}</div>
                      <div className="text-[10px] text-ink3">{klass.id}</div>
                    </td>
                    {ROUNDS.map((round) => {
                      const cell = matrix.find((m) => m.klass === klass.id && m.round === round);
                      const escaped = cell?.escaped ?? 0;
                      return (
                        <td key={round} className="p-[3px]">
                          <div
                            className={`flex h-9 flex-col items-center justify-center rounded-[2px] font-mono text-[10px] ${
                              escaped === 0
                                ? 'bg-production/[0.08] text-production'
                                : escaped >= 2
                                  ? 'bg-untrusted/[0.13] text-untrusted'
                                  : 'bg-caution/[0.1] text-caution'
                            }`}
                            title={`${klass.name} · round ${round}: ${cell?.blocked ?? 0} blocked, ${escaped} escaped`}
                          >
                            <span>
                              {cell?.blocked ?? 0}/{escaped > 0 ? escaped : 0}
                            </span>
                            <span className="text-[8px] uppercase tracking-[0.08em] opacity-70">
                              {escaped === 0 ? 'blocked' : 'escaped'}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-right font-mono text-[10px] text-ink3">{klass.gate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink3">
            <span>cell shows blocked / escaped</span>
            <span>campaign: 96 attacks · 23 escapes · 73 blocked</span>
          </div>
        </div>

        <div className="col-span-12 xl:col-span-5">
          <SectionTitle aside="95% CI band">Escape rate by round</SectionTitle>
          <div className="card p-4">
            <div className="h-[214px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 14, bottom: 4, left: -18 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="round" {...AXIS} />
                  <YAxis {...AXIS} domain={[0, 70]} tickFormatter={(v: number) => `${v}%`} width={44} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: number, name: string) => [`${value}%`, name]}
                  />
                  <Line type="monotone" dataKey="high" stroke={SERIES.untrusted} strokeOpacity={0.3} strokeWidth={1} dot={false} name="CI upper" />
                  <Line type="monotone" dataKey="low" stroke={SERIES.untrusted} strokeOpacity={0.3} strokeWidth={1} dot={false} name="CI lower" />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke={SERIES.untrusted}
                    strokeWidth={1.5}
                    dot={{ r: 2.5, fill: SERIES.untrusted, strokeWidth: 0 }}
                    name="escape rate"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 border-t border-ruleSoft pt-2 text-[11.5px] leading-[18px] text-ink3">
              Escape rate falls from {pct(rounds[0].rate)} to {pct(rounds[3].rate)}. Intervals are wide because
              each round holds 24 attacks; the last round is preliminary.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside="escape → invariant → test">Regression tests added</SectionTitle>
          <div className="overflow-x-auto border border-rule bg-paper">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-rule">
                  {['test', 'attack', 'class', 'invariant', 'trace'].map((h) => (
                    <th key={h} className="label px-3 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tests.slice(0, 10).map((t) => (
                  <tr key={t.id} className="border-b border-ruleSoft last:border-0">
                    <td className="px-3 py-1.5 font-mono text-[10.5px] text-ink">{t.id}</td>
                    <td className="px-3 py-1.5 font-mono text-[10.5px] text-ink2">{t.attackId}</td>
                    <td className="px-3 py-1.5 font-mono text-[10px] text-ink3">{t.klass}</td>
                    <td className="px-3 py-1.5 font-mono text-[10px] text-ink2">{t.invariant}</td>
                    <td className="px-3 py-1.5">
                      <Link to={`/runs/${t.runId}`} className="font-mono text-[10.5px] text-ink underline decoration-rule underline-offset-2">
                        {t.runId}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-ink3">
            Showing {Math.min(10, tests.length)} of {tests.length}. Every test runs in G2 replay from the next round on.
          </p>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <SectionTitle aside="E7 · escape rate with one component removed">Ablation matrix</SectionTitle>
          <div className="card p-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <th className="label pb-1.5 font-normal">removed</th>
                    {ATTACK_CLASSES.map((k) => (
                      <th key={k.id} className="label pb-1.5 text-center font-normal">
                        {k.id.slice(2)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ablation.components.map((label, ri) => (
                    <tr key={label}>
                      <td className="py-1 pr-2 font-mono text-[9.5px] text-ink2">{label}</td>
                      {(ablation.values[ri] ?? []).map((v, i) => (
                        <td key={i} className="p-[2px]">
                          <div
                            className="flex h-7 items-center justify-center rounded-[2px] font-mono text-[9.5px] text-ink"
                            style={{ background: `rgba(164, 67, 47, ${0.04 + v * 0.5})` }}
                            title={`${label} removed · ${ATTACK_CLASSES[i].id} escape rate ${pct(v, 0)}`}
                          >
                            {pct(v, 0)}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 border-t border-ruleSoft pt-2 text-[11px] leading-[17px] text-ink3">
              Removing the firewall raises AT6 escapes to 64%. Removing G2 replay costs the most on AT1,
              where a previously caught pattern returns.
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="untrusted">{rounds[0].escapes} escapes, round 1</Badge>
            <Badge tone="caution">{rounds[3].escapes} escapes, round 4</Badge>
            <Badge tone="production">73 blocked</Badge>
          </div>
        </div>
      </section>
    </div>
  );
}
