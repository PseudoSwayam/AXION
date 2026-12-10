import { motion, useReducedMotion } from 'framer-motion';

/**
 * True-structure empty state for a dataset that has no values yet.
 * When the export resolves, cells populate with a 40ms stagger.
 */
export function AwaitingGrid({
  rows,
  columns,
  file,
  resolved,
  values,
}: {
  rows: string[];
  columns: string[];
  file: string;
  resolved: boolean;
  values?: number[][];
}) {
  const reduce = useReducedMotion();
  return (
    <div className="border border-rule bg-paper p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink3">
          awaiting export · {file}
        </span>
        <span className="font-mono text-[9.5px] text-ink3">
          {rows.length} × {columns.length} cells
        </span>
      </div>
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[560px] gap-[2px]"
          style={{ gridTemplateColumns: `150px repeat(${columns.length}, minmax(0, 1fr))` }}
        >
          <div />
          {columns.map((c) => (
            <div key={c} className="px-1 pb-1 text-center font-mono text-[9px] text-ink3">
              {c}
            </div>
          ))}
          {rows.map((r, ri) => (
            <div key={r} className="contents">
              <div className="flex items-center pr-2 font-mono text-[10px] text-ink2">{r}</div>
              {columns.map((c, ci) => {
                const value = values?.[ri]?.[ci];
                const filled = resolved && typeof value === 'number';
                return (
                  <motion.div
                    key={`${r}-${c}`}
                    initial={false}
                    animate={{ opacity: 1 }}
                    transition={{ duration: reduce ? 0 : 0.18, delay: reduce ? 0 : (ri * columns.length + ci) * 0.04 }}
                    className={`flex h-9 items-center justify-center font-mono text-[10px] ${
                      filled
                        ? 'text-ink'
                        : 'text-ink3'
                    }`}
                    style={
                      filled
                        ? { background: `rgba(47, 93, 138, ${0.06 + (value ?? 0) * 0.5})` }
                        : {
                            backgroundImage:
                              'repeating-linear-gradient(135deg, #EFE7D9 0, #EFE7D9 3px, transparent 3px, transparent 7px)',
                            border: '1px dashed #E4DACB',
                          }
                    }
                  >
                    {filled ? value.toFixed(2) : '—'}
                  </motion.div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[11.5px] leading-[18px] text-ink3">
        The grid keeps its final shape. Cells fill when the export lands in public/run and passes the schema.
      </p>
    </div>
  );
}
