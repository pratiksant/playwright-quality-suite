import { stayDates } from '@data/builders';
import { expect, test } from '@fixtures';
import { expectNoNewAccessibilityViolations } from '@utils/a11y';
import { Defect } from '@utils/defects';
import { Tag } from '@utils/tags';

/**
 * WCAG 2.1 A/AA scans of the key pages. Each scan runs only after a readiness check, because
 * scanning a half-rendered page gives different results from run to run.
 *
 * Runs on Chromium only (see playwright.config.ts): axe inspects the DOM and ARIA tree, which
 * are the same in every engine, so other browsers would add time but no coverage.
 */
test.describe('Accessibility', { tag: [Tag.A11Y, Tag.REGRESSION] }, () => {
  test('the home page has no accessibility violations beyond known defects', async ({
    homePage,
    page,
  }) => {
    await homePage.goto();
    await expect(homePage.roomCards.first()).toBeVisible();

    await expectNoNewAccessibilityViolations(page, {
      pageName: 'home page',
      knownDefects: [
        Defect.A11Y_UNLABELLED_FIELDS,
        Defect.A11Y_EMPTY_LINKS,
        Defect.A11Y_LOW_CONTRAST,
      ],
    });
  });

  test('the reservation page has no accessibility violations beyond known defects', async ({
    reservationPage,
    testData,
    page,
  }) => {
    const room = await testData.createRoom();
    await reservationPage.goto(room.roomid, stayDates());
    await expect(reservationPage.reserveButton).toBeVisible();

    await expectNoNewAccessibilityViolations(page, {
      pageName: 'reservation page',
      knownDefects: [Defect.A11Y_EMPTY_LINKS, Defect.A11Y_LOW_CONTRAST],
    });
  });

  test('the admin login page has no accessibility violations beyond known defects', async ({
    adminLoginPage,
    page,
  }) => {
    await adminLoginPage.goto();
    await expect(adminLoginPage.loginButton).toBeVisible();

    await expectNoNewAccessibilityViolations(page, {
      pageName: 'admin login page',
      knownDefects: [Defect.A11Y_LOW_CONTRAST],
    });
  });

  test('the admin room management page has no accessibility violations beyond known defects', async ({
    adminRoomsPage,
    adminPage,
  }) => {
    await adminRoomsPage.goto();
    await expect(adminRoomsPage.rows.first()).toBeVisible();

    await expectNoNewAccessibilityViolations(adminPage, {
      pageName: 'admin rooms page',
      knownDefects: [
        Defect.A11Y_UNLABELLED_FIELDS,
        Defect.A11Y_UNNAMED_SELECTS,
        Defect.A11Y_LOW_CONTRAST,
      ],
    });
  });
});
