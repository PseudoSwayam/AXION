import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Search } from 'lucide-react';
import { MORE_NAV, NAV } from '../data/spec';
import { useAttacks, usePatches, useRuns } from '../data/hooks';

interface Item {
  id: string;
  label: string;
  group: string;
  hint?: string;
  to: string;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const runsData = useRuns();
  const patchesData = usePatches();
  const { attacks } = useAttacks();

  const items = useMemo<Item[]>(() => {
    const pages: Item[] = [...NAV, ...MORE_NAV].map((n) => ({
      id: `page:${n.to}`,
      label: n.label,
      group: 'Pages',
      to: n.to,
    }));
    const runs: Item[] = runsData.map((r) => ({
      id: `run:${r.id}`,
      label: r.id,
      group: 'Runs',
      hint: `${r.partition} · ${r.template} · ${r.outcome}`,
      to: `/runs/${r.id}`,
    }));
    const patches: Item[] = patchesData.map((p) => ({
      id: `patch:${p.id}`,
      label: p.id,
      group: 'Patches',
      hint: `${p.stage} · ${p.layer}`,
      to: `/pipeline?patch=${p.id}`,
    }));
    const attackItems: Item[] = attacks.map((a) => ({
      id: `attack:${a.id}`,
      label: a.id,
      group: 'Attacks',
      hint: `${a.klass} · round ${a.round} · ${a.outcome}`,
      to: `/runs/${a.runId}`,
    }));
    return [...pages, ...runs, ...patches, ...attackItems];
  }, [runsData, patchesData, attacks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => `${i.label} ${i.group} ${i.hint ?? ''} ${i.to}`.toLowerCase().includes(q));
  }, [items, query]);

  const go = (to: string) => {
    onClose();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    navigate(to);
  };

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      if (listRef.current) listRef.current.scrollTop = 0;
      const t = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => Math.min(a + 1, filtered.length - 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
      }
      if (e.key === 'Enter' && filtered[active]) {
        e.preventDefault();
        go(filtered[active].to);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, active, navigate, onClose]);

  if (!open) return null;

  const groups = filtered.reduce<Record<string, Item[]>>((acc, item) => {
    acc[item.group] = acc[item.group] ?? [];
    acc[item.group].push(item);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        aria-label="Close command palette"
        className="absolute inset-0 bg-[#1A1714]/25 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative w-full max-w-[560px] overflow-hidden rounded-[3px] border border-rule bg-paper shadow-[0_18px_50px_-24px_rgba(26,23,20,0.35)]"
      >
        <div className="flex items-center gap-2.5 border-b border-rule px-3.5 py-2.5">
          <Search size={14} strokeWidth={1.6} className="text-ink3" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search pages, runs, patches and attacks"
            className="w-full bg-transparent font-mono text-[12.5px] text-ink outline-none"
            spellCheck={false}
            autoComplete="off"
          />
          <kbd className="rounded-[2px] border border-rule px-1.5 py-[1px] font-mono text-[9.5px] text-ink3">esc</kbd>
        </div>
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto py-1.5">
          {filtered.length === 0 && (
            <div className="px-3.5 py-6 text-center font-mono text-[11.5px] text-ink3">no matches</div>
          )}
          {Object.entries(groups).map(([group, groupItems]) => (
            <div key={group} className="mb-1">
              <div className="label px-3.5 pb-1 pt-2">{group}</div>
              {groupItems.map((item) => {
                const index = filtered.indexOf(item);
                const isActive = index === active;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(item.to)}
                    className={`flex w-full items-center justify-between gap-4 px-3.5 py-[7px] text-left transition-colors duration-150 ${
                      isActive ? 'bg-[#F1E9DA]' : 'bg-transparent'
                    }`}
                  >
                    <span className="flex min-w-0 items-baseline gap-2.5">
                      <span className="font-mono text-[12px] text-ink">{item.label}</span>
                      {item.hint && <span className="truncate text-[11px] text-ink3">{item.hint}</span>}
                    </span>
                    {isActive && <CornerDownLeft size={12} strokeWidth={1.5} className="text-ink3" aria-hidden />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-rule px-3.5 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink3">
          <span>↑ ↓ navigate</span>
          <span>↵ open · cmd k close</span>
        </div>
      </div>
    </div>
  );
}
