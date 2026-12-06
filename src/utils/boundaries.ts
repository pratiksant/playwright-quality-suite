import type { LengthRule } from '@api/models';

export interface BoundaryCase {
  value: number;
  valid: boolean;
}

/**
 * Boundary value analysis: for a [min, max] rule, the bugs live at the edges.
 * Produces min-1 (invalid), min (valid), max (valid), max+1 (invalid).
 */
export function boundaryCases({ min, max }: LengthRule): BoundaryCase[] {
  return [
    { value: min - 1, valid: false },
    { value: min, valid: true },
    { value: max, valid: true },
    { value: max + 1, valid: false },
  ];
}
