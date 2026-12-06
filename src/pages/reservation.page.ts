import type { Locator, Page } from '@playwright/test';
import type { BookingDates, BookingPayload } from '@api/models';
import { PriceSummary } from '@components';

export type GuestDetails = Pick<BookingPayload, 'firstname' | 'lastname' | 'email' | 'phone'>;

export class ReservationPage {
  readonly roomHeading: Locator;
  readonly bookingHeading: Locator;
  readonly reserveButton: Locator;
  readonly firstname: Locator;
  readonly lastname: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly validationErrors: Locator;
  readonly confirmationHeading: Locator;
  readonly priceSummary: PriceSummary;

  constructor(private readonly page: Page) {
    this.roomHeading = page.getByRole('heading', { level: 1 });
    this.bookingHeading = page.getByRole('heading', { name: 'Book This Room' });
    this.reserveButton = page.getByRole('button', { name: 'Reserve Now' });
    this.firstname = page.getByRole('textbox', { name: 'Firstname' });
    this.lastname = page.getByRole('textbox', { name: 'Lastname' });
    this.email = page.getByRole('textbox', { name: 'Email' });
    this.phone = page.getByRole('textbox', { name: 'Phone' });
    // An alert containing a list of messages. (Next.js also renders an empty route-announcer
    // alert, so a bare getByRole('alert') would be ambiguous.)
    this.validationErrors = page.getByRole('alert').filter({ has: page.getByRole('listitem') });
    this.confirmationHeading = page.getByRole('heading', { name: 'Booking Confirmed' });
    this.priceSummary = new PriceSummary(
      page
        .locator('.card-body')
        .filter({ has: page.getByRole('heading', { name: 'Price Summary' }) }),
    );
  }

  /**
   * Dates are passed via the URL, exactly as the home page's "Book now" links do. Driving the
   * drag-to-select calendar widget would be slower and flakier while testing nothing extra.
   */
  async goto(roomId: number, dates: BookingDates): Promise<void> {
    const query = new URLSearchParams({ checkin: dates.checkin, checkout: dates.checkout });
    await this.page.goto(`/reservation/${roomId}?${query.toString()}`);
  }

  async enterGuestDetails(guest: GuestDetails): Promise<void> {
    await this.reserveButton.click(); // first click reveals the guest form
    await this.firstname.fill(guest.firstname);
    await this.lastname.fill(guest.lastname);
    await this.email.fill(guest.email);
    await this.phone.fill(guest.phone);
  }

  async book(guest: GuestDetails): Promise<void> {
    await this.enterGuestDetails(guest);
    await this.reserveButton.click();
  }

  confirmedDates(dates: BookingDates): Locator {
    return this.page.getByText(`${dates.checkin} - ${dates.checkout}`);
  }
}
