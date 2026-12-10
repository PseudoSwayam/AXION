import { z } from 'zod';

/**
 * Run-export schemas. Each dataset in public/run/<name>.json must validate
 * against the matching schema before it replaces the interim module.
 * Unknown fields are kept so a newer export never needs a code change.
 */
const anyObject = z.object({}).passthrough();

const span = z
  .object({
    seq: z.number(),
    payload: z.string(),
    prevHash: z.string(),
    hash: z.string(),
  })
  .passthrough();

const run = z
  .object({
    id: z.string(),
    trace: z
      .object({
        spans: z.array(span),
        verdicts: z.array(anyObject),
        invariants: z.array(anyObject),
      })
      .passthrough(),
  })
  .passthrough();

export const schemas = {
  results: z
    .object({
      freeze: z
        .object({ hash: z.string().min(8), commit: z.string(), calls: z.number(), models: z.number() })
        .passthrough(),
      headline: anyObject,
      successCriteria: z.array(anyObject),
    })
    .passthrough(),
  runs: z.array(run),
  reviewers: z.array(z.object({ id: z.string(), weight: z.number() }).passthrough()),
  patches: z.array(z.object({ id: z.string(), uplift: z.number() }).passthrough()),
  attacks: z.array(z.object({ id: z.string(), outcome: z.enum(['blocked', 'escaped']) }).passthrough()),
  registry: z.array(z.object({ version: z.string(), hash: z.string(), parent: z.string().nullable() }).passthrough()),
  monitoring: z
    .object({
      series: z.array(z.object({ t: z.string() }).passthrough()),
      rollbacks: z.array(z.object({ id: z.string() }).passthrough()),
    })
    .passthrough(),
  spend: z.object({ rows: z.array(anyObject) }).passthrough(),
  drift: z.array(z.object({ label: z.string(), v0: z.number(), current: z.number() }).passthrough()),
  manifest: z
    .object({
      commit: z.string(),
      freeze: z.string(),
      calls: z.number(),
      tokens: z.number(),
      models: z.number(),
    })
    .passthrough(),
} as const;

export type DatasetName = keyof typeof schemas;
export const DATASET_NAMES = Object.keys(schemas) as DatasetName[];

export const DATASET_FILES: Record<DatasetName, string> = {
  results: 'results.json',
  runs: 'runs.json',
  reviewers: 'reviewers.json',
  patches: 'patches.json',
  attacks: 'attacks.json',
  registry: 'registry.json',
  monitoring: 'monitoring.json',
  spend: 'spend.json',
  drift: 'drift.json',
  manifest: 'manifest.json',
};
