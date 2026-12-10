#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const DATASETS = {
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

const rows = Object.entries(DATASETS).map(([dataset, file]) => {
  const target = path.join('public', 'run', file);
  return { dataset, file: target, source: fs.existsSync(target) ? 'recorded' : 'interim' };
});

const width = Math.max(...rows.map((r) => r.dataset.length));
console.log('dataset'.padEnd(width), 'source'.padEnd(9), 'file');
for (const row of rows) {
  console.log(row.dataset.padEnd(width), row.source.padEnd(9), row.file);
}

const interim = rows.filter((r) => r.source === 'interim');
if (interim.length > 0) {
  console.log(`\n${interim.length} dataset(s) still read interim values.`);
} else {
  console.log('\nAll datasets read recorded exports.');
}

if (process.argv.includes('--release') && interim.length > 0) {
  console.error('\nRelease build blocked: every dataset must be recorded.');
  process.exit(1);
}
