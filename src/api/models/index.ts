import type { RoomRules } from './validation-rules';

/**
 * Request payloads: what we SEND. Response shapes (what we RECEIVE) live in ../schemas,
 * because responses need runtime validation and requests don't.
 */

export type Credentials = {
  username: string;
  password: string;
};

export type RoomType = (typeof RoomRules.types)[number];

export type RoomPayload = {
  roomName: string;
  type: RoomType;
  accessible: boolean;
  description: string;
  image: string;
  roomPrice: number;
  features: string[];
};

export type BookingDates = {
  checkin: string; // ISO date, yyyy-mm-dd
  checkout: string;
};

export type BookingPayload = {
  roomid: number;
  firstname: string;
  lastname: string;
  depositpaid: boolean;
  email: string;
  phone: string;
  bookingdates: BookingDates;
};

export type MessagePayload = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  description: string;
};

export * from './validation-rules';
