import { authHeaders, createApiClients, getSessionToken } from '@api/clients';
import type { Credentials } from '@api/models';
import { expectStatus } from '@api/response';
import { env } from '@config/env';
import { expect, test } from '@fixtures';
import { Tag } from '@utils/tags';
import { uniqueId } from '@utils/unique';

test.describe('Authentication API', { tag: [Tag.API, Tag.REGRESSION] }, () => {
  test(
    'an admin with valid credentials receives a session token',
    { tag: Tag.SMOKE },
    async ({ guestApi }) => {
      const response = await guestApi.auth.login(env.admin);

      await expectStatus(response, 200);
      const token = getSessionToken(response);
      expect(token, 'session cookie should be set').toBeTruthy();

      await guestApi.auth.logout(token!);
    },
  );

  const invalidLogins: { scenario: string; credentials: Credentials }[] = [
    {
      scenario: 'a wrong password',
      credentials: { username: env.admin.username, password: `wrong-${uniqueId()}` },
    },
    {
      scenario: 'an unknown username',
      credentials: { username: `nobody-${uniqueId()}`, password: env.admin.password },
    },
    { scenario: 'empty credentials', credentials: { username: '', password: '' } },
  ];

  for (const { scenario, credentials } of invalidLogins) {
    test(`login is rejected with ${scenario}`, async ({ guestApi }) => {
      const response = await guestApi.auth.login(credentials);

      expect(response.status()).toBe(403);
      expect(getSessionToken(response)).toBeUndefined();
    });
  }

  test('a valid session token passes token validation', async ({ guestApi, adminToken }) => {
    const response = await guestApi.auth.validate(adminToken);

    expect(response.status()).toBe(200);
  });

  test('a forged session token fails token validation', async ({ guestApi }) => {
    const response = await guestApi.auth.validate(`forged-${uniqueId()}`);

    expect(response.status()).toBe(403);
  });

  test('a forged session token cannot access admin endpoints', async ({ playwright }) => {
    const forged = await playwright.request.newContext({
      extraHTTPHeaders: authHeaders(`forged-${uniqueId()}`),
    });

    const response = await createApiClients(forged).booking.list();

    expect(response.status()).toBe(403);
    await forged.dispose();
  });

  test('a session token is revoked on logout', async ({ guestApi, playwright }) => {
    // A dedicated session: logging out the shared worker session would break other tests.
    const token = getSessionToken(await guestApi.auth.login(env.admin));
    expect(token).toBeTruthy();
    const session = await playwright.request.newContext({ extraHTTPHeaders: authHeaders(token!) });
    const sessionApi = createApiClients(session);
    await expectStatus(await sessionApi.booking.list(), 200);

    await expectStatus(await sessionApi.auth.logout(token!), 200);

    expect((await sessionApi.booking.list()).status()).toBe(403);
    await session.dispose();
  });
});
