import { test } from '@playwright/test';

/**
 * Registry of real application defects found by this suite. Details: docs/defects.md.
 *
 * Tests for known defects assert the CORRECT behaviour and are marked test.fail():
 * - the suite stays green while the bug exists, but the defect is visible in every report;
 * - when the bug is fixed the test "unexpectedly passes" and fails the run, prompting us to
 *   remove the marker. A skipped test would silently hide both states.
 *
 * Accessibility defects carry the axe rule that detects them; they are tracked by the
 * accessibility "ratchet" (src/utils/a11y.ts) instead of test.fail().
 */
export interface DefectInfo {
  readonly id: string;
  readonly title: string;
  readonly axeRule?: string;
}

export const Defect = {
  MISSING_ROOM_RETURNS_500: {
    id: 'DEF-001',
    title: 'GET /room/{id} for a non-existent room returns 500 instead of 404',
  },
  BOOKING_FOR_MISSING_ROOM_ACCEPTED: {
    id: 'DEF-002',
    title: 'A booking for a room that does not exist is accepted (201)',
  },
  BOOKING_IN_PAST_ACCEPTED: {
    id: 'DEF-003',
    title: 'A booking with dates in the past is accepted (201)',
  },
  BOOKING_WITHOUT_DATES_RETURNS_500: {
    id: 'DEF-004',
    title: 'A booking without booking dates returns 500 instead of 400',
  },
  ERRORS_LEAK_INTERNALS: {
    id: 'DEF-005',
    title: 'Validation errors expose internal Java class and method signatures',
  },
  ROOM_DELETE_ORPHANS_BOOKINGS: {
    id: 'DEF-006',
    title: 'Deleting a room leaves its bookings behind (orphaned records)',
  },
  MESSAGE_PII_PUBLIC: {
    id: 'DEF-007',
    title: 'GET /message/{id} exposes guest email and phone without authentication',
  },
  UI_CRASHES_ON_UNAVAILABLE_DATES: {
    id: 'DEF-008',
    title: 'Booking dates that are already taken crashes the reservation page',
  },
  A11Y_UNLABELLED_FIELDS: {
    id: 'DEF-009',
    title: 'Form fields have no accessible label (date pickers, message box, admin room fields)',
    axeRule: 'label',
  },
  A11Y_UNNAMED_SELECTS: {
    id: 'DEF-010',
    title: 'Admin room type and accessibility dropdowns have no accessible name',
    axeRule: 'select-name',
  },
  A11Y_EMPTY_LINKS: {
    id: 'DEF-011',
    title: 'Footer social media icon links have no accessible text',
    axeRule: 'link-name',
  },
  A11Y_LOW_CONTRAST: {
    id: 'DEF-012',
    title: 'Text fails WCAG AA colour contrast (footer links, breadcrumb, calendar, Logout)',
    axeRule: 'color-contrast',
  },
} as const satisfies Record<string, DefectInfo>;

export type KnownDefect = (typeof Defect)[keyof typeof Defect];

/** Call at the start of a test that is expected to fail because of a documented defect. */
export function knownDefect(defect: DefectInfo): void {
  test.info().annotations.push({
    type: 'defect',
    description: `${defect.id}: ${defect.title} (see docs/defects.md)`,
  });
  test.fail(true, `${defect.id}: ${defect.title}`);
}
