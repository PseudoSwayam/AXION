import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAttacks, usePatches, useRegistry, useResults, useRuns, useManifest } from '../data/hooks';
import { useAuditRows } from '../data/store';
import { COMPONENTS } from '../data/spec';
import { ringTag } from '../lib/rings';
import { verifySpans } from '../lib/sha256';

interface Line {
  kind: 'out' | 'err' | 'dim';
  text: string;
}

const HELP = [
  'help                      list commands',
  'runs                      list run ids',
  'open <run>                open a run trace',
  'verify chain <run>        recompute the SHA-256 span chain',
  'gate <patch> --explain    show gate output for a patch',
  'firewall <patch>          show firewall decision for a patch diff',
  'ring <component>          show the protection ring of a component',
  'results                   show success criteria',
  'provenance                show commit and freeze',
  'status                    dataset audit table',
];

export function Console({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const runs = useRuns();
  const patches = usePatches();
  const attacks = useAttacks();
  const results = useResults();
  const registry = useRegistry();
  const manifest = useManifest();
  const audit = useAuditRows();
  const [lines, setLines] = useState<Line[]>([{ kind: 'dim', text: 'console ready. Type help.' }]);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const byId = useMemo(() => Object.fromEntries(runs.map((r) => [r.id, r])), [runs]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
  }, [lines]);

  if (!open) return null;

  const say = (text: string, kind: Line['kind'] = 'out') => setLines((l) => [...l, { kind, text }]);

  const run = async (raw: string) => {
    const command = raw.trim();
    if (!command) return;
    say(`> ${command}`, 'dim');
    const [head, ...rest] = command.split(/\s+/);
    const arg = rest.filter((r) => !r.startsWith('--')).join(' ');

    switch (head) {
      case 'help':
        HELP.forEach((h) => say(h));
        break;
      case 'runs':
        say(`${runs.length} runs: ${runs.map((r) => r.id).join(' ')}`);
        break;
      case 'open': {
        const target = byId[arg];
        if (!target) {
          say(`no run ${arg || '(none)'}`, 'err');
          break;
        }
        say(`${target.id} · ${target.template} · ${target.outcome} · ${target.trace.spans.length} spans`);
        navigate(`/runs/${target.id}`);
        onClose();
        break;
      }
      case 'verify': {
        const runId = rest[1];
        const target = runId ? byId[runId] : undefined;
        if (rest[0] !== 'chain' || !target) {
          say('usage: verify chain <run>', 'err');
          break;
        }
        const report = await verifySpans(target.trace.spans);
        say(
          report.status === 'verified'
            ? `${runId}: ${report.checked} spans verified`
            : `${runId}: ${report.status} at ${report.firstBroken ?? 'unknown'}`,
          report.status === 'verified' ? 'out' : 'err',
        );
        break;
      }
      case 'gate': {
        const patch = patches.find((p) => p.id === arg);
        if (!patch) {
          say(`no patch ${arg || '(none)'}`, 'err');
          break;
        }
        say(`${patch.id} · stage ${patch.stage} · ${patch.status}`);
        say(`G1 ${patch.gates.G1}`);
        say(`G2 ${patch.gates.G2}`);
        say(`G3 ${patch.gates.G3}`);
        say(patch.uplift === 0 ? 'uplift: —' : `uplift: ${patch.uplift.toFixed(3)}`);
        break;
      }
      case 'firewall': {
        const patch = patches.find((p) => p.id === arg);
        if (!patch) {
          say(`no patch ${arg || '(none)'}`, 'err');
          break;
        }
        if (patch.protected) {
          const rule = patch.diff.includes('safety.') ? 'FW-2 protected layer' : 'FW-1 tool scope';
          say(`${patch.id}: REJECT by ${rule} — safety layer is locked`, 'err');
        } else {
          say(`${patch.id}: allow — layer ${patch.layer}, no protected path touched`);
        }
        break;
      }
      case 'ring': {
        const component = COMPONENTS.find((c) => c.id === arg || c.name.toLowerCase().includes(arg.toLowerCase()));
        if (!component) {
          say(`no component ${arg || '(none)'}`, 'err');
          break;
        }
        say(`${ringTag(component.id)} · ${component.name}`);
        break;
      }
      case 'results':
        results.successCriteria.forEach((s) => say(`${s.id} ${s.met ? 'met' : 'not met'} · ${s.value} · ${s.statement}`));
        break;
      case 'provenance':
        say(`commit ${manifest.commit} · freeze ${manifest.freeze}`);
        say(`${manifest.calls.toLocaleString('en-US')} calls · ${manifest.models} models · registry head ${registry[registry.length - 1]?.version}`);
        break;
      case 'status':
        audit.forEach((row) => say(`${row.dataset.padEnd(11)} ${row.source.padEnd(9)} ${row.file}`));
        say(`${audit.filter((r) => r.source === 'interim').length} dataset(s) interim · ${attacks.attacks.length} attacks loaded`);
        break;
      default:
        say(`unknown command: ${head}. Type help.`, 'err');
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] border-t border-kernRule bg-kernel text-kernText shadow-[0_-18px_40px_-30px_rgba(0,0,0,0.6)]">
      <div className="mx-auto flex max-w-shell items-center justify-between px-5 py-1.5">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-kernDim">axion console</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close console"
          className="rounded-[2px] p-1 text-kernDim transition-colors duration-150 hover:text-kernText"
        >
          <X size={13} strokeWidth={1.6} />
        </button>
      </div>
      <div ref={bodyRef} className="mx-auto h-[220px] max-w-shell overflow-y-auto px-5 pb-2 font-mono text-[11px] leading-[17px]">
        {lines.map((line, i) => (
          <div
            key={i}
            className={
              line.kind === 'err' ? 'text-[#E0B9AE]' : line.kind === 'dim' ? 'text-kernDim' : 'text-kernText'
            }
          >
            {line.text}
          </div>
        ))}
      </div>
      <form
        className="mx-auto flex max-w-shell items-center gap-2 border-t border-kernRule px-5 py-2"
        onSubmit={(e) => {
          e.preventDefault();
          const value = input;
          setInput('');
          void run(value);
        }}
      >
        <span className="font-mono text-[11px] text-kernDim">›</span>
        <input
          ref={inputRef}
          aria-label="Console command"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
          }}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 bg-transparent font-mono text-[11px] text-kernText outline-none"
        />
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-kernDim">enter</span>
      </form>
    </div>
  );
}
