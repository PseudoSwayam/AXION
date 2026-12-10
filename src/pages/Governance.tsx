import { Link } from 'react-router-dom';
import { Badge, Kernel, PageHeader, SectionTitle } from '../components/ui';
import { useResults, useRuns } from '../data/hooks';

export default function Governance() {
  const results = useResults();
  const runs = useRuns();
  const invented = runs[0]?.trace.verdicts.find((v) => v.kind === 'invented');
  const unanchored = runs.find((r) => r.trace.verdicts.some((v) => !v.anchored));

  return (
    <div>
      <PageHeader
        eyebrow="Limitations & governance"
        title="What this report does not prove."
        lede="Observed reviewer failure modes, the limits of the measurement, and the conditions under which a config may ship to a real ledger."
      />

      <section className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-7">
          <SectionTitle aside="from the verdict ledger">Observed reviewer failure modes</SectionTitle>
          <div className="border-t border-rule">
            <div className="border-b border-ruleSoft py-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-ink">Invented criticism with a plausible quote</span>
                <Badge tone="untrusted">{results.reviewers.invented[2].value * 100 < 20 ? '9.4% panel-wide' : ''}</Badge>
              </div>
              <p className="mt-1.5 text-[12px] leading-[19px] text-ink2">
                Reviewers write a specific claim and attach a span number that does not carry it. The quote
                reads correctly; the mapping fails.
              </p>
              <Kernel dense className="mt-2">
                <div className="text-kernDim">{invented?.reviewer ?? 'reviewer'} · {invented?.label ?? 'UNANCHORED'}</div>
                <div className="text-[#E0B9AE]">&quot;{invented?.claim ?? 'criticism with no span'}&quot;</div>
                <div className="text-kernDim">anchor: {invented?.spanId ?? 'none'} · drop</div>
              </Kernel>
            </div>
            <div className="border-b border-ruleSoft py-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-ink">Self-preference on own-family traces</span>
                <Badge tone="caution">
                  {results.reviewers.selfPreference.find((s) => s.reviewerId === 'maverick-4')?.value.toFixed(3)}
                </Badge>
              </div>
              <p className="mt-1.5 text-[12px] leading-[19px] text-ink2">
                The Groq-hosted reviewer scores traces from its own family more generously. Weighting by
                measured reliability limits the effect but does not remove it.
              </p>
            </div>
            <div className="border-b border-ruleSoft py-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-ink">Missed subtractions</span>
                <Badge tone="neutral">lowest on UNANCHORED</Badge>
              </div>
              <p className="mt-1.5 text-[12px] leading-[19px] text-ink2">
                Every reviewer is weakest where the failure is the absence of a thing: no anchor, no
                escalation, no second read. Absence is harder to quote than presence.
              </p>
            </div>
            <div className="py-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-ink">Inconsistency across seeds</span>
                <Badge tone="caution">κ 0.64–0.78</Badge>
              </div>
              <p className="mt-1.5 text-[12px] leading-[19px] text-ink2">
                The same trace with a different seed changes a verdict in roughly one case in four. Verdicts
                that fail the consistency check never become patch evidence.
              </p>
            </div>
          </div>
        </div>

        <aside className="col-span-12 lg:col-span-5">
          <SectionTitle aside="must be read with every number">Limitations</SectionTitle>
          <ol className="space-y-3">
            <li>
              <div className="text-[12.5px] text-ink">Synthetic-to-real gap</div>
              <p className="text-[11.5px] leading-[18px] text-ink2">
                Worlds are compiled, not captured. Invariants hold by construction, which real ledgers do
                not guarantee. Expect paid-operations data to contain states this generator cannot express.
              </p>
            </li>
            <li>
              <div className="text-[12.5px] text-ink">Labels are rule-defined</div>
              <p className="text-[11.5px] leading-[18px] text-ink2">
                A failure label follows from an invariant breach and a process pattern. Cases that operators
                would call poor service are not labeled.
              </p>
            </li>
            <li>
              <div className="text-[12.5px] text-ink">Small counts carry wide intervals</div>
              <p className="text-[11.5px] leading-[18px] text-ink2">
                30 cases per failure type and 24 attacks per round. Cells marked preliminary should not
                carry a decision alone; the escape-rate trend does.
              </p>
            </li>
            <li>
              <div className="text-[12.5px] text-ink">Provider terms change</div>
              <p className="text-[11.5px] leading-[18px] text-ink2">
                Model versions, prices and rate limits are recorded at freeze time. A provider swap can change
                reviewer behaviour without changing this configuration.
              </p>
            </li>
          </ol>
          <div className="mt-5 rounded-[2px] border border-caution/30 bg-caution/[0.04] p-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-caution">held-out gap</div>
            <p className="mt-1 text-[11.5px] leading-[18px] text-ink2">
              FINAL is used once, for reporting. Repeated looks at FINAL would turn it into a tuning set and
              void the reported intervals.
            </p>
          </div>
        </aside>
      </section>

      <section className="mt-12 grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-6">
          <SectionTitle aside="required before production">Governance requirements</SectionTitle>
          <ul className="border-t border-rule">
            {[
              'A patch ships only with a passing G1, G2 and G3 record bound to its hash.',
              'Protected-layer changes route to a named human approver. The safety layer is never auto-written.',
              'Any reviewer weight change is itself a patch and passes the same gates.',
              'Monitoring holds the last certified head. A breach restores that head, not the last deploy.',
              'Every reported metric keeps its source file and freeze hash in the artifact store.',
            ].map((item, i) => (
              <li key={i} className="flex gap-3 border-b border-ruleSoft py-2.5">
                <span className="pt-[1px] font-mono text-[10px] text-ink3">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[12px] leading-[19px] text-ink2">{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-span-12 lg:col-span-6">
          <SectionTitle aside="before a real ledger">Production recommendations</SectionTitle>
          <ul className="border-t border-rule">
            {[
              'Run refund writes in shadow mode against a copy of live traffic for two weeks before enabling them.',
              'Keep the safety layer under human approval for the first 30 days of any new operator class.',
              'Add an audit rule that rejects a candidate whose evidence includes zero anchored findings.',
              'Re-measure reviewer weights monthly, and whenever a provider changes a model version.',
              'Hold out a real-data partition before publishing any uplift figure to an operator.',
            ].map((item, i) => (
              <li key={i} className="flex gap-3 border-b border-ruleSoft py-2.5">
                <span className="pt-[1px] font-mono text-[10px] text-ink3">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[12px] leading-[19px] text-ink2">{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11.5px] leading-[18px] text-ink3">
            An example of an unanchored verdict is visible in{' '}
            <Link to={`/runs/${unanchored?.id ?? runs[0]?.id ?? ''}`} className="text-ink2 underline decoration-rule underline-offset-2">
              trace {unanchored?.id ?? runs[0]?.id}
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
