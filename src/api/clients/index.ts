import type { APIRequestContext } from '@playwright/test';
import { AuthClient } from './auth.client';
import { BookingClient } from './booking.client';
import { BrandingClient } from './branding.client';
import { MessageClient } from './message.client';
import { RoomClient } from './room.client';

/** All resource clients bound to one request context (and therefore one identity). */
export interface ApiClients {
  auth: AuthClient;
  room: RoomClient;
  booking: BookingClient;
  message: MessageClient;
  branding: BrandingClient;
}

export function createApiClients(request: APIRequestContext, baseUrl?: string): ApiClients {
  return {
    auth: new AuthClient(request, baseUrl),
    room: new RoomClient(request, baseUrl),
    booking: new BookingClient(request, baseUrl),
    message: new MessageClient(request, baseUrl),
    branding: new BrandingClient(request, baseUrl),
  };
}

export { AuthClient, authHeaders, getSessionToken, SESSION_COOKIE } from './auth.client';
export { BookingClient } from './booking.client';
export { BrandingClient } from './branding.client';
export { MessageClient } from './message.client';
export { RoomClient } from './room.client';
