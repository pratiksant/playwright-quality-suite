import { test as base } from '@playwright/test';
import { createApiClients, type ApiClients } from '@api/clients';
import { TestDataManager } from '@data/test-data-manager';
import { openAdminSession, type AdminSession } from './admin-session';

interface ApiFixtures {
  /**
   * A fresh admin session per test (lazy: only tests that need admin rights log in).
   *
   * Why not one session per worker? The shared public instance invalidates sessions
   * unpredictably (platform resets). A long-lived worker session then fails every later test
   * in that worker. A per-test session limits the damage to one test, which a CI retry
   * recovers. Cost: one extra login call per admin test.
   */
  adminSession: AdminSession;
  adminToken: string;
  /** Clients authenticated as admin. */
  adminApi: ApiClients;
  /** Clients with no session, i.e. an anonymous guest. */
  guestApi: ApiClients;
  /** Creates data via the API and deletes it after the test, pass or fail. */
  testData: TestDataManager;
}

export const test = base.extend<ApiFixtures>({
  adminSession: async ({ playwright }, use) => {
    const session = await openAdminSession(playwright);
    await use(session);
    await session.close();
  },

  adminToken: async ({ adminSession }, use) => {
    await use(adminSession.token);
  },

  adminApi: async ({ adminSession }, use) => {
    await use(adminSession.api);
  },

  guestApi: async ({ request }, use) => {
    await use(createApiClients(request));
  },

  testData: async ({ adminApi, playwright }, use) => {
    const testData = new TestDataManager(adminApi);
    await use(testData);

    try {
      await testData.cleanup();
    } catch {
      // The session may have been revoked mid-test (platform reset). Retry once with a fresh
      // session so a dead session never leaks data onto the shared environment.
      const fresh = await openAdminSession(playwright);
      try {
        await testData.cleanup(fresh.api);
      } finally {
        await fresh.close();
      }
    }
  },
});
