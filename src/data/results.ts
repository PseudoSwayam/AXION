/**
 * Outcome metrics. Components read these through src/data/hooks.ts.
 * Values live in src/data/interim/results.ts and are replaced at load time by
 * public/run/results.json when that file validates.
 */
export * from './interim/results';
