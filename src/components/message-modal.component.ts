import type { Locator, Page } from '@playwright/test';

/** The dialog that opens when an admin clicks a message in the inbox. */
export class MessageModal {
  readonly root: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.root = page.getByRole('dialog');
    this.closeButton = this.root.getByRole('button', { name: 'Close' });
  }
}
