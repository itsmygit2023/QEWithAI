// Pipeline gate: runs the /tests suite and exits 0 only when the pass rate is above THRESHOLD (80%).
// Usage: node tests/check-pass-rate.mjs   (from repo root)
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const THRESHOLD = 80;
const root = path.resolve(import.meta.dirname, '..');
const backend = path.join(root, 'src', 'backend');
const out = path.join(root, 'docs', 'traces', 'test-results.json');
mkdirSync(path.dirname(out), { recursive: true });

const run = spawnSync(
  'npx',
  ['vitest', 'run', '--config', '../../tests/vitest.config.mjs', '--reporter=json', `--outputFile=${out}`],
  { cwd: backend, stdio: 'inherit', shell: true },
);

let report;
try { report = JSON.parse(readFileSync(out, 'utf8')); } catch { report = null; }
if (!report || !report.numTotalTests) {
  console.error('GATE FAILED: no test results found (exit ' + run.status + ')');
  process.exit(1);
}

const rate = (report.numPassedTests / report.numTotalTests) * 100;
const pass = rate > THRESHOLD;
console.log(`\nPass rate: ${report.numPassedTests}/${report.numTotalTests} = ${rate.toFixed(1)}% (threshold > ${THRESHOLD}%)`);
console.log(pass ? 'GATE PASSED: pipeline may advance to the next step.' : 'GATE FAILED: return to /implement.');
process.exit(pass ? 0 : 1);
