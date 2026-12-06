import type { Locator, Page } from '@playwright/test';
import type { RoomPayload } from '@api/models';
import { AdminNav, RoomForm } from '@components';

export class AdminRoomsPage {
  readonly nav: AdminNav;
  readonly form: RoomForm;
  readonly createButton: Locator;
  readonly rows: Locator;
  readonly validationErrors: Locator;

  constructor(private readonly page: Page) {
    this.nav = new AdminNav(page);
    this.form = new RoomForm(page);
    this.createButton = page.getByRole('button', { name: 'Create' });
    this.rows = page.getByTestId('roomlisting');
    this.validationErrors = page.locator('.alert-danger');
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/rooms');
  }

  /** A listed room, identified by its (unique) name. */
  row(roomName: string): Locator {
    return this.rows.filter({ has: this.page.getByText(roomName, { exact: true }) });
  }

  /** The create row has no description or image inputs; those keep the app defaults. */
  async createRoom(room: RoomPayload): Promise<void> {
    const { roomName, type, accessible, roomPrice, features } = room;
    await this.form.fill({ roomName, type, accessible, roomPrice, features });
    await this.createButton.click();
  }

  async openRoom(roomName: string): Promise<void> {
    await this.row(roomName).getByText(roomName, { exact: true }).click();
  }

  /** The delete icon has no accessible name (an a11y gap), so its class is the only hook. */
  async deleteRoom(roomName: string): Promise<void> {
    await this.row(roomName).locator('.roomDelete').click();
  }
}
