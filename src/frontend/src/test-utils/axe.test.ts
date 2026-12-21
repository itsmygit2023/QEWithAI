import { describe, it, expect, afterEach } from 'vitest';
import { axeViolations } from './axe';

function mount(html: string): HTMLElement {
  const host = document.createElement('main');
  host.innerHTML = html;
  document.body.appendChild(host);
  return host;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('axeViolations helper (NFR-3 / QWAC-19)', () => {
  it('returns no violations for a labelled control', async () => {
    const host = mount('<label for="x">Name</label><input id="x" type="text" />');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('is not vacuous: reports an unlabelled input', async () => {
    const host = mount('<input type="text" />');
    const violations = await axeViolations(host);
    expect(violations.length).toBeGreaterThan(0);
    expect(violations.join('\n')).toMatch(/label/);
  });
});
