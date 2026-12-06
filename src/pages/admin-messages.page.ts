import type { Locator, Page } from '@playwright/test';
import { AdminNav, MessageModal } from '@components';

export class AdminMessagesPage {
  readonly nav: AdminNav;
  readonly modal: MessageModal;

  constructor(private readonly page: Page) {
    this.nav = new AdminNav(page);
    this.modal = new MessageModal(page);
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/message');
  }

  /** Inbox rows show sender and subject; subjects are unique per test. */
  row(subject: string): Locator {
    return this.page.locator('.detail').filter({ hasText: subject });
  }

  async open(subject: string): Promise<void> {
    await this.row(subject).getByText(subject, { exact: true }).click();
  }
}
