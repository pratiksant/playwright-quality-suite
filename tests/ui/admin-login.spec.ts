import { env } from '@config/env';
import { expect, test } from '@fixtures';
import { AdminRoomsPage } from '@pages';
import { Tag } from '@utils/tags';
import { uniqueId } from '@utils/unique';

/**
 * The only spec that logs in through the form. Other admin specs reuse an API session
 * (see the `adminPage` fixture). Each test here starts with no session at all.
 */
test.describe('Admin login', { tag: [Tag.UI, Tag.REGRESSION] }, () => {
  test.beforeEach(async ({ adminLoginPage }) => {
    await adminLoginPage.goto();
  });

  test(
    'an admin can log in and is taken to room management',
    { tag: Tag.SMOKE },
    async ({ adminLoginPage, page }) => {
      await adminLoginPage.login(env.admin);

      await expect(page).toHaveURL(/\/admin\/rooms$/);
      await expect(new AdminRoomsPage(page).createButton).toBeVisible();
    },
  );

  test('login with a wrong password is refused with an error', async ({ adminLoginPage, page }) => {
    await adminLoginPage.login({ username: env.admin.username, password: `wrong-${uniqueId()}` });

    await expect(adminLoginPage.errorMessage).toHaveText('Invalid credentials');
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('an admin who logs out must log in again to manage rooms', async ({
    adminLoginPage,
    page,
  }) => {
    await adminLoginPage.login(env.admin);
    const roomsPage = new AdminRoomsPage(page);
    await expect(roomsPage.createButton).toBeVisible();

    await roomsPage.nav.logoutButton.click();
    await expect(roomsPage.createButton).toBeHidden(); // wait for the logout navigation
    await roomsPage.goto();

    await expect(adminLoginPage.heading).toBeVisible();
    await expect(roomsPage.createButton).toBeHidden();
  });

  test('a visitor who is not logged in cannot open room management', async ({
    adminLoginPage,
    page,
  }) => {
    const roomsPage = new AdminRoomsPage(page);

    await roomsPage.goto();

    await expect(adminLoginPage.heading).toBeVisible();
    await expect(roomsPage.createButton).toBeHidden();
  });
});
