import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Guards the run-mode (R-17) wiring so a new agent or skill cannot silently skip it.
const REPO = path.resolve(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(path.join(REPO, rel), 'utf8');

describe('run scope (R-17) wiring', () => {
  it('has the spec and the rule', () => {
    expect(existsSync(path.join(REPO, 'instructions/run-scope.md'))).toBe(true);
    expect(read('instructions/rules.md')).toContain('## R-17');
    expect(read('instructions/README.md')).toContain('run-scope.md');
  });

  it('every agent points to run-scope.md', () => {
    const agents = readdirSync(path.join(REPO, '.claude/agents')).filter((f) => f.endsWith('.md'));
    expect(agents.length).toBeGreaterThanOrEqual(11);
    for (const a of agents) expect(read(`.claude/agents/${a}`), a).toContain('run-scope.md');
  });

  it('every step skill that handles story mode also handles run mode', () => {
    const skills = readdirSync(path.join(REPO, '.claude/skills'));
    for (const s of skills) {
      const text = read(`.claude/skills/${s}/SKILL.md`);
      if (text.includes('story-scope.md')) expect(text, s).toContain('run-scope.md');
    }
  });

  it('the agent message schema carries a validated run id', () => {
    const schema = JSON.parse(read('instructions/schemas/agent-message.schema.json'));
    expect(schema.properties.run.pattern).toBe('^run-[0-9]{2,}$');
  });

  it('ships the /new-run skill', () => {
    expect(read('.claude/skills/new-run/SKILL.md')).toContain('name: new-run');
  });
});
