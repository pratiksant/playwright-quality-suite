import type { Locator, Page } from '@playwright/test';
import { ContactForm, RoomCard } from '@components';

export class HomePage {
  readonly welcomeHeading: Locator;
  readonly roomCards: Locator;
  readonly contactForm: ContactForm;

  constructor(private readonly page: Page) {
    this.welcomeHeading = page.getByRole('heading', { level: 1 });
    this.roomCards = page.locator('#rooms .card');
    this.contactForm = new ContactForm(page.locator('#contact'));
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  roomCard(index: number): RoomCard {
    return new RoomCard(this.roomCards.nth(index));
  }
}
