/**
 * Single import point for specs: `import { test, expect } from '@fixtures'`.
 * The UI test object extends the API one, so it offers every fixture in the framework.
 */
export { test } from './ui.fixture';
export { expect } from '@playwright/test';
