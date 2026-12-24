import axe from 'axe-core';

/**
 * Runs axe-core on the rendered DOM and returns one readable line per violation.
 * The colour-contrast rule is excluded because jsdom has no layout or canvas, so axe cannot
 * compute it (it would only report "incomplete").
 */
export async function axeViolations(container: HTMLElement): Promise<string[]> {
  const { violations } = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  return violations.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}
