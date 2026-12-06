import type { APIRequestContext } from '@playwright/test';
import { env } from '@config/env';

/**
 * Clients are deliberately thin: one method per endpoint, returning the raw APIResponse.
 * Tests decide what a "correct" response is, so the same client serves positive, negative
 * and auth tests. Typed parsing happens in the caller via parseResponse().
 *
 * The base URL is injectable so the same client code can later be pointed at a Pact mock server.
 */
export abstract class BaseClient {
  constructor(
    protected readonly request: APIRequestContext,
    private readonly baseUrl: string = env.apiURL,
  ) {}

  protected url(path: string): string {
    return `${this.baseUrl}${path}`;
  }
}
