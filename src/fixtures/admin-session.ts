import type { PlaywrightWorkerArgs } from '@playwright/test';
import { authHeaders, createApiClients, getSessionToken, type ApiClients } from '@api/clients';
import { expectStatus } from '@api/response';
import { env } from '@config/env';

export interface AdminSession {
  token: string;
  api: ApiClients;
  close(): Promise<void>;
}

/** Logs in through the API and returns admin clients bound to that session. */
export async function openAdminSession(
  playwright: PlaywrightWorkerArgs['playwright'],
): Promise<AdminSession> {
  const anonymous = await playwright.request.newContext();
  const response = await createApiClients(anonymous).auth.login(env.admin);
  await expectStatus(response, 200);
  const token = getSessionToken(response);
  await anonymous.dispose();
  if (!token) throw new Error('Login succeeded but no session cookie was returned');

  const authenticated = await playwright.request.newContext({
    extraHTTPHeaders: authHeaders(token),
  });
  const api = createApiClients(authenticated);

  return {
    token,
    api,
    close: async () => {
      // Sessions are independent (verified), so logging out never affects other tests.
      await api.auth.logout(token);
      await authenticated.dispose();
    },
  };
}
