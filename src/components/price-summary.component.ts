import type { Locator } from '@playwright/test';

/** The "Price Summary" box on the reservation page: one row per charge, then the total. */
export class PriceSummary {
  constructor(private readonly root: Locator) {}

  /** The amount shown on the row whose label matches, e.g. amountFor('Total'). */
  amountFor(label: string | RegExp): Locator {
    return this.root
      .locator('div')
      .filter({ has: this.root.page().getByText(label, { exact: true }) })
      .locator('span')
      .last();
  }

  /** The "£<price> x <n> nights" label. */
  nightlyRateLabel(): Locator {
    return this.root.getByText(/x \d+ nights?/);
  }
}
