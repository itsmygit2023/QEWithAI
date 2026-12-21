import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 30000 });

const REPO = path.resolve(import.meta.dirname, '..');
const SHELL = process.platform === 'win32' ? 'powershell' : 'pwsh';
const shellAvailable = spawnSync(SHELL, ['-NoProfile', '-Command', '1']).status === 0;

const SECTIONS = {
  requirements: '<!-- agent: requirements-analyst | version: 2026-12-21 | step: 1 | trace: t -->\n## Overview\n## Functional\nFR-1\nNFR-1\n## Assumptions\n',
};

let root: string;

// Hooks and the state script cd to the repo root derived from their own location: run copies in a temp tree.
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'story-isolation-'));
  for (const rel of ['.claude/hooks/validate-agent-output.ps1', '.claude/scripts/pipeline-state.ps1']) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    copyFileSync(path.join(REPO, rel), path.join(root, rel));
  }
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function hookWrite(file: string, content: string, env: Record<string, string> = {}) {
  const script = path.join(root, '.claude/hooks/validate-agent-output.ps1');
  const input = JSON.stringify({ tool_name: 'Write', tool_input: { file_path: file, content } });
  const r = spawnSync(SHELL, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], {
    input, encoding: 'utf8', env: { ...process.env, CLAUDE_STORY_ID: '', CLAUDE_AGENT_NAME: '', ...env },
  });
  return { code: r.status, err: r.stderr };
}

function stateCmd(...args: string[]) {
  const script = path.join(root, '.claude/scripts/pipeline-state.ps1');
  const r = spawnSync(SHELL, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

describe.skipIf(!shellAvailable)('R-16 story isolation - validate-agent-output hook', () => {
  it('allows a story to write its own folder', () => {
    const r = hookWrite('docs/stories/QWAC-2/requirements.md', SECTIONS.requirements, { CLAUDE_STORY_ID: 'QWAC-2' });
    expect(r.code).toBe(0);
  });

  it('blocks a story from writing the shared step artifact', () => {
    const r = hookWrite('docs/requirements.md', SECTIONS.requirements, { CLAUDE_STORY_ID: 'QWAC-2' });
    expect(r.code).toBe(2);
    expect(r.err).toContain('R-16');
  });

  it("blocks a story from writing another story's folder", () => {
    const r = hookWrite('docs/stories/QWAC-1/requirements.md', SECTIONS.requirements, { CLAUDE_STORY_ID: 'QWAC-2' });
    expect(r.code).toBe(2);
    expect(r.err).toContain('R-16');
  });

  it('lets only pr-author fold the story delta into the baseline architecture', () => {
    const arch = '<!-- agent: x | version: 2026-12-21 | step: 8 | trace: t -->\n## A\n```mermaid\n```\nFR-1\n## Technology\n## Error\n## Traceability\n## Risks\n';
    const other = hookWrite('docs/architecture.md', arch, { CLAUDE_STORY_ID: 'QWAC-2', CLAUDE_AGENT_NAME: 'architect' });
    expect(other.code).toBe(2);
    const pr = hookWrite('docs/architecture.md', arch, { CLAUDE_STORY_ID: 'QWAC-2', CLAUDE_AGENT_NAME: 'pr-author' });
    expect(pr.code).toBe(0);
  });

  it('applies the required-section check to story-scoped artifacts', () => {
    const header = '<!-- agent: requirements-analyst | version: 2026-12-21 | step: 1 | trace: t -->\n';
    const r = hookWrite('docs/stories/QWAC-2/requirements.md', header + '## Overview\n', { CLAUDE_STORY_ID: 'QWAC-2' });
    expect(r.code).toBe(2);
    expect(r.err).toContain('missing required sections');
  });

  it('R-14 checks the story folder, not the shared docs, before allowing src/ writes', () => {
    writeFileSync(path.join(root, 'placeholder'), '');
    mkdirSync(path.join(root, 'docs'), { recursive: true });
    writeFileSync(path.join(root, 'docs/design-review.md'), 'x');
    writeFileSync(path.join(root, 'docs/impl-plan.md'), 'x');
    const blocked = hookWrite('src/backend/src/new-thing.ts', 'export {}', { CLAUDE_STORY_ID: 'QWAC-2' });
    expect(blocked.code).toBe(2);
    expect(blocked.err).toContain('docs/stories/QWAC-2/design-review.md');
  });

  it('rejects a malformed CLAUDE_STORY_ID', () => {
    const r = hookWrite('docs/stories/x/requirements.md', 'x', { CLAUDE_STORY_ID: '../x' });
    expect(r.code).toBe(2);
    expect(r.err).toContain('CLAUDE_STORY_ID');
  });
});

describe.skipIf(!shellAvailable)('pipeline-state.ps1 - story paths and wrong-file guard', () => {
  it('paths -Story prints story-scoped documents and shared code paths', () => {
    const { out } = stateCmd('paths', '-Story', 'QWAC-2');
    expect(out).toContain('Step 1  docs/stories/QWAC-2/requirements.md');
    expect(out).toContain('Step 7  docs/stories/QWAC-2/verification-report.md');
    expect(out).toContain('Step 5  src/backend/src/app.ts');
  });

  it('refuses Step 1-8 updates without -Story once a story pipeline exists, but allows Step 0', () => {
    stateCmd('init');
    stateCmd('init', '-Story', 'QWAC-1');
    const refused = stateCmd('set', '-Step', '1', '-Status', 'in_progress');
    expect(refused.code).not.toBe(0);
    expect(refused.err).toContain('-Story');
    expect(stateCmd('set', '-Step', '0', '-Status', 'skipped').code).toBe(0);
  });
});
