import type { Page } from '@playwright/test';
import { SESSION_COOKIE } from '@api/clients';
import { env } from '@config/env';
import {
  AdminLoginPage,
  AdminMessagesPage,
  AdminRoomPage,
  AdminRoomsPage,
  HomePage,
  ReservationPage,
} from '@pages';
import { test as apiTest } from './api.fixture';

interface UiFixtures {
  homePage: HomePage;
  reservationPage: ReservationPage;
  adminLoginPage: AdminLoginPage;
  /** A page already logged in as admin (session cookie injected, no UI login). */
  adminPage: Page;
  adminRoomsPage: AdminRoomsPage;
  adminRoomPage: AdminRoomPage;
  adminMessagesPage: AdminMessagesPage;
}

/**
 * UI fixtures build on the API fixtures, so every UI test can also use `testData`, `adminApi`
 * and `guestApi` for fast setup, verification and cleanup.
 */
export const test = apiTest.extend<UiFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  reservationPage: async ({ page }, use) => {
    await use(new ReservationPage(page));
  },
  adminLoginPage: async ({ page }, use) => {
    await use(new AdminLoginPage(page));
  },

  // Logging in through the form is tested once, in admin-login.spec.ts. Everywhere else we
  // inject an API-issued session: faster, and a broken login page fails one test, not twenty.
  adminPage: async ({ context, page, adminToken }, use) => {
    await context.addCookies([{ name: SESSION_COOKIE, value: adminToken, url: env.baseURL }]);
    await use(page);
  },
  adminRoomsPage: async ({ adminPage }, use) => {
    await use(new AdminRoomsPage(adminPage));
  },
  adminRoomPage: async ({ adminPage }, use) => {
    await use(new AdminRoomPage(adminPage));
  },
  adminMessagesPage: async ({ adminPage }, use) => {
    await use(new AdminMessagesPage(adminPage));
  },
});
