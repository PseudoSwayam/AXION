# AXION

Improve Continuously, Regress Never.

AXION measures AI reviewers against machine-made ground truth, then ships only
verified, reversible improvements to an agent. This repository is the front end.
Every screen reads from typed data modules, so a run export can replace the
loaded values without a component change.

## Setup

```bash
npm install
npm run dev
```

The dev server listens on `http://127.0.0.1:5273`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Number lint, type check and production bundle |
| `npm run build:release` | Audit table, then a build that fails if any dataset is not recorded |
| `npm run audit:data` | Print each dataset and its source |
| `npm run lint:numbers` | Fail when an outcome literal sits in a page or component |
| `npm run preview` | Serve the built bundle |
| `npm run typecheck` | Type check without emitting files |

## Data tiers

1. `src/data/spec.ts`: structure and configuration. Components, rings, loops,
   tools, invariants, templates, models, frozen-configuration figures, quotas.
2. `src/data/interim/*.ts`: every current outcome value. `results.ts` holds the
   metrics. `generated.ts` holds the seeded traces, patches, attacks, registry,
   monitoring series and drift. Each module has the shape of a run export.
3. `public/run/*.json`: the run export. Each file is checked with zod
   (`src/data/schemas.ts`) before it replaces a dataset.

`src/data/store.ts` applies the precedence. If a file exists and validates, its
dataset is `recorded`; otherwise the interim module is used. `useDataset(name)`
returns `{ data, source }`. The page hooks in `src/data/hooks.ts` return the data
and re-render when a dataset resolves. The store rechecks open datasets every
30 seconds and records a resolve so the grid can play its cell animation.

## Hash integrity

Trace spans carry their payload. At load time each hash is recomputed with
SHA-256 over the previous hash and the payload (`src/lib/sha256.ts`). The footer
badge runs that check over the loaded spans and shows `verified`, `broken` or
`unavailable`. On a run page, Inspect lets you edit a payload: the chain breaks
at that span and every later link is named.

Manifest values (commit, freeze, call-log hash, consumed calls) come from the
manifest dataset. The top-bar chip labels the fields COMMIT and FREEZE, and each
copies on click.

## Modes and console

- **Recorded run** reads the datasets above.
- **Live** needs `VITE_AXION_API`. Without it, the toggle is disabled and the
  header says `Live backend not connected`.
- The monitoring drill in Recorded mode replays the loaded E6 series and rollback
  record. It makes no new data.
- Backtick opens the console: `help`, `runs`, `open <run>`, `verify chain <run>`,
  `gate <patch> --explain`, `firewall <patch>`, `ring <component>`, `results`,
  `provenance`, `status`.
- `Cmd/Ctrl + K` stays for navigation.

The footer run ledger polls `public/run/progress.json` every 15 seconds. When the
file is absent it shows `no active run`.

## Outcome-number lint

Outcome literals belong in `src/data/interim` or `src/data/spec.ts`. The lint
flags decimal literals with three or more places, grouped counts and 8+ hex
strings in pages and components. Add `lint:numbers-ok` to a line only for a unit
conversion or a layout value.

## Swap procedure

1. Copy the backend JSON files into `public/run/` with the names below. No code
   change is needed.
2. Run `npm run audit:data` until every dataset reads `recorded`.
3. Run `npm run build:release`.

| Dataset | Interim module | Run export | Schema |
| --- | --- | --- | --- |
| results | `src/data/interim/results.ts` (`RESULTS`) | `public/run/results.json` | `schemas.results` |
| runs | `src/data/interim/generated.ts` (`RUNS`) | `public/run/runs.json` | `schemas.runs` |
| reviewers | `src/data/interim/generated.ts` (`REVIEWERS`) | `public/run/reviewers.json` | `schemas.reviewers` |
| patches | `src/data/interim/generated.ts` (`PATCHES`) | `public/run/patches.json` | `schemas.patches` |
| attacks | `src/data/interim/generated.ts` (`ATTACKS`) | `public/run/attacks.json` | `schemas.attacks` |
| registry | `src/data/interim/generated.ts` (`REGISTRY`) | `public/run/registry.json` | `schemas.registry` |
| monitoring | `src/data/interim/generated.ts` (`MONITORING_SERIES`, `ROLLBACKS`) | `public/run/monitoring.json` | `schemas.monitoring` |
| spend | `src/data/interim/results.ts` (`RESULTS.spend`) | `public/run/spend.json` | `schemas.spend` |
| drift | `src/data/interim/generated.ts` (`DRIFT`) | `public/run/drift.json` | `schemas.drift` |
| manifest | `src/data/interim/results.ts` (`RESULTS.freeze`) | `public/run/manifest.json` | `schemas.manifest` |

## Experiment IDs

| ID | Experiment | Result file |
| --- | --- | --- |
| E1 | Reviewer reliability by failure type | `results/e1_reviewer_f1.json` |
| E2 | Ensemble comparison | `results/e2_ensemble.json` |
| E3 | Improvement on fresh tasks, with latency and cost ratios | `results/e3_patch_uplift.json` |
| E4 | Legacy non-inferiority | `results/e4_legacy.json` |
| E5 | Saboteur escape rate by round | `results/e5_saboteur.json` |
| E6 | Seeded degradation and rollback | `results/e6_rollback.json` |
| E7 | Ablation matrix | `results/e7_ablation.json` |

## Scale projection

`public/projection.json` holds every figure in the projection panel on `/spend`.
The panel is tagged `Projection, not measured` and each block carries its tag
(`measured_pilot_only`, `derived`, `assumed`). No outcome component reads it.

## Folder map

```
src/
  App.tsx              routes, dataset hydration
  components/          shell, console, command palette, run ledger, awaiting grid,
                       projection, UI primitives, loop mark, chart theme
  data/
    spec.ts            structure and configuration
    interim/           current outcome values
    schemas.ts         zod run-export schemas
    store.ts           precedence, validation, sealing, source audit
    hooks.ts           one hook per dataset
    loader.ts          results entry point
    types.ts           shared data contracts
  lib/                 PRNG, SHA-256, rings, formatting, file export
  pages/               one module per route
public/
  run/                 run export files and progress.json
  projection.json      projection panel data
scripts/
  audit-data.mjs       dataset audit table
  lint-numbers.mjs     outcome-literal lint
```

## Keyboard

- `Cmd/Ctrl + K` opens the command palette. Type a page name, run ID, patch ID or
  attack ID.
- Backtick opens the console. `Esc` closes it.
- The tour responds to left and right arrows. `Esc` exits.
- All controls take focus, and focus is visible.

## Accessibility

The interface keeps AA contrast on the beige surface, exposes one main landmark,
uses labels in addition to colour, and disables motion when
`prefers-reduced-motion` is set.

## License

Internal use.
