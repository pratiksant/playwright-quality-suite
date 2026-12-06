/**
 * Test tags, used with Playwright's `tag` option and filtered via `--grep`.
 *
 * Centralising them as constants means a typo like '@smok' is a compile error,
 * not a test that silently never runs in the smoke pipeline.
 *
 * Convention:
 * - Every functional test carries @regression; the critical-path subset also carries @smoke.
 * - Exactly one layer tag per test: @api, @ui, @a11y, @visual (or @contract).
 */
export const Tag = {
  SMOKE: '@smoke',
  REGRESSION: '@regression',
  API: '@api',
  UI: '@ui',
  A11Y: '@a11y',
  VISUAL: '@visual',
  CONTRACT: '@contract',
} as const;

export type Tag = (typeof Tag)[keyof typeof Tag];
