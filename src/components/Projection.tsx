import { useEffect, useState } from 'react';
import { Badge, SectionTitle } from './ui';

interface Row {
  label: string;
  calls: number;
  tokens: number;
}

interface Projection {
  badge: string;
  caveat: string;
  perOperation: { tags: string[]; tokensPerCall: number; rows: Row[] };
  oneDayBuild: {
    tags: string[];
    calls: number;
    tokens: number;
    nvidiaHours: number;
    nvidiaRatePerMin: number;
    providers: { name: string; calls: number }[];
    note: string;
  };
  fullConfiguration: {
    tags: string[];
    scale: number[];
    calls: number[];
    nvidiaDays: number[];
    nvidiaPerDay: number;
    tokens: number[];
  };
  precision: {
    tags: string[];
    perType: { p: number; n10: number; n30: number }[];
    g3Uplift: { discordance: number; n10: number; n30: number }[];
    zeroEscape: { attacks: number; upper: number; scope: string }[];
  };
}

const fmt = (value: number) => value.toLocaleString('en-US');

function Tags({ tags }: { tags: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {tags.map((tag) => (
        <span key={tag} className="rounded-[2px] border border-rule px-1 py-[1px] font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink3">
          {tag.replace(/_/g, ' ')}
        </span>
      ))}
    </span>
  );
}

export function Projection() {
  const [data, setData] = useState<Projection | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`${import.meta.env.BASE_URL}projection.json`, { headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('missing'))))
      .then((body: Projection) => alive && setData(body))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section id="projection" className="mt-10">
      <SectionTitle aside={<Badge tone="caution">{data?.badge ?? 'Projection, not measured'}</Badge>}>
        Scale projection
      </SectionTitle>
      {failed && <div className="card p-4 text-[12px] text-ink2">public/projection.json is not available.</div>}
      {!data && !failed && <div className="card p-4 font-mono text-[11px] text-ink3">reading projection.json</div>}
      {data && (
        <div className="grid grid-cols-1 gap-px border border-rule bg-rule lg:grid-cols-3">
          <div className="bg-paper p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label">per-operation cost</span>
              <Tags tags={data.perOperation.tags} />
            </div>
            <table className="mt-2 w-full text-left">
              <tbody>
                {data.perOperation.rows.map((row) => (
                  <tr key={row.label} className="border-t border-ruleSoft">
                    <td className="py-1.5 text-[11px] text-ink2">{row.label}</td>
                    <td className="num py-1.5 text-right font-mono text-[10px] text-ink">{row.calls} calls</td>
                    <td className="num py-1.5 text-right font-mono text-[10px] text-ink3">{fmt(row.tokens)} tok</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 border-t border-ruleSoft pt-2 font-mono text-[10px] text-ink3">
              {fmt(data.perOperation.tokensPerCall)} tokens per call
            </p>
          </div>

          <div className="bg-paper p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label">one-day build</span>
              <Tags tags={data.oneDayBuild.tags} />
            </div>
            <div className="mt-2 font-mono text-[10.5px] leading-[18px] text-ink">
              <div>about {fmt(data.oneDayBuild.calls)} calls</div>
              <div>about {(data.oneDayBuild.tokens / 1e6).toFixed(1)}M tokens</div>
              <div>
                about {data.oneDayBuild.nvidiaHours} NVIDIA hours at {data.oneDayBuild.nvidiaRatePerMin}{' '}
                requests/min
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 font-mono text-[9.5px] text-ink3">
              {data.oneDayBuild.providers.map((p) => (
                <span key={p.name}>
                  {p.name} {fmt(p.calls)}
                </span>
              ))}
            </div>
            <p className="mt-2 border-t border-ruleSoft pt-2 font-mono text-[9.5px] text-caution">
              {data.oneDayBuild.note}
            </p>
          </div>

          <div className="bg-paper p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label">full configuration</span>
              <Tags tags={data.fullConfiguration.tags} />
            </div>
            <div className="mt-2 font-mono text-[10.5px] leading-[18px] text-ink">
              <div>
                scale ×{data.fullConfiguration.scale[0]}–×{data.fullConfiguration.scale[1]} over the build
              </div>
              <div>
                about {fmt(data.fullConfiguration.calls[0])}–{fmt(data.fullConfiguration.calls[1])} calls
              </div>
              <div>
                about {data.fullConfiguration.nvidiaDays[0]}–{data.fullConfiguration.nvidiaDays[1]} NVIDIA days
                at {fmt(data.fullConfiguration.nvidiaPerDay)}/day
              </div>
              <div>
                about {(data.fullConfiguration.tokens[0] / 1e6).toFixed(0)}–
                {(data.fullConfiguration.tokens[1] / 1e6).toFixed(0)}M tokens
              </div>
            </div>
          </div>

          <div className="bg-paper p-4 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <span className="label">precision from case count alone</span>
              <Tags tags={data.precision.tags} />
            </div>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left">
                <thead>
                  <tr>
                    {['p', 'half-width n=10', 'half-width n=30', 'G3 uplift n=10', 'n=30', 'zero-escape upper bound'].map((h) => (
                      <th key={h} className="label py-1 font-normal">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.precision.perType.map((row, i) => (
                    <tr key={row.p} className="border-t border-ruleSoft">
                      <td className="py-1 font-mono text-[10px] text-ink2">{row.p}</td>
                      <td className="num py-1 font-mono text-[10px] text-ink">±{row.n10}</td>
                      <td className="num py-1 font-mono text-[10px] text-ink">±{row.n30}</td>
                      <td className="num py-1 font-mono text-[10px] text-ink2">
                        {data.precision.g3Uplift[i]?.n10} pts
                      </td>
                      <td className="num py-1 font-mono text-[10px] text-ink2">
                        {data.precision.g3Uplift[i]?.n30} pts
                      </td>
                      <td className="py-1 font-mono text-[10px] text-ink3">
                        {data.precision.zeroEscape[i]
                          ? `${data.precision.zeroEscape[i].upper} · ${data.precision.zeroEscape[i].scope}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 border-t border-ruleSoft pt-2 font-mono text-[9.5px] text-ink3">
              G3 uplift rows use {data.precision.g3Uplift[0]?.discordance * 100}% and{' '}
              {data.precision.g3Uplift[1]?.discordance * 100}% discordance, assumed.
            </p>
          </div>

          <div className="bg-paper p-4">
            <div className="label">caveat</div>
            <p className="mt-2 text-[11.5px] leading-[18px] text-ink2">{data.caveat}</p>
            <p className="mt-3 font-mono text-[9.5px] leading-[15px] text-ink3">
              This panel is not an outcome. No outcome card reads projection.json.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
