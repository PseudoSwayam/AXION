import { useSyncExternalStore } from 'react';
import { RESULTS } from './results';
import {
  ATTACKS,
  DRIFT,
  MONITORING_SERIES,
  PATCHES,
  REGISTRY,
  REVIEWERS,
  ROLLBACKS,
  RUNS,
} from './generated';
import { DATASET_FILES, DATASET_NAMES, schemas, type DatasetName } from './schemas';
import { sealSpans } from '../lib/sha256';
import type { Run } from './types';

export type Source = 'recorded' | 'interim';

interface AuditRow {
  dataset: DatasetName;
  file: string;
  source: Source;
}

const interim: Record<DatasetName, unknown> = {
  results: RESULTS,
  runs: RUNS,
  reviewers: REVIEWERS,
  patches: PATCHES,
  attacks: ATTACKS,
  registry: REGISTRY,
  monitoring: { series: MONITORING_SERIES, rollbacks: ROLLBACKS },
  spend: RESULTS.spend,
  drift: DRIFT,
  manifest: {
    commit: RESULTS.freeze.commit,
    freeze: RESULTS.freeze.hash,
    calls: RESULTS.freeze.calls,
    tokens: RESULTS.freeze.tokens,
    models: RESULTS.freeze.models,
    callLogHash: RESULTS.freeze.callLogHash,
    chainHead: RESULTS.freeze.chainHead,
    frozenAt: RESULTS.freeze.frozenAt,
  },
};

const recorded = new Map<DatasetName, unknown>();
const overrides = new Map<DatasetName, unknown>();
const sources = new Map<DatasetName, Source>(DATASET_NAMES.map((n) => [n, 'interim']));
const justResolved = new Set<DatasetName>();
let version = 0;
const listeners = new Set<() => void>();
let started = false;

function notify() {
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function currentVersion() {
  return version;
}

/** Seal every trace with real SHA-256 at load time. Returns new objects. */
async function sealRuns(runs: Run[] | unknown): Promise<Run[]> {
  if (!Array.isArray(runs)) return [];
  return Promise.all(
    (runs as Run[]).map(async (run) => {
      if (!run?.trace?.spans?.length) return run;
      const spans = await sealSpans(run.trace.spans, `${run.id}:root`);
      return { ...run, trace: { ...run.trace, spans } };
    }),
  );
}

async function loadOne(name: DatasetName): Promise<boolean> {
  if (typeof fetch !== 'function') return false;
  const file = `${import.meta.env.BASE_URL}run/${DATASET_FILES[name]}`;
  let response: Response;
  try {
    response = await fetch(file, { headers: { accept: 'application/json' } });
  } catch {
    return false;
  }
  if (!response.ok) return false;
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return false;
  }
  const parsed = schemas[name].safeParse(body);
  if (!parsed.success) {
    console.warn(`run export ${DATASET_FILES[name]} did not validate and was ignored`);
    return false;
  }
  if (name === 'runs') {
    recorded.set(name, await sealRuns(parsed.data));
  } else {
    recorded.set(name, parsed.data);
  }
  if (sources.get(name) !== 'recorded') {
    sources.set(name, 'recorded');
    justResolved.add(name);
  }
  return true;
}

/** Load every run export that exists. Datasets without a file keep interim values. */
export async function hydrateDatasets(): Promise<AuditRow[]> {
  await Promise.all(DATASET_NAMES.map((name) => loadOne(name)));
  overrides.set('runs', await sealRuns(getDataset<Run[]>('runs')));
  notify();
  if (typeof window !== 'undefined' && !started) {
    started = true;
    window.setInterval(() => {
      const pending = DATASET_NAMES.filter((n) => sources.get(n) === 'interim');
      if (pending.length === 0) return;
      void Promise.all(pending.map((n) => loadOne(n))).then((results) => {
        if (results.some(Boolean)) notify();
      });
    }, 30_000);
  }
  return auditRows();
}

export function getDataset<T>(name: DatasetName): T {
  if (recorded.has(name)) return recorded.get(name) as T;
  if (overrides.has(name)) return overrides.get(name) as T;
  return interim[name] as T;
}

export function getSource(name: DatasetName): Source {
  return sources.get(name) ?? 'interim';
}

export function wasJustResolved(name: DatasetName): boolean {
  return justResolved.has(name);
}

export function auditRows(): AuditRow[] {
  return DATASET_NAMES.map((dataset) => ({
    dataset,
    file: `public/run/${DATASET_FILES[dataset]}`,
    source: getSource(dataset),
  }));
}

export function useDatasetVersion(): number {
  return useSyncExternalStore(subscribe, currentVersion, currentVersion);
}

/** Per-dataset hook: returns the data in use and where it came from. */
export function useDataset<T>(name: DatasetName): { data: T; source: Source; resolved: boolean } {
  useDatasetVersion();
  return { data: getDataset<T>(name), source: getSource(name), resolved: wasJustResolved(name) };
}

export function useAuditRows(): AuditRow[] {
  useDatasetVersion();
  return auditRows();
}
