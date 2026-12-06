import type { Locator } from '@playwright/test';

/** A room card in the "Our Rooms" section of the home page. */
export class RoomCard {
  readonly title: Locator;
  readonly bookNowLink: Locator;

  constructor(readonly root: Locator) {
    this.title = root.getByRole('heading', { level: 5 });
    this.bookNowLink = root.getByRole('link', { name: 'Book now' });
  }
}
