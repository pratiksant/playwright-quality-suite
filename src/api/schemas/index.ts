import { z } from 'zod';
import { RoomRules } from '../models/validation-rules';

/**
 * Response schemas. Each schema is both a runtime validator and (via z.infer) the TypeScript
 * type, so the type and the check can never drift apart.
 *
 * Objects are non-strict by default ("tolerant reader"): a new field added by the API does not
 * break tests. We use z.strictObject only where an EXTRA field is itself the bug (e.g. leaking
 * personal data in a public endpoint).
 */

const isoDate = z.iso.date();
const id = z.number().int().positive();

// ---------- Rooms ----------
export const RoomSchema = z.object({
  roomid: id,
  roomName: z.string().min(1),
  type: z.enum(RoomRules.types),
  accessible: z.boolean(),
  image: z.string(),
  description: z.string(),
  features: z.array(z.string()),
  roomPrice: z.number().int().min(RoomRules.price.min).max(RoomRules.price.max),
});
export const RoomListSchema = z.object({ rooms: z.array(RoomSchema) });
export type Room = z.infer<typeof RoomSchema>;

// ---------- Bookings ----------
export const BookingDatesSchema = z.object({ checkin: isoDate, checkout: isoDate });

export const BookingSchema = z.object({
  bookingid: id,
  roomid: z.number().int(),
  firstname: z.string(),
  lastname: z.string(),
  depositpaid: z.boolean(),
  bookingdates: BookingDatesSchema,
});
export type Booking = z.infer<typeof BookingSchema>;

export const CreatedBookingSchema = z.object({ bookingid: id, booking: BookingSchema });
export const BookingListSchema = z.object({ bookings: z.array(BookingSchema) });

/** Public availability endpoint: strict, because any guest detail appearing here is a privacy bug. */
export const BookingSummarySchema = z.strictObject({
  bookings: z.array(
    z.strictObject({ bookingDates: z.strictObject({ checkin: isoDate, checkout: isoDate }) }),
  ),
});

// ---------- Messages ----------
export const MessageSummarySchema = z.object({
  id,
  name: z.string(),
  subject: z.string(),
  read: z.boolean(),
});
export const MessageListSchema = z.object({ messages: z.array(MessageSummarySchema) });
export const MessageSchema = z.object({
  messageid: id,
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  subject: z.string(),
  description: z.string(),
});

// ---------- Branding ----------
export const BrandingSchema = z.object({
  name: z.string(),
  description: z.string(),
  directions: z.string(),
  logoUrl: z.string(),
  map: z.object({ latitude: z.number(), longitude: z.number() }),
  contact: z.object({ name: z.string(), phone: z.string(), email: z.string() }),
  address: z.object({
    line1: z.string(),
    line2: z.string(),
    postTown: z.string(),
    county: z.string(),
    postCode: z.string(),
  }),
});
export type Branding = z.infer<typeof BrandingSchema>;

// ---------- Errors ----------
/** Shape of the API's 400 validation errors. */
export const ValidationErrorSchema = z.object({
  error: z.literal('BAD_REQUEST'),
  errorCode: z.literal(400),
  errorMessage: z.string(),
  fieldErrors: z.array(z.string()).min(1),
});
