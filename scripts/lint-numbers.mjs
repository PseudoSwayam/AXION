#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

/**
 * Outcome literals belong in src/data/interim or src/data/spec.
 * Flag decimal literals with 3+ places, grouped counts, and 8+ hex strings
 * in page and component files. Add "lint:numbers-ok" to a line to exempt it.
 */
const ROOTS = ['src/pages', 'src/components'];
const TARGETS = ['src/App.tsx', 'src/main.tsx'];
const RULES = [
  { name: 'decimal literal', re: /(?<![\w.])\d+\.\d{3,}(?![\w])/ },
  { name: 'grouped count', re: /(?<![\w.])\d{1,3}(?:_\d{3})+(?![\w])/ },
  { name: 'hash literal', re: /['"`][0-9a-f]{8,}['"`]/ },
];

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
};
for (const root of ROOTS) if (fs.existsSync(root)) walk(root);
for (const target of TARGETS) if (fs.existsSync(target)) files.push(target);

const problems = [];
for (const file of files) {
  fs.readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (line.includes('lint:numbers-ok')) return;
      const probe = line.replace(/\[[^\]]*\]/g, '[]');
      for (const rule of RULES) {
        if (rule.re.test(probe)) {
          problems.push(`${file}:${i + 1}  ${rule.name}: ${line.trim().slice(0, 110)}`);
          break;
        }
      }
    });
}

if (problems.length > 0) {
  console.error('Outcome-number lint failed. Move the value to src/data or exempt the line.\n');
  problems.forEach((p) => console.error(p));
  process.exit(1);
}
console.log(`Outcome-number lint passed: ${files.length} files checked.`);
