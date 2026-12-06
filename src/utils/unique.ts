import { randomUUID } from 'node:crypto';

/**
 * Short random id for test data. Unique names make tests parallel-safe on a shared
 * environment: we only ever look for OUR data, never "the first room in the list".
 */
export function uniqueId(): string {
  return randomUUID().slice(0, 8);
}
