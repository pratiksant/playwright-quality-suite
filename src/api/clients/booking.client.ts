import type { APIResponse } from '@playwright/test';
import type { BookingPayload } from '../models';
import { BaseClient } from './base.client';

export class BookingClient extends BaseClient {
  /** Admin only. Optionally filtered to one room. */
  list(roomId?: number): Promise<APIResponse> {
    return this.request.get(this.url('/booking'), {
      ...(roomId !== undefined && { params: { roomid: roomId } }),
    });
  }

  get(bookingId: number): Promise<APIResponse> {
    return this.request.get(this.url(`/booking/${bookingId}`));
  }

  /** Public: guests create bookings without logging in. */
  create(booking: BookingPayload): Promise<APIResponse> {
    return this.request.post(this.url('/booking'), { data: booking });
  }

  update(bookingId: number, booking: BookingPayload): Promise<APIResponse> {
    return this.request.put(this.url(`/booking/${bookingId}`), {
      data: { bookingid: bookingId, ...booking },
    });
  }

  delete(bookingId: number): Promise<APIResponse> {
    return this.request.delete(this.url(`/booking/${bookingId}`));
  }

  /** Public availability view: booked date ranges only. */
  summary(roomId: number): Promise<APIResponse> {
    return this.request.get(this.url('/booking/summary'), { params: { roomid: roomId } });
  }
}
