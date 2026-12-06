import type { Locator, Page } from '@playwright/test';
import type { RoomPayload } from '@api/models';

/**
 * Room fields shared by the "create room" row and the "edit room" page.
 * The name and price inputs have no labels (an a11y gap), so ids are the most stable hook.
 * Selects and checkboxes are labelled, so they use role/label locators.
 */
export class RoomForm {
  readonly roomName: Locator;
  readonly type: Locator;
  readonly accessible: Locator;
  readonly price: Locator;
  readonly description: Locator;

  constructor(private readonly page: Page) {
    this.roomName = page.locator('#roomName');
    this.type = page.locator('#type');
    this.accessible = page.locator('#accessible');
    this.price = page.locator('#roomPrice');
    this.description = page.locator('#description');
  }

  /** Fills only the fields provided; features listed are ticked, all others unticked. */
  async fill(room: Partial<RoomPayload>): Promise<void> {
    if (room.roomName !== undefined) await this.roomName.fill(room.roomName);
    if (room.type !== undefined) await this.type.selectOption(room.type);
    if (room.accessible !== undefined) await this.accessible.selectOption(String(room.accessible));
    if (room.roomPrice !== undefined) await this.price.fill(String(room.roomPrice));
    if (room.description !== undefined) await this.description.fill(room.description);
    if (room.features !== undefined) await this.setFeatures(room.features);
  }

  private async setFeatures(features: string[]): Promise<void> {
    const checkboxes = this.page.locator('input[name="featureCheck"]');
    for (const checkbox of await checkboxes.all()) {
      const feature = await checkbox.getAttribute('value');
      await checkbox.setChecked(feature !== null && features.includes(feature));
    }
  }
}
