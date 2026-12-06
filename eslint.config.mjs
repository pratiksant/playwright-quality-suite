import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: ['node_modules/', 'playwright-report/', 'blob-report/', 'test-results/'],
  },

  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // The #1 Playwright bug: a missing `await` lets the test finish before the action does.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      'no-console': 'warn',
    },
  },

  // Framework code and specs both talk to Playwright, so both get the Playwright rules.
  {
    files: ['src/**/*.ts', 'tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error', // no fixed sleeps, ever
      'playwright/no-networkidle': 'error', // unreliable readiness signal
      'playwright/prefer-web-first-assertions': 'error', // auto-retrying assertions
      'playwright/no-force-option': 'error', // force-clicks hide real UI bugs
      'playwright/no-focused-test': 'error',
      'playwright/no-skipped-test': ['warn', { allowConditional: true }],
      // Tags come from the typed Tag constants (src/utils/tags.ts), which this rule cannot
      // resolve statically. The compiler already guarantees they are valid.
      'playwright/valid-test-tags': 'off',
    },
  },

  // Plain JS config files are not part of the TS project.
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Must be last: turns off stylistic rules that Prettier owns.
  prettier,
);
