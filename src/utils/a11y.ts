import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { DefectInfo } from './defects';

/** The standard we test against: WCAG 2.1, levels A and AA (the common legal baseline). */
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export type AccessibilityDefect = DefectInfo & { readonly axeRule: string };

type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;
type Violation = AxeResults['violations'][number];

/**
 * Scans the current page with axe and enforces an accessibility "ratchet":
 *
 * 1. Any violated rule that is NOT a known, documented defect fails the test (no regressions).
 * 2. Any known defect that is no longer found fails the test softly (update the list, so the
 *    report never claims a defect that has been fixed).
 *
 * Known violations are not hidden: each one is added to the report as a `defect` annotation,
 * and a readable summary plus the full axe JSON are attached for every scan.
 *
 * Why not test.fail() like the functional defects? A page that is expected to fail would also
 * hide any NEW violation. The ratchet still catches those.
 *
 * Trade-off: matching is per rule, not per element. A second unlabelled field on a page that
 * already has one is not caught. Counting elements instead would be stricter but brittle,
 * because counts change with data (e.g. calendar days per month).
 */
export async function expectNoNewAccessibilityViolations(
  page: Page,
  { pageName, knownDefects }: { pageName: string; knownDefects: AccessibilityDefect[] },
): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const knownByRule = new Map(knownDefects.map((defect) => [defect.axeRule, defect]));

  await attachReport(pageName, results, knownByRule);

  const foundRules = results.violations.map((violation) => violation.id);
  for (const rule of foundRules) {
    const defect = knownByRule.get(rule);
    if (defect) {
      test.info().annotations.push({
        type: 'defect',
        description: `${defect.id}: ${defect.title} [axe: ${rule}] (see docs/defects.md)`,
      });
    }
  }

  const newViolations = results.violations.filter((violation) => !knownByRule.has(violation.id));
  expect(
    newViolations.map(describe),
    `New accessibility violations on the ${pageName}. See the attached summary.`,
  ).toEqual([]);

  const noLongerFound = knownDefects.filter((defect) => !foundRules.includes(defect.axeRule));
  expect
    .soft(
      noLongerFound.map((defect) => `${defect.id} (${defect.axeRule})`),
      `Known defects no longer found on the ${pageName}: remove them from its known list.`,
    )
    .toEqual([]);
}

function describe(violation: Violation): string {
  return `${violation.id} [${violation.impact ?? 'unknown'}] ${violation.help} (${violation.nodes.length} element(s))`;
}

async function attachReport(
  pageName: string,
  results: AxeResults,
  knownByRule: Map<string, AccessibilityDefect>,
): Promise<void> {
  const lines = [
    `# Accessibility scan: ${pageName}`,
    '',
    `URL: ${results.url}`,
    `Standard: WCAG 2.1 A/AA (${WCAG_TAGS.join(', ')})`,
    `Rules passed: ${results.passes.length}, violated: ${results.violations.length}, ` +
      `needs manual review: ${results.incomplete.length}`,
    '',
  ];

  if (results.violations.length === 0) {
    lines.push('No violations found.');
  } else {
    lines.push('| Rule | Impact | Elements | Status |', '| --- | --- | --- | --- |');
    for (const violation of results.violations) {
      const defect = knownByRule.get(violation.id);
      const status = defect ? `Known: ${defect.id}` : '**NEW**';
      lines.push(
        `| ${violation.id} | ${violation.impact ?? '-'} | ${violation.nodes.length} | ${status} |`,
      );
    }
    for (const violation of results.violations) {
      lines.push('', `## ${violation.id}: ${violation.help}`, violation.helpUrl, '');
      for (const node of violation.nodes.slice(0, 5)) {
        lines.push(`- \`${node.target.join(' ')}\``);
      }
      if (violation.nodes.length > 5) lines.push(`- ...and ${violation.nodes.length - 5} more`);
    }
  }

  await test.info().attach(`a11y-summary-${pageName}.md`, {
    body: lines.join('\n'),
    contentType: 'text/markdown',
  });
  await test.info().attach(`a11y-results-${pageName}.json`, {
    body: JSON.stringify(results.violations, null, 2),
    contentType: 'application/json',
  });
}
