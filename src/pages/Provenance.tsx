import { Link } from 'react-router-dom';
import { Badge, CopyButton, Kernel, PageHeader, SectionTitle } from '../components/ui';
import { useProvenance, useResults } from '../data/hooks';
import { MODELS } from '../data/spec';
import { dateTime } from '../lib/format';

export default function Provenance() {
  const provenance = useProvenance();
  const results = useResults();
  const freeze = results.freeze;

  return (
    <div>
      <PageHeader
        eyebrow="Provenance"
        title="Freeze, commit, chain head."
        lede="Everything on this site comes from one run tree. Each result file, call log and trace can be checked against the freeze hash."
        actions={
          <Badge tone={provenance.frozen ? 'production' : 'neutral'} dot>
            {provenance.frozen ? 'frozen' : 'unfrozen'}
          </Badge>
        }
      />

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-7">
          <div className="kernel">
            <div className="border-b border-kernRule px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-kernDim">
              freeze manifest
            </div>
            <div className="space-y-1.5 p-4 font-mono text-[12px] leading-[20px]">
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">freeze</span>
                <span className="flex items-center gap-2 break-all text-kernText">
                  {freeze.hash}
                  <CopyButton text={freeze.hash} />
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">commit</span>
                <span className="text-kernText">{freeze.commit}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">frozen at</span>
                <span className="text-kernText">{freeze.frozenAt}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">models</span>
                <span className="text-kernText">{freeze.models}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">calls · tokens</span>
                <span className="text-kernText">
                  {freeze.calls.toLocaleString('en-US')} · {(freeze.tokens / 1e6).toFixed(1)}M
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">bootstrap</span>
                <span className="text-kernText">
                  {freeze.bootstrapResamples.toLocaleString('en-US')} · seed {freeze.bootstrapSeed}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">call-log hash</span>
                <span className="flex items-center gap-2 break-all text-kernText">
                  {freeze.callLogHash.slice(0, 32)}…
                  <CopyButton text={freeze.callLogHash} />
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">chain head</span>
                <span className="flex items-center gap-2 break-all text-[#BFD8C6]">
                  {freeze.chainHead.slice(0, 32)}…
                  <CopyButton text={freeze.chainHead} />
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-kernDim">run tree</span>
                <span className="text-kernText">{freeze.campaign}</span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <SectionTitle aside="copy to reproduce">Commands</SectionTitle>
            <div className="space-y-2">
              {provenance.commands.map((cmd) => (
                <div key={cmd.label} className="kernel px-3 py-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-kernDim">{cmd.label}</span>
                    <CopyButton text={cmd.command} />
                  </div>
                  <code className="mt-1 block break-all font-mono text-[11.5px] leading-[19px] text-kernText">
                    <span className="text-kernDim">$ </span>
                    {cmd.command}
                  </code>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <SectionTitle aside="sha256 · bytes">Artifacts</SectionTitle>
          <div className="border border-rule bg-paper">
            {provenance.artifacts.map((a) => (
              <div key={a.name} className="border-b border-ruleSoft px-4 py-2.5 last:border-0">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-ink">{a.name}</span>
                  <span className="font-mono text-[9.5px] text-ink3">{(a.bytes / 1e6).toFixed(2)} MB</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="break-all font-mono text-[9.5px] text-ink3">{a.hash.slice(0, 40)}…</span>
                  <CopyButton text={a.hash} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <SectionTitle aside="role by model">Models</SectionTitle>
            <div className="border border-rule bg-paper">
              <table className="w-full text-left">
                <tbody>
                  {MODELS.map((m) => (
                    <tr key={m.id} className="border-b border-ruleSoft last:border-0">
                      <td className="px-3 py-2">
                        <div className="font-mono text-[10.5px] text-ink">{m.id}</div>
                        <div className="text-[10px] text-ink3">{m.provider} · {m.hosted}</div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink3">
                        {m.role.replace('_', ' ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-4 font-mono text-[10px] leading-[16px] text-ink3">
            campaign window {dateTime('2026-09-02T04:12:37Z')} → {dateTime('2026-09-02T16:48:02Z')} · verifier offline
            for nothing: every run completed inside the sandbox.
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Kernel title="result loader">
          <div className="text-kernDim"># components read one shape; drop a file, keep the code</div>
          <div className="text-kernText">public/run/results.json</div>
          <div className="text-kernDim">
            a file that validates against src/data/schemas.ts replaces the loaded values; otherwise the
            current dataset stays in use
          </div>
        </Kernel>
        <div className="card flex flex-col justify-between p-4">
          <p className="text-[12px] leading-[19px] text-ink2">
            The spend page carries a scale projection. It is tagged as a projection and no outcome card
            reads it.
          </p>
          <Link
            to="/spend#projection"
            className="mt-3 inline-block font-mono text-[10.5px] text-ink underline decoration-rule underline-offset-2"
          >
            open the scale projection
          </Link>
        </div>
      </div>
    </div>
  );
}
