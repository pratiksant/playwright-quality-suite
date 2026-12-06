import { parseResponse } from '@api/response';
import { BookingListSchema, type Room } from '@api/schemas';
import { buildBooking, stayDates } from '@data/builders';
import { expect, test } from '@fixtures';
import { Defect, knownDefect } from '@utils/defects';
import { Tag } from '@utils/tags';

/** Fixed charges added to every stay (observed business rule). */
const CLEANING_FEE = 25;
const SERVICE_FEE = 15;

test.describe('Room booking', { tag: [Tag.UI, Tag.REGRESSION] }, () => {
  test('a guest can go from a room on the home page to its reservation page', async ({
    homePage,
    page,
  }) => {
    // Read-only journey: the home page only lists the seeded rooms, so we use whichever is first.
    await homePage.goto();
    const firstRoom = homePage.roomCard(0);
    const roomType = await firstRoom.title.innerText();

    await firstRoom.bookNowLink.click();

    await expect(page).toHaveURL(/\/reservation\/\d+\?checkin=.+&checkout=.+/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${roomType} Room`);
  });

  test.describe('reserving a room', () => {
    // Every test gets its own room via the API: fast, isolated, and no date clashes.
    let room: Room;

    test.beforeEach(async ({ testData }) => {
      room = await testData.createRoom({ roomPrice: 120 });
    });

    test('the price summary charges the nightly rate per night plus fees', async ({
      reservationPage,
    }) => {
      const nights = 3;
      await reservationPage.goto(room.roomid, stayDates({ nights }));

      await expect(reservationPage.priceSummary.nightlyRateLabel()).toHaveText(
        `£${room.roomPrice} x ${nights} nights`,
      );
      await expect(reservationPage.priceSummary.amountFor('Total')).toHaveText(
        `£${room.roomPrice * nights + CLEANING_FEE + SERVICE_FEE}`,
      );
    });

    test(
      'a guest can book a room and sees a confirmation of their dates',
      { tag: Tag.SMOKE },
      async ({ reservationPage, adminApi }) => {
        const dates = stayDates({ startInDays: 30, nights: 2 });
        const guest = buildBooking({ roomid: room.roomid });
        await reservationPage.goto(room.roomid, dates);

        await reservationPage.book(guest);

        await expect(reservationPage.confirmationHeading).toBeVisible();
        await expect(reservationPage.confirmedDates(dates)).toBeVisible();
        // Verify the outcome at the source of truth, not just the UI message.
        const { bookings } = await parseResponse(
          await adminApi.booking.list(room.roomid),
          BookingListSchema,
        );
        expect(bookings).toEqual([
          expect.objectContaining({
            firstname: guest.firstname,
            lastname: guest.lastname,
            bookingdates: dates,
          }),
        ]);
      },
    );

    test('a guest must enter their details before a booking is made', async ({
      reservationPage,
      adminApi,
    }) => {
      await reservationPage.goto(room.roomid, stayDates());

      await reservationPage.reserveButton.click(); // reveal the form
      await reservationPage.reserveButton.click(); // submit it empty

      // The API returns validation messages in no fixed order, so assert each one separately.
      for (const message of ['Firstname should not be blank', 'Lastname should not be blank']) {
        await expect(reservationPage.validationErrors).toContainText(message);
      }
      await expect(reservationPage.confirmationHeading).toBeHidden();
      const { bookings } = await parseResponse(
        await adminApi.booking.list(room.roomid),
        BookingListSchema,
      );
      expect(bookings).toHaveLength(0);
    });

    test('a guest is told when the chosen dates are already booked', async ({
      reservationPage,
      testData,
    }) => {
      knownDefect(Defect.UI_CRASHES_ON_UNAVAILABLE_DATES);
      const dates = stayDates({ startInDays: 30, nights: 2 });
      await testData.createBooking(room.roomid, { bookingdates: dates });
      await reservationPage.goto(room.roomid, dates);

      await reservationPage.book(buildBooking({ roomid: room.roomid }));

      // Expected: the booking form stays usable and explains the problem.
      await expect(reservationPage.bookingHeading).toBeVisible();
      await expect(reservationPage.validationErrors).toBeVisible();
    });
  });
});
