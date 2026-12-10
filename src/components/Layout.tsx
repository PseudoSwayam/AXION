import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, Command, Menu, X } from 'lucide-react';
import { BRAND, MORE_NAV, NAV } from '../data/spec';
import { useManifest, useRuns } from '../data/hooks';
import { useDatasetVersion } from '../data/store';
import { calls } from '../lib/format';
import { verifySpans } from '../lib/sha256';
import { CommandPalette } from './CommandPalette';
import { Console } from './Console';
import { RunLedger } from './RunLedger';
import { useMode } from '../state/mode';

const LIVE_API = import.meta.env.VITE_AXION_API as string | undefined;

export const LIVE_CONNECTED = Boolean(LIVE_API);

function Wordmark() {
  return (
    <Link
      to="/"
      aria-label="AXION overview"
      className="shrink-0 font-display text-[17px] uppercase leading-none tracking-[0.26em] text-ink"
    >
      Axion
    </Link>
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* clipboard can be blocked; the value stays visible */
  }
}

function ProvenanceChip() {
  const manifest = useManifest();
  return (
    <div className="hidden items-center gap-2 rounded-[2px] border border-rule bg-paper/70 px-2 py-[3px] font-mono text-[10px] text-ink2 md:flex">
      <button type="button" onClick={() => void copy(manifest.commit)} title={`copy commit ${manifest.commit}`} className="hover:text-ink">
        <span className="text-ink3">commit</span> {manifest.commit}
      </button>
      <span className="text-rule">·</span>
      <button type="button" onClick={() => void copy(manifest.freeze)} title={`copy freeze ${manifest.freeze}`} className="hover:text-ink">
        <span className="text-ink3">freeze</span> {manifest.freeze.slice(0, 8)}
      </button>
      <span className="text-rule">·</span>
      <span>{manifest.models} models</span>
      <span className="text-rule">·</span>
      <span>{calls(manifest.calls)} calls</span>
    </div>
  );
}

function MoreMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const active = MORE_NAV.some((n) => location.pathname.startsWith(n.to));

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1 whitespace-nowrap text-[11.5px] transition-colors duration-150 ${
          active ? 'text-ink' : 'text-ink2 hover:text-ink'
        }`}
      >
        More
        <ChevronDown size={11} strokeWidth={1.6} className={open ? 'rotate-180 transition-transform duration-150' : 'transition-transform duration-150'} aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-[210px] rounded-[3px] border border-rule bg-paper py-1 shadow-[0_12px_28px_-18px_rgba(26,23,20,0.4)]">
          {MORE_NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="block px-3 py-[6px] text-[12px] text-ink2 transition-colors duration-150 hover:bg-[#F1E9DA] hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function ModeToggle() {
  const { mode, setMode } = useMode();
  return (
    <div className="flex flex-col items-end gap-1">
      <div
        role="group"
        aria-label="Data view mode"
        className="hidden items-center rounded-[3px] border border-rule bg-paper p-[2px] sm:flex"
      >
        {(['live', 'recorded'] as const).map((m) => {
          const disabled = m === 'live' && !LIVE_CONNECTED;
          return (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              aria-disabled={disabled}
              disabled={disabled}
              title={disabled ? 'Live backend not connected' : undefined}
              onClick={() => setMode(m)}
              className={`rounded-[2px] px-2 py-[3px] font-mono text-[10px] uppercase tracking-[0.1em] transition-colors duration-150 ${
                mode === m ? 'bg-ink text-[#FBF8F2]' : disabled ? 'text-ink3/60' : 'text-ink2 hover:text-ink'
              }`}
            >
              {m === 'live' ? 'Live' : 'Recorded run'}
            </button>
          );
        })}
      </div>
      {!LIVE_CONNECTED && (
        <span className="hidden font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink3 xl:inline">
          Live backend not connected
        </span>
      )}
    </div>
  );
}

const SPAN_TOTAL_MIN = 0;

export function Layout() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chain, setChain] = useState<'checking' | 'verified' | 'broken' | 'unavailable'>('checking');
  const location = useLocation();
  const runs = useRuns();
  const datasetVersion = useDatasetVersion();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      let spans = 0;
      let broken = false;
      let unavailable = false;
      for (const run of runs) {
        const report = await verifySpans(run.trace.spans);
        spans += report.checked;
        if (report.status === 'broken') broken = true;
        if (report.status === 'unavailable') unavailable = true;
      }
      if (!alive) return;
      setChain(broken ? 'broken' : unavailable || spans === SPAN_TOTAL_MIN ? 'unavailable' : 'verified');
    };
    void check();
    return () => {
      alive = false;
    };
  }, [runs, datasetVersion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
      if (e.key === '`') {
        const target = e.target as HTMLElement | null;
        if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
        e.preventDefault();
        setConsoleOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[80] focus:rounded-[2px] focus:border focus:border-ink focus:bg-paper focus:px-3 focus:py-1.5 focus:text-[12px] focus:text-ink"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-rule bg-[#FDFBF7]/92 backdrop-blur-[6px]">
        <div className="mx-auto flex h-12 max-w-shell items-center gap-4 px-5">
          <Wordmark />
          <div className="ml-auto flex items-center gap-2.5">
            <ProvenanceChip />
            <ModeToggle />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className="flex items-center gap-1.5 rounded-[2px] border border-rule px-1.5 py-[3px] font-mono text-[10px] text-ink3 transition-colors duration-150 hover:border-ink3 hover:text-ink2"
            >
              <Command size={10} strokeWidth={1.8} aria-hidden />
              <span className="hidden sm:inline">K</span>
            </button>
            <button
              type="button"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((o) => !o)}
              className="rounded-[2px] p-1 text-ink2 lg:hidden"
            >
              {mobileOpen ? <X size={17} strokeWidth={1.6} /> : <Menu size={17} strokeWidth={1.6} />}
            </button>
          </div>
        </div>
        <nav
          aria-label="Primary"
          className="hidden border-t border-ruleSoft lg:block"
        >
          <div className="no-scrollbar mx-auto flex max-w-shell items-center gap-4 overflow-x-auto whitespace-nowrap px-5 py-[6px]">
            {NAV.map((item) => {
              const isActive =
                item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`text-[11.5px] transition-colors duration-150 ${
                    isActive
                      ? 'text-ink underline decoration-[#C9BCA6] decoration-1 underline-offset-[6px]'
                      : 'text-ink2 hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="ml-auto pl-2">
              <MoreMenu />
            </div>
          </div>
        </nav>
        {mobileOpen && (
          <nav aria-label="Primary mobile" className="border-t border-rule bg-paper px-5 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-x-6 gap-y-1">
              {[...NAV, ...MORE_NAV].map((item) => (
                <Link key={item.to} to={item.to} className="py-1.5 text-[12.5px] text-ink2 hover:text-ink">
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-shell flex-1 px-5 pb-24 pt-10 md:pt-14">
        <Outlet />
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-2 px-5 py-4 font-mono text-[10.5px] text-ink3">
          <span className="flex items-center gap-2">
            <span
              className={`h-[5px] w-[5px] rounded-full ${
                chain === 'verified'
                  ? 'bg-production'
                  : chain === 'broken'
                    ? 'bg-untrusted'
                    : chain === 'checking'
                      ? 'bg-caution'
                      : 'bg-ink3'
              }`}
              aria-hidden
            />
            hash chain {chain} · {runs.length} traces
          </span>
          <RunLedger compact />
          <span>
            {BRAND.name} {BRAND.version} ·{' '}
            <Link to="/provenance" className="underline decoration-rule underline-offset-2 hover:text-ink2">
              provenance
            </Link>
            {' '}· press ` for console
          </span>
        </div>
      </footer>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Console open={consoleOpen} onClose={() => setConsoleOpen(false)} />
    </div>
  );
}
