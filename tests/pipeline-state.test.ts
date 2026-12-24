import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Each case spawns PowerShell several times (~0.5s each), so the 5s default is too tight.
vi.setConfig({ testTimeout: 30000 });

const SCRIPT_SRC = path.resolve(import.meta.dirname, '../.claude/scripts/pipeline-state.ps1');
const SHELL = process.platform === 'win32' ? 'powershell' : 'pwsh';
const shellAvailable = spawnSync(SHELL, ['-NoProfile', '-Command', '1']).status === 0;

let root: string;

// The script cd's to the repo root derived from its own location, so run a copy inside a temp tree.
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'pipeline-state-'));
  mkdirSync(path.join(root, '.claude/scripts'), { recursive: true });
  mkdirSync(path.join(root, 'docs'), { recursive: true });
  copyFileSync(SCRIPT_SRC, path.join(root, '.claude/scripts/pipeline-state.ps1'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function run(...args: string[]) {
  const script = path.join(root, '.claude/scripts/pipeline-state.ps1');
  const r = spawnSync(SHELL, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const storyFile = (key: string) => path.join(root, 'docs/stories', key, 'pipeline-state.json');
const readState = (file: string): State => JSON.parse(readFileSync(file, 'utf8'));
type Step = { step: number; status: string; artifact: string; note: string | null; retry_count: number; blocked_on: string | null; blocked_since: string | null };
type State = { schema_version: number; story?: string; trace_id: string; steps: Step[] };
const stepOf = (state: State, n: number) => state.steps.find((s) => s.step === n) as Step;

describe.skipIf(!shellAvailable)('pipeline-state.ps1 - per-story pipelines', () => {
  it('init -Story creates an isolated Steps 1-8 state with story-scoped doc paths', () => {
    expect(run('init', '-Story', 'QWAC-1').code).toBe(0);
    const state = readState(storyFile('QWAC-1'));
    expect(state.schema_version).toBe(2);
    expect(state.story).toBe('QWAC-1');
    expect(state.trace_id).toMatch(/^run-QWAC-1-\d{8}$/);
    expect(state.steps.map((s) => s.step)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(stepOf(state, 1).artifact).toBe('docs/stories/QWAC-1/requirements.md');
    expect(state.steps.every((s) => s.status === 'pending')).toBe(true);
    expect(existsSync(path.join(root, 'docs/pipeline-state.json'))).toBe(false);
  });

  it('a blocked story does not stop another story from starting Step 1', () => {
    run('init', '-Story', 'QWAC-1');
    run('init', '-Story', 'QWAC-2');
    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'in_progress');
    const blocked = run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'blocked', '-BlockedOn', 'BA Priya', '-Note', 'Clarify guest checkout');
    expect(blocked.code).toBe(0);

    expect(run('set', '-Story', 'QWAC-2', '-Step', '1', '-Status', 'in_progress').code).toBe(0);
    expect(stepOf(readState(storyFile('QWAC-2')), 1).status).toBe('in_progress');
    const s1 = stepOf(readState(storyFile('QWAC-1')), 1);
    expect(s1.status).toBe('blocked');
    expect(s1.blocked_on).toBe('BA Priya');
    expect(s1.blocked_since).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(s1.note).toBe('Clarify guest checkout');
  });

  it('a blocked step still gates later steps of the same story (R-05)', () => {
    run('init', '-Story', 'QWAC-1');
    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'in_progress');
    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'blocked', '-BlockedOn', 'BA');
    const r = run('set', '-Story', 'QWAC-1', '-Step', '2', '-Status', 'in_progress');
    expect(r.code).not.toBe(0);
    expect(r.err).toContain('R-05');
  });

  it('blocking requires -BlockedOn, and resuming clears the blocker fields', () => {
    run('init', '-Story', 'QWAC-1');
    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'in_progress');
    const missing = run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'blocked');
    expect(missing.code).not.toBe(0);
    expect(missing.err).toContain('-BlockedOn');

    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'blocked', '-BlockedOn', 'BA');
    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'in_progress');
    const s1 = stepOf(readState(storyFile('QWAC-1')), 1);
    expect(s1.status).toBe('in_progress');
    expect(s1.blocked_on).toBeNull();
    expect(s1.blocked_since).toBeNull();
  });

  it('rejects invalid story keys and Step 0 inside a story', () => {
    const bad = run('init', '-Story', '../evil');
    expect(bad.code).not.toBe(0);
    expect(bad.err).toContain('invalid -Story');
    run('init', '-Story', 'QWAC-1');
    const step0 = run('set', '-Story', 'QWAC-1', '-Step', '0', '-Status', 'skipped');
    expect(step0.code).not.toBe(0);
    expect(step0.err).toContain('unknown step');
  });

  it('stories lists every story with its current step and blocker', () => {
    run('init', '-Story', 'QWAC-1');
    run('init', '-Story', 'QWAC-2');
    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'in_progress');
    run('set', '-Story', 'QWAC-1', '-Step', '1', '-Status', 'blocked', '-BlockedOn', 'BA Priya');
    const { out } = run('stories');
    expect(out).toMatch(/QWAC-1\s+Step 1 Requirements\s+blocked\s+\(blocked on BA Priya/);
    expect(out).toMatch(/QWAC-2\s+Step 1 Requirements\s+pending/);
  });
});

describe.skipIf(!shellAvailable)('pipeline-state.ps1 - project pipeline (legacy scope)', () => {
  it('still runs Steps 0-8 without -Story and persists -Note', () => {
    run('init');
    const state = readState(path.join(root, 'docs/pipeline-state.json'));
    expect(state.steps).toHaveLength(9);
    expect(state.story).toBeUndefined();
    run('set', '-Step', '0', '-Status', 'skipped', '-Note', 'Human skipped Step 0');
    expect(stepOf(readState(path.join(root, 'docs/pipeline-state.json')), 0).note).toBe('Human skipped Step 0');
  });

  it('init upgrades a schema v1 file to v2 without losing step data', () => {
    const v1 = {
      schema_version: 1, trace_id: 't', updated_at: 'x', current_step: 0,
      steps: [{ step: 0, name: 'Jira stories', agent: 'jira-story-writer', artifact: 'docs/jira-stories.md',
        status: 'unverified', retry_count: 2, approved_at: null, commit: null, note: 'n', updated_at: 'x' }],
    };
    const file = path.join(root, 'docs/pipeline-state.json');
    writeFileSync(file, JSON.stringify(v1));
    expect(run('init').code).toBe(0);
    const state = readState(file);
    expect(state.schema_version).toBe(2);
    expect(state.trace_id).toBe('t');
    const s0 = stepOf(state, 0);
    expect(s0.retry_count).toBe(2);
    expect(s0.status).toBe('unverified');
    expect(s0.blocked_on).toBeNull();
  });
});

const runFile = (id: string, ...rest: string[]) => path.join(root, 'docs/runs', id, ...rest);

describe.skipIf(!shellAvailable)('pipeline-state.ps1 - run folders', () => {
  it('without a run, paths stay exactly the legacy ones', () => {
    run('init');
    expect(existsSync(path.join(root, 'docs/pipeline-state.json'))).toBe(true);
    expect(existsSync(path.join(root, 'docs/runs'))).toBe(false);
    expect(run('paths').out).toContain('docs/requirements.md');
  });

  it('new-run creates run-01, then run-02, and points CURRENT at the latest', () => {
    expect(run('new-run').code).toBe(0);
    expect(run('new-run').code).toBe(0);
    const state = readState(runFile('run-02', 'pipeline-state.json'));
    expect(state.trace_id).toMatch(/^run-02-\d{8}$/);
    expect(stepOf(state, 1).artifact).toBe('docs/runs/run-02/requirements.md');
    expect(existsSync(runFile('run-01', 'pipeline-state.json'))).toBe(true);
    expect(existsSync(runFile('run-02', 'traces'))).toBe(true);
    expect(readFileSync(path.join(root, 'docs/runs/CURRENT'), 'utf8').trim()).toBe('run-02');
    expect(run('runs').out).toMatch(/\* run-02/);
  });

  it('writes a manifest per run that tracks status, agents and skills used', () => {
    run('new-run');
    const file = runFile('run-01', 'manifest.json');
    const manifest = () => JSON.parse(readFileSync(file, 'utf8'));
    expect(manifest()).toMatchObject({ run_id: 'run-01', status: 'pending', agents_used: [], skills_used: [] });
    run('set', '-Run', 'run-01', '-Step', '0', '-Status', 'in_progress');
    expect(manifest()).toMatchObject({ status: 'in_progress', agents_used: ['jira-story-writer'], skills_used: ['create-stories'] });
    expect(run('manifest').code).not.toBe(0); // needs a run id
    expect(run('manifest', '-Run', 'run-01').code).toBe(0);
  });

  it('runs are isolated: a step set in run-01 does not touch run-02 or the legacy file', () => {
    run('new-run');
    run('new-run');
    expect(run('set', '-Run', 'run-01', '-Step', '0', '-Status', 'in_progress').code).toBe(0);
    expect(stepOf(readState(runFile('run-01', 'pipeline-state.json')), 0).status).toBe('in_progress');
    expect(stepOf(readState(runFile('run-02', 'pipeline-state.json')), 0).status).toBe('pending');
    expect(existsSync(path.join(root, 'docs/pipeline-state.json'))).toBe(false);
  });

  it('story pipelines nest inside their run, with run-qualified trace ids', () => {
    run('new-run');
    expect(run('init', '-Run', 'run-01', '-Story', 'QWAC-1').code).toBe(0);
    const file = runFile('run-01', 'stories/QWAC-1/pipeline-state.json');
    const state = readState(file);
    expect(state.trace_id).toMatch(/^run-01-QWAC-1-\d{8}$/);
    expect(stepOf(state, 1).artifact).toBe('docs/runs/run-01/stories/QWAC-1/requirements.md');
    expect(existsSync(path.join(root, 'docs/stories'))).toBe(false);
  });

  it('story-only guard applies per run: a story in run-01 does not block project steps in run-02', () => {
    run('new-run');
    run('new-run');
    run('init', '-Run', 'run-01', '-Story', 'QWAC-1');
    expect(run('set', '-Run', 'run-01', '-Step', '1', '-Status', 'in_progress').code).not.toBe(0);
    run('set', '-Run', 'run-02', '-Step', '0', '-Status', 'skipped');
    expect(run('set', '-Run', 'run-02', '-Step', '1', '-Status', 'in_progress').code).toBe(0);
  });

  it('CLAUDE_RUN_ID selects the run when -Run is omitted', () => {
    run('new-run');
    const script = path.join(root, '.claude/scripts/pipeline-state.ps1');
    const r = spawnSync(SHELL, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, 'paths'], {
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_RUN_ID: 'run-01' },
    });
    expect(r.stdout).toContain('docs/runs/run-01/requirements.md');
  });

  it('rejects a run id that is not run-NN (blocks path traversal) and new-run with -Run', () => {
    expect(run('init', '-Run', '../evil').code).not.toBe(0);
    expect(run('init', '-Run', 'run-1x').code).not.toBe(0);
    expect(run('new-run', '-Run', 'run-01').code).not.toBe(0);
  });
});
