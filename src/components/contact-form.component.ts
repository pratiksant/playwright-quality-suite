import type { Locator } from '@playwright/test';
import type { MessagePayload } from '@api/models';

/** The "Send Us a Message" form on the home page. */
export class ContactForm {
  readonly name: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly subject: Locator;
  readonly message: Locator;
  readonly submitButton: Locator;
  readonly validationErrors: Locator;
  readonly thankYouHeading: Locator;

  constructor(private readonly root: Locator) {
    // The message textarea has no accessible name (an a11y gap), so test ids are used throughout
    // for consistency. They are the app's own explicit testing hooks.
    this.name = root.getByTestId('ContactName');
    this.email = root.getByTestId('ContactEmail');
    this.phone = root.getByTestId('ContactPhone');
    this.subject = root.getByTestId('ContactSubject');
    this.message = root.getByTestId('ContactDescription');
    this.submitButton = root.getByRole('button', { name: 'Submit' });
    this.validationErrors = root.locator('.alert-danger p');
    this.thankYouHeading = root.getByRole('heading', { name: /Thanks for getting in touch/ });
  }

  async send(message: MessagePayload): Promise<void> {
    await this.name.fill(message.name);
    await this.email.fill(message.email);
    await this.phone.fill(message.phone);
    await this.subject.fill(message.subject);
    await this.message.fill(message.description);
    await this.submitButton.click();
  }

  /** The confirmation repeats the subject back to the guest. */
  confirmationFor(subject: string): Locator {
    return this.root.getByText(subject, { exact: true });
  }
}
