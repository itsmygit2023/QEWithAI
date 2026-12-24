// Pipeline gate: runs BOTH backend and frontend test suites and exits 0 only when
// the combined pass rate is above THRESHOLD (80%). Covers all backend and frontend tests (373 at last verification).
// Usage: node tests/check-pass-rate.mjs   (from repo root)
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const THRESHOLD = 80;
const root    = path.resolve(import.meta.dirname, '..');
const backend  = path.join(root, 'src', 'backend');
const frontend = path.join(root, 'src', 'frontend');
const outB = path.join(root, 'docs', 'traces', 'test-results-backend.json');
const outF = path.join(root, 'docs', 'traces', 'test-results-frontend.json');
mkdirSync(path.dirname(outB), { recursive: true });

function runVitest(cwd, outputFile) {
  return spawnSync(
    'npx',
    ['vitest', 'run', '--reporter=json', `--outputFile=${outputFile}`],
    { cwd, stdio: 'inherit', shell: true },
  );
}

console.log('\n── Backend tests ──');
runVitest(backend, outB);
console.log('\n── Frontend tests ──');
runVitest(frontend, outF);

function readReport(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

const rB = readReport(outB);
const rF = readReport(outF);

if (!rB && !rF) {
  console.error('GATE FAILED: no test results found in either backend or frontend.');
  process.exit(1);
}

const passed = (rB?.numPassedTests ?? 0) + (rF?.numPassedTests ?? 0);
const total  = (rB?.numTotalTests  ?? 0) + (rF?.numTotalTests  ?? 0);

if (!total) {
  console.error('GATE FAILED: no tests were counted (backend + frontend total = 0).');
  process.exit(1);
}

const rate = (passed / total) * 100;
// Root pipeline tests (tests/*.test.ts) must pass too; they guard the run/story isolation rules.
const vitestBin = path.join(backend, 'node_modules', 'vitest', 'vitest.mjs');
console.log('\n── Pipeline tests ──');
const pipeline = spawnSync(process.execPath, [vitestBin, 'run', '--config', path.join(root, 'tests', 'vitest.config.mjs')], { cwd: root, stdio: 'inherit' });
const pass = rate > THRESHOLD && pipeline.status === 0;

console.log(`\nBackend:  ${rB?.numPassedTests ?? '?'}/${rB?.numTotalTests ?? '?'} passed`);
console.log(`Frontend: ${rF?.numPassedTests ?? '?'}/${rF?.numTotalTests ?? '?'} passed`);
console.log(`Combined: ${passed}/${total} = ${rate.toFixed(1)}% (threshold > ${THRESHOLD}%)`);
console.log(pass ? 'GATE PASSED: pipeline may advance to the next step.' : 'GATE FAILED: return to /implement.');
process.exit(pass ? 0 : 1);
