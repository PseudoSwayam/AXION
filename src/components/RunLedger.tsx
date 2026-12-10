import { useEffect, useState } from 'react';

interface Progress {
  state: 'running' | 'complete' | 'idle';
  phase?: string;
  calls_done?: number;
  tokens_done?: number;
  per_provider?: Record<string, number>;
  started_at?: string;
  updated_at?: string;
}

function useProgress(): { progress: Progress | null; checked: boolean } {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer: number | undefined;
    const tick = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}run/progress.json`, {
          cache: 'no-store',
          headers: { accept: 'application/json' },
        });
        if (!response.ok) throw new Error('missing');
        const body = (await response.json()) as Progress;
        if (alive) {
          setProgress(body);
          setChecked(true);
        }
      } catch {
        if (alive) {
          setProgress(null);
          setChecked(true);
        }
      }
      if (alive) timer = window.setTimeout(tick, 15 * 1000);
    };
    void tick();
    return () => {
      alive = false;
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return { progress, checked };
}

function elapsed(start?: string): string {
  if (!start) return '—';
  const seconds = Math.max(0, Math.round((Date.now() - new Date(start).getTime()) / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m ${String(s).padStart(2, '0')}s`;
}

export function RunLedger({ compact = false }: { compact?: boolean }) {
  const { progress, checked } = useProgress();

  if (!checked) {
    return <span className="font-mono text-[10px] text-ink3">run ledger · checking</span>;
  }

  if (!progress) {
    return <span className="font-mono text-[10px] text-ink3">no active run</span>;
  }

  const tone =
    progress.state === 'complete' ? 'bg-production' : progress.state === 'running' ? 'bg-caution' : 'bg-ink3';

  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-ink3">
      <span className="flex items-center gap-1.5">
        <span className={`h-[5px] w-[5px] rounded-full ${tone}`} aria-hidden />
        {progress.state}
        {progress.phase ? ` · ${progress.phase}` : ''}
      </span>
      <span>{elapsed(progress.started_at)} elapsed</span>
      <span className="num">{(progress.calls_done ?? 0).toLocaleString('en-US')} calls</span>
      <span className="num">{(progress.tokens_done ?? 0).toLocaleString('en-US')} tokens</span>
      {!compact && progress.per_provider && (
        <span>
          {Object.entries(progress.per_provider)
            .map(([name, count]) => `${name} ${count}`)
            .join(' · ')}
        </span>
      )}
      {progress.state === 'complete' && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-[2px] border border-rule px-1.5 py-[1px] text-[9.5px] text-ink2 hover:border-ink3 hover:text-ink"
        >
          reload export
        </button>
      )}
    </span>
  );
}
