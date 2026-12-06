# Playwright Quality Suite

[![PR checks](https://github.com/pratiksant/playwright-quality-suite/actions/workflows/pr-checks.yml/badge.svg)](https://github.com/pratiksant/playwright-quality-suite/actions/workflows/pr-checks.yml)
[![Nightly regression](https://github.com/pratiksant/playwright-quality-suite/actions/workflows/nightly.yml/badge.svg)](https://github.com/pratiksant/playwright-quality-suite/actions/workflows/nightly.yml)
[![Test report](https://img.shields.io/badge/report-latest%20nightly-blue)](https://pratiksant.github.io/playwright-quality-suite/)

A test automation framework built with Playwright and TypeScript against the
[Restful Booker Platform](https://automationintesting.online): API, UI and accessibility tests,
with CI on GitHub Actions. The suite found 12 real defects in the application under test, all
documented in [docs/defects.md](docs/defects.md).

> The full documentation (architecture, test strategy and engineering notes) is in progress.

## Quick start

```bash
npm ci
npx playwright install --with-deps
cp .env.example .env
npm test
```
