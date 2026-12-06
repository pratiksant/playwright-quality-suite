import type { APIResponse } from '@playwright/test';
import type { ApiClients } from '@api/clients';
import type { BookingPayload, MessagePayload, RoomPayload } from '@api/models';
import { expectStatus, parseResponse } from '@api/response';
import {
  BookingListSchema,
  CreatedBookingSchema,
  MessageListSchema,
  MessageSchema,
  RoomListSchema,
  type Booking,
  type Room,
} from '@api/schemas';
import { buildBooking, buildMessage, buildRoom } from './builders';

/**
 * Creates test data through the API and remembers it, so the owning fixture can delete it
 * after the test, even when the test fails. One instance per test = no shared state.
 */
export class TestDataManager {
  private readonly roomIds = new Set<number>();
  private readonly bookingIds = new Set<number>();
  private readonly messageIds = new Set<number>();

  constructor(private readonly admin: ApiClients) {}

  // ---------- Rooms ----------

  async createRoom(overrides: Partial<RoomPayload> = {}): Promise<Room> {
    const payload = buildRoom(overrides);
    await expectStatus(await this.admin.room.create(payload), 201);
    return this.trackRoomByName(payload.roomName);
  }

  /** Room creation returns no body, so the created room is found by its unique name. */
  async trackRoomIfCreated(response: APIResponse, roomName: string): Promise<void> {
    if (response.status() !== 201) return;
    await this.trackRoomByName(roomName);
  }

  /** Also used for rooms created through the UI. */
  async trackRoomByName(roomName: string): Promise<Room> {
    const { rooms } = await parseResponse(await this.admin.room.list(), RoomListSchema);
    const room = rooms.find((candidate) => candidate.roomName === roomName);
    if (!room) {
      throw new Error(`Room "${roomName}" was expected to exist but is not in the room list`);
    }
    this.roomIds.add(room.roomid);
    return room;
  }

  // ---------- Bookings ----------

  async createBooking(roomid: number, overrides: Partial<BookingPayload> = {}): Promise<Booking> {
    const response = await this.admin.booking.create(buildBooking({ roomid, ...overrides }));
    const created = await parseResponse(response, CreatedBookingSchema, 201);
    this.bookingIds.add(created.bookingid);
    return created.booking;
  }

  /**
   * For tests that call the create endpoint themselves: register whatever was created.
   * Call this BEFORE asserting, so data is cleaned up even if the assertion fails.
   */
  async trackBookingIfCreated(response: APIResponse): Promise<void> {
    if (response.status() !== 201) return;
    const created = await parseResponse(response, CreatedBookingSchema, 201);
    this.bookingIds.add(created.bookingid);
  }

  // ---------- Messages ----------

  async createMessage(overrides: Partial<MessagePayload> = {}): Promise<MessagePayload> {
    const payload = buildMessage(overrides);
    await this.trackMessageIfCreated(await this.admin.message.create(payload));
    return payload;
  }

  async trackMessageIfCreated(response: APIResponse): Promise<void> {
    if (response.status() !== 201) return;
    const message = await parseResponse(response, MessageSchema, 201);
    this.messageIds.add(message.messageid);
  }

  /** For messages sent through the UI: subjects are unique per test, so they identify the message. */
  async trackMessageBySubject(subject: string): Promise<void> {
    const { messages } = await parseResponse(await this.admin.message.list(), MessageListSchema);
    const message = messages.find((candidate) => candidate.subject === subject);
    if (!message) {
      throw new Error(`Message "${subject}" was expected to exist but is not in the inbox`);
    }
    this.messageIds.add(message.id);
  }

  // ---------- Teardown ----------

  /**
   * Order matters: bookings before rooms, because the API does not cascade room deletes
   * (DEF-006). Bookings made through the UI are not tracked individually, so we also sweep
   * every booking that belongs to one of our rooms.
   *
   * Successfully deleted ids are forgotten; failures are kept and reported, so the caller can
   * retry with a different session (see the testData fixture). 404 counts as deleted.
   */
  async cleanup(admin: ApiClients = this.admin): Promise<void> {
    for (const roomId of this.roomIds) {
      const response = await admin.booking.list(roomId);
      if (!response.ok()) continue;
      const { bookings } = await parseResponse(response, BookingListSchema);
      bookings.forEach((booking) => this.bookingIds.add(booking.bookingid));
    }

    const failures = [
      ...(await this.deleteAll('booking', this.bookingIds, (id) => admin.booking.delete(id))),
      ...(await this.deleteAll('room', this.roomIds, (id) => admin.room.delete(id))),
      ...(await this.deleteAll('message', this.messageIds, (id) => admin.message.delete(id))),
    ];

    if (failures.length > 0) {
      throw new Error(`Test data cleanup failed:\n${failures.join('\n')}`);
    }
  }

  private async deleteAll(
    kind: string,
    ids: Set<number>,
    remove: (id: number) => Promise<APIResponse>,
  ): Promise<string[]> {
    const failures: string[] = [];
    for (const id of [...ids]) {
      const status = (await remove(id)).status();
      if (status < 300 || status === 404) {
        ids.delete(id);
      } else {
        failures.push(`${kind} ${id}: HTTP ${status}`);
      }
    }
    return failures;
  }
}
