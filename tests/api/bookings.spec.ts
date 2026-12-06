import { faker } from '@faker-js/faker';
import { BookingRules } from '@api/models';
import { expectStatus, parseResponse } from '@api/response';
import {
  BookingListSchema,
  BookingSchema,
  BookingSummarySchema,
  CreatedBookingSchema,
  ValidationErrorSchema,
  type Room,
} from '@api/schemas';
import { buildBooking, stayDates } from '@data/builders';
import { expect, test } from '@fixtures';
import { boundaryCases } from '@utils/boundaries';
import { Defect, knownDefect } from '@utils/defects';
import { Tag } from '@utils/tags';

test.describe('Bookings API', { tag: [Tag.API, Tag.REGRESSION] }, () => {
  // Every test books its OWN fresh room, so parallel tests can never collide on dates.
  let room: Room;

  test.beforeEach(async ({ testData }) => {
    room = await testData.createRoom();
  });

  test.describe('booking as a guest', () => {
    test(
      'a guest can book an available room',
      { tag: Tag.SMOKE },
      async ({ guestApi, testData }) => {
        const payload = buildBooking({ roomid: room.roomid });

        const response = await guestApi.booking.create(payload);
        await testData.trackBookingIfCreated(response);

        const created = await parseResponse(response, CreatedBookingSchema, 201);
        expect(created.booking).toEqual({
          bookingid: created.bookingid,
          roomid: payload.roomid,
          firstname: payload.firstname,
          lastname: payload.lastname,
          depositpaid: payload.depositpaid,
          bookingdates: payload.bookingdates,
        });
      },
    );

    test('the public availability summary shows booked dates without guest details', async ({
      guestApi,
      testData,
    }) => {
      const booking = await testData.createBooking(room.roomid);

      // Strict schema: any extra field (e.g. a guest name) fails this test.
      const summary = await parseResponse(
        await guestApi.booking.summary(room.roomid),
        BookingSummarySchema,
      );

      expect(summary.bookings).toEqual([{ bookingDates: booking.bookingdates }]);
    });
  });

  test.describe('managing bookings as an admin', () => {
    test('an admin can see a new booking in the booking list for its room', async ({
      adminApi,
      testData,
    }) => {
      const booking = await testData.createBooking(room.roomid);

      const { bookings } = await parseResponse(
        await adminApi.booking.list(room.roomid),
        BookingListSchema,
      );

      expect(bookings).toEqual([booking]);
    });

    test('an admin can view a booking by its id', async ({ adminApi, testData }) => {
      const booking = await testData.createBooking(room.roomid);

      const fetched = await parseResponse(
        await adminApi.booking.get(booking.bookingid),
        BookingSchema,
      );

      expect(fetched).toEqual(booking);
    });

    test('an admin can change the guest name, deposit and dates of a booking', async ({
      adminApi,
      testData,
    }) => {
      const booking = await testData.createBooking(room.roomid, { depositpaid: false });
      const changes = buildBooking({
        roomid: room.roomid,
        depositpaid: true,
        bookingdates: stayDates({ startInDays: 60, nights: 5 }),
      });

      const updated = await parseResponse(
        await adminApi.booking.update(booking.bookingid, changes),
        CreatedBookingSchema,
      );

      expect(updated.booking).toMatchObject({
        bookingid: booking.bookingid,
        firstname: changes.firstname,
        lastname: changes.lastname,
        depositpaid: true,
        bookingdates: changes.bookingdates,
      });
    });

    test('an admin can cancel a booking', { tag: Tag.SMOKE }, async ({ adminApi, testData }) => {
      const booking = await testData.createBooking(room.roomid);

      await expectStatus(await adminApi.booking.delete(booking.bookingid), 202);

      expect((await adminApi.booking.get(booking.bookingid)).status()).toBe(404);
    });

    test('viewing, changing or cancelling a booking that no longer exists returns 404', async ({
      adminApi,
      testData,
    }) => {
      const booking = await testData.createBooking(room.roomid);
      await expectStatus(await adminApi.booking.delete(booking.bookingid), 202);
      const changes = buildBooking({ roomid: room.roomid });

      expect.soft((await adminApi.booking.get(booking.bookingid)).status()).toBe(404);
      expect.soft((await adminApi.booking.update(booking.bookingid, changes)).status()).toBe(404);
      expect.soft((await adminApi.booking.delete(booking.bookingid)).status()).toBe(404);
    });
  });

  test.describe('availability rules', () => {
    // Note: the API answers 409 Conflict for both overlaps and invalid ranges (documented
    // as an observation in docs/defects.md rather than a defect).

    test('a booking that overlaps an existing booking is rejected', async ({
      guestApi,
      testData,
    }) => {
      await testData.createBooking(room.roomid, {
        bookingdates: stayDates({ startInDays: 30, nights: 3 }),
      });

      const response = await guestApi.booking.create(
        buildBooking({
          roomid: room.roomid,
          bookingdates: stayDates({ startInDays: 31, nights: 1 }),
        }),
      );
      await testData.trackBookingIfCreated(response);

      expect(response.status()).toBe(409);
    });

    test('a booking may start on the day the previous booking checks out', async ({
      guestApi,
      testData,
    }) => {
      await testData.createBooking(room.roomid, {
        bookingdates: stayDates({ startInDays: 30, nights: 3 }),
      });

      const response = await guestApi.booking.create(
        buildBooking({
          roomid: room.roomid,
          bookingdates: stayDates({ startInDays: 33, nights: 2 }),
        }),
      );
      await testData.trackBookingIfCreated(response);

      expect(response.status()).toBe(201);
    });

    const invalidStays = [
      { scenario: 'checks out before it checks in', bookingdates: stayDates({ nights: -2 }) },
      { scenario: 'checks in and out on the same day', bookingdates: stayDates({ nights: 0 }) },
    ];

    for (const { scenario, bookingdates } of invalidStays) {
      test(`a booking that ${scenario} is rejected`, async ({ guestApi, testData }) => {
        const response = await guestApi.booking.create(
          buildBooking({ roomid: room.roomid, bookingdates }),
        );
        await testData.trackBookingIfCreated(response);

        expect(response.status()).toBe(409);
      });
    }

    test('an admin cannot move a booking onto dates that are already taken', async ({
      adminApi,
      testData,
    }) => {
      await testData.createBooking(room.roomid, {
        bookingdates: stayDates({ startInDays: 30, nights: 3 }),
      });
      const movable = await testData.createBooking(room.roomid, {
        bookingdates: stayDates({ startInDays: 40, nights: 2 }),
      });

      const response = await adminApi.booking.update(
        movable.bookingid,
        buildBooking({
          roomid: room.roomid,
          bookingdates: stayDates({ startInDays: 31, nights: 2 }),
        }),
      );

      expect(response.status()).toBe(409);
    });

    test('a booking with dates in the past is rejected', async ({ guestApi, testData }) => {
      knownDefect(Defect.BOOKING_IN_PAST_ACCEPTED);

      const response = await guestApi.booking.create(
        buildBooking({
          roomid: room.roomid,
          bookingdates: stayDates({ startInDays: -10, nights: 2 }),
        }),
      );
      await testData.trackBookingIfCreated(response);

      expect(response.status()).toBe(400);
    });

    test('a booking for a room that does not exist is rejected', async ({
      adminApi,
      guestApi,
      testData,
    }) => {
      knownDefect(Defect.BOOKING_FOR_MISSING_ROOM_ACCEPTED);
      await expectStatus(await adminApi.room.delete(room.roomid), 202);

      const response = await guestApi.booking.create(buildBooking({ roomid: room.roomid }));
      await testData.trackBookingIfCreated(response);

      expect([400, 404]).toContain(response.status());
    });
  });

  test.describe('field validation', () => {
    // Boundary value analysis on every length rule: min-1, min, max, max+1.
    const lengthRules = [
      {
        field: 'firstname',
        rule: BookingRules.firstname,
        generate: (n: number) => faker.string.alpha(n),
      },
      {
        field: 'lastname',
        rule: BookingRules.lastname,
        generate: (n: number) => faker.string.alpha(n),
      },
      {
        field: 'phone',
        rule: BookingRules.phone,
        generate: (n: number) => faker.string.numeric(n),
      },
    ] as const;

    for (const { field, rule, generate } of lengthRules) {
      const cases = boundaryCases(rule);

      for (const { value: length } of cases.filter((c) => c.valid)) {
        test(`a ${length}-character ${field} is accepted`, async ({ guestApi, testData }) => {
          const payload = buildBooking({ roomid: room.roomid, [field]: generate(length) });

          const response = await guestApi.booking.create(payload);
          await testData.trackBookingIfCreated(response);

          expect(response.status()).toBe(201);
        });
      }

      for (const { value: length } of cases.filter((c) => !c.valid)) {
        test(`a ${length}-character ${field} is rejected with a field error`, async ({
          guestApi,
          testData,
        }) => {
          const payload = buildBooking({ roomid: room.roomid, [field]: generate(length) });

          const response = await guestApi.booking.create(payload);
          await testData.trackBookingIfCreated(response);

          const error = await parseResponse(response, ValidationErrorSchema, 400);
          expect(error.fieldErrors).toContain(`size must be between ${rule.min} and ${rule.max}`);
        });
      }
    }

    test('a booking with a malformed email address is rejected', async ({ guestApi, testData }) => {
      const response = await guestApi.booking.create(
        buildBooking({ roomid: room.roomid, email: 'not-an-email' }),
      );
      await testData.trackBookingIfCreated(response);

      const error = await parseResponse(response, ValidationErrorSchema, 400);
      expect(error.fieldErrors).toContain('must be a well-formed email address');
    });

    test('a booking without booking dates is rejected as a bad request', async ({
      guestApi,
      testData,
    }) => {
      knownDefect(Defect.BOOKING_WITHOUT_DATES_RETURNS_500);
      const { bookingdates, ...withoutDates } = buildBooking({ roomid: room.roomid });

      // Cast: deliberately sending a payload the type system (correctly) forbids.
      const response = await guestApi.booking.create(withoutDates as never);
      await testData.trackBookingIfCreated(response);

      expect(response.status()).toBe(400);
    });
  });

  test.describe('access control', () => {
    test('a guest cannot list bookings', async ({ guestApi }) => {
      expect((await guestApi.booking.list(room.roomid)).status()).toBe(403);
    });

    test('a guest cannot view a booking', async ({ guestApi, testData }) => {
      const booking = await testData.createBooking(room.roomid);

      expect((await guestApi.booking.get(booking.bookingid)).status()).toBe(403);
    });

    test('a guest cannot change a booking', async ({ guestApi, adminApi, testData }) => {
      const booking = await testData.createBooking(room.roomid);

      const response = await guestApi.booking.update(
        booking.bookingid,
        buildBooking({ roomid: room.roomid }),
      );

      expect(response.status()).toBe(403);
      const unchanged = await parseResponse(
        await adminApi.booking.get(booking.bookingid),
        BookingSchema,
      );
      expect(unchanged).toEqual(booking);
    });

    test('a guest cannot cancel a booking', async ({ guestApi, adminApi, testData }) => {
      const booking = await testData.createBooking(room.roomid);

      const response = await guestApi.booking.delete(booking.bookingid);

      expect(response.status()).toBe(403);
      await expectStatus(await adminApi.booking.get(booking.bookingid), 200);
    });
  });
});
