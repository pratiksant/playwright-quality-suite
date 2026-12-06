import { faker } from '@faker-js/faker';
import { BookingRules, type BookingDates, type BookingPayload, type LengthRule } from '@api/models';
import { daysFromToday } from '@utils/dates';

/** A stay starting `startInDays` from today. Defaults are far enough ahead to never be "past". */
export function stayDates({ startInDays = 30, nights = 3 } = {}): BookingDates {
  return { checkin: daysFromToday(startInDays), checkout: daysFromToday(startInDays + nights) };
}

/** Realistic Faker names, trimmed or padded to satisfy the API's length rules. */
function fitLength(value: string, { min, max }: LengthRule): string {
  const trimmed = value.slice(0, max);
  return trimmed.length >= min ? trimmed : trimmed + faker.string.alpha(min - trimmed.length);
}

export function buildBooking(
  overrides: Partial<BookingPayload> & Pick<BookingPayload, 'roomid'>,
): BookingPayload {
  return {
    firstname: fitLength(faker.person.firstName(), BookingRules.firstname),
    lastname: fitLength(faker.person.lastName(), BookingRules.lastname),
    depositpaid: faker.datatype.boolean(),
    email: faker.internet.email({ provider: 'example.com' }),
    phone: faker.string.numeric(BookingRules.phone.min + 1),
    bookingdates: stayDates(),
    ...overrides,
  };
}
