import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 30000 });

const REPO = path.resolve(import.meta.dirname, '..');
const SHELL = process.platform === 'win32' ? 'powershell' : 'pwsh';
const shellAvailable = spawnSync(SHELL, ['-NoProfile', '-Command', '1']).status === 0;
const HOOKS = ['run-scope', 'block-secrets', 'scan-written-secrets', 'enforce-budget', 'check-step-artifacts'];

let root: string;

// Hooks cd to the repo root derived from their own location: run copies in a temp tree.
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'run-scope-'));
  for (const rel of [...HOOKS.map((h) => `.claude/hooks/${h}.ps1`), '.claude/scripts/pipeline-state.ps1']) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    copyFileSync(path.join(REPO, rel), path.join(root, rel));
  }
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function runHook(name: string, payload: object, env: Record<string, string> = {}) {
  const script = path.join(root, `.claude/hooks/${name}.ps1`);
  const r = spawnSync(SHELL, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_STORY_ID: '', CLAUDE_RUN_ID: '', CLAUDE_AGENT_NAME: '', ...env },
  });
  return { code: r.status, err: r.stderr };
}

function newRun() {
  const script = path.join(root, '.claude/scripts/pipeline-state.ps1');
  return spawnSync(SHELL, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, 'new-run'], { encoding: 'utf8', env: { ...process.env, CLAUDE_RUN_ID: '' } });
}

const at = (...p: string[]) => path.join(root, ...p);
const secretRead = { tool_name: 'Read', tool_input: { file_path: '.env' } };

describe.skipIf(!shellAvailable)('run scope - logging hooks', () => {
  it('block-secrets still blocks, and logs into the active run trace folder', () => {
    expect(runHook('block-secrets', secretRead, { CLAUDE_RUN_ID: 'run-03' }).code).toBe(2);
    expect(existsSync(at('docs/runs/run-03/traces/pipeline.log'))).toBe(true);
    expect(existsSync(at('docs/traces/pipeline.log'))).toBe(false);
  });

  it('logs to legacy docs/traces with no run or a malformed run id, and still blocks', () => {
    expect(runHook('block-secrets', secretRead).code).toBe(2);
    expect(runHook('block-secrets', secretRead, { CLAUDE_RUN_ID: '../evil' }).code).toBe(2);
    expect(existsSync(at('docs/traces/pipeline.log'))).toBe(true);
    expect(existsSync(at('docs/evil'))).toBe(false);
  });

  it('scan-written-secrets logs a detected secret into the run trace folder', () => {
    const file = at('leak.ts');
    // Built at runtime so this source file itself holds no secret-shaped literal.
    const fake = `const ${'api' + 'Key'} = "${'x'.repeat(12)}";\n`;
    writeFileSync(file, fake);
    const r = runHook('scan-written-secrets', { tool_name: 'Write', tool_input: { file_path: file } }, { CLAUDE_RUN_ID: 'run-03' });
    expect(r.code).toBe(2);
    expect(existsSync(at('docs/runs/run-03/traces/pipeline.log'))).toBe(true);
  });

  it('enforce-budget keeps its counter and signals inside the run trace folder', () => {
    const big = { tool_name: 'Write', tool_input: { content: 'x'.repeat(60000) }, tool_response: {} };
    const env = { CLAUDE_RUN_ID: 'run-03', CLAUDE_AGENT_NAME: 'pr-author', CLAUDE_TRACE_ID: 't1' };
    expect(runHook('enforce-budget', big, env).code).toBe(2);
    expect(existsSync(at('docs/runs/run-03/traces/budget-t1-pr-author.txt'))).toBe(true);
    expect(existsSync(at('docs/traces'))).toBe(false);
  });

  it('the Stop hook reports the active run state without failing', () => {
    expect(newRun().status).toBe(0);
    const r = runHook('check-step-artifacts', {}, { CLAUDE_RUN_ID: 'run-01' });
    expect(r.code).toBe(0);
    expect(r.err).toContain('SDLC progress');
    expect(r.err).toContain('Step 0');
  });
});
