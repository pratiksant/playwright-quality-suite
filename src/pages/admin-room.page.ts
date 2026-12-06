import type { Locator, Page } from '@playwright/test';
import type { RoomPayload } from '@api/models';
import { AdminNav, RoomForm } from '@components';

/** Detail page for one room: read-only view with an Edit mode. */
export class AdminRoomPage {
  readonly nav: AdminNav;
  readonly form: RoomForm;
  readonly editButton: Locator;
  readonly updateButton: Locator;

  constructor(private readonly page: Page) {
    this.nav = new AdminNav(page);
    this.form = new RoomForm(page);
    this.editButton = page.getByRole('button', { name: 'Edit' });
    this.updateButton = page.getByRole('button', { name: 'Update' });
  }

  async goto(roomId: number): Promise<void> {
    await this.page.goto(`/admin/room/${roomId}`);
  }

  heading(roomName: string): Locator {
    return this.page.getByRole('heading', { name: `Room: ${roomName}` });
  }

  /** A read-only detail line such as "Room price: 321". */
  detail(label: string): Locator {
    return this.page.getByText(new RegExp(`^${label}:`));
  }

  async edit(changes: Partial<RoomPayload>): Promise<void> {
    await this.editButton.click();
    await this.form.fill(changes);
    await this.updateButton.click();
  }
}
