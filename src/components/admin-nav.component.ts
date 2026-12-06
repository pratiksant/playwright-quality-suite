import type { Locator, Page } from '@playwright/test';

/** Top navigation shown on every admin page. */
export class AdminNav {
  readonly roomsLink: Locator;
  readonly messagesLink: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    const nav = page.getByRole('navigation');
    this.roomsLink = nav.getByRole('link', { name: 'Rooms', exact: true });
    this.messagesLink = nav.getByRole('link', { name: /^Messages/ });
    this.logoutButton = nav.getByRole('button', { name: 'Logout' });
  }
}
