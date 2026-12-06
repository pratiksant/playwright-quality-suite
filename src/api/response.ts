import { expect, type APIResponse } from '@playwright/test';
import { z } from 'zod';

/**
 * Asserts the status code. On mismatch the failure message includes the response body,
 * which is usually the fastest route to the root cause ("409 Conflict" vs "400 firstname...").
 */
export async function expectStatus(response: APIResponse, expected: number): Promise<void> {
  if (response.status() === expected) return;
  const body = await response.text().catch(() => '<unreadable body>');
  expect(
    response.status(),
    `Unexpected status from ${response.url()}\nBody: ${body.slice(0, 1_000)}`,
  ).toBe(expected);
}

/**
 * Asserts the status, then validates the JSON body against a Zod schema and returns it typed.
 * Schema validation is our "contract check": every test that reads a response also verifies its shape.
 */
export async function parseResponse<T extends z.ZodType>(
  response: APIResponse,
  schema: T,
  expectedStatus = 200,
): Promise<z.infer<T>> {
  await expectStatus(response, expectedStatus);

  const body: unknown = await response.json();
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new Error(
      `Response from ${response.url()} does not match schema:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
