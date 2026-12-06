import { buildMessage } from '@data/builders';
import { expect, test } from '@fixtures';
import { Tag } from '@utils/tags';

test.describe('Contact form', { tag: [Tag.UI, Tag.REGRESSION] }, () => {
  test(
    'a guest can send a message and is thanked by name',
    { tag: Tag.SMOKE },
    async ({ homePage, testData }) => {
      const message = buildMessage();
      await homePage.goto();

      await homePage.contactForm.send(message);

      await expect(homePage.contactForm.thankYouHeading).toHaveText(
        `Thanks for getting in touch ${message.name}!`,
      );
      await expect(homePage.contactForm.confirmationFor(message.subject)).toBeVisible();
      // Proves the message reached the inbox (and registers it for cleanup).
      await testData.trackMessageBySubject(message.subject);
    },
  );

  test('submitting an empty contact form explains what is missing', async ({ homePage }) => {
    await homePage.goto();

    await homePage.contactForm.submitButton.click();

    // Messages arrive in no fixed order, so check each one rather than an ordered list.
    for (const error of [
      'Name may not be blank',
      'Email may not be blank',
      'Phone may not be blank',
      'Subject may not be blank',
      'Message may not be blank',
    ]) {
      await expect(homePage.contactForm.validationErrors.filter({ hasText: error })).toBeVisible();
    }
    await expect(homePage.contactForm.thankYouHeading).toBeHidden();
  });

  test('an admin can read a guest message in the inbox', async ({
    adminMessagesPage,
    testData,
  }) => {
    // Set up via the API: this test is about the inbox, not about the contact form again.
    const message = await testData.createMessage();
    await adminMessagesPage.goto();

    await adminMessagesPage.open(message.subject);

    const modal = adminMessagesPage.modal.root;
    await expect(modal).toContainText(`From: ${message.name}`);
    await expect(modal).toContainText(`Email: ${message.email}`);
    await expect(modal).toContainText(`Phone: ${message.phone}`);
    await expect(modal).toContainText(message.description);
  });
});
