import type { APIResponse } from '@playwright/test';
import type { Credentials } from '../models';
import { BaseClient } from './base.client';

export const SESSION_COOKIE = 'token';

export class AuthClient extends BaseClient {
  login(credentials: Credentials): Promise<APIResponse> {
    return this.request.post(this.url('/auth/login'), { data: credentials });
  }

  validate(token: string): Promise<APIResponse> {
    return this.request.post(this.url('/auth/validate'), { data: { token } });
  }

  logout(token: string): Promise<APIResponse> {
    return this.request.post(this.url('/auth/logout'), { data: { token } });
  }
}

/** The API returns the session token only as a cookie (the login body is empty). */
export function getSessionToken(response: APIResponse): string | undefined {
  const pattern = new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`);
  return response
    .headersArray()
    .filter((header) => header.name.toLowerCase() === 'set-cookie')
    .map((header) => pattern.exec(header.value)?.[1])
    .find((token) => token !== undefined);
}

/** Headers that authenticate a request context as the session owning `token`. */
export function authHeaders(token: string): Record<string, string> {
  return { Cookie: `${SESSION_COOKIE}=${token}` };
}
