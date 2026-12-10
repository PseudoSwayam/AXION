/**
 * Seeded run artefacts (traces, patches, attacks, registry, monitoring).
 * Values live in src/data/interim/generated.ts and are replaced at load time by
 * public/run/<dataset>.json when those files validate.
 */
export * from './interim/generated';
