import type { APIResponse } from '@playwright/test';
import type { RoomPayload } from '../models';
import { BaseClient } from './base.client';

export class RoomClient extends BaseClient {
  list(): Promise<APIResponse> {
    return this.request.get(this.url('/room'));
  }

  get(roomId: number): Promise<APIResponse> {
    return this.request.get(this.url(`/room/${roomId}`));
  }

  /** Note: the API answers 201 with an EMPTY body, so callers must look the room up by name. */
  create(room: RoomPayload): Promise<APIResponse> {
    return this.request.post(this.url('/room'), { data: room });
  }

  update(roomId: number, room: RoomPayload): Promise<APIResponse> {
    return this.request.put(this.url(`/room/${roomId}`), { data: { roomid: roomId, ...room } });
  }

  delete(roomId: number): Promise<APIResponse> {
    return this.request.delete(this.url(`/room/${roomId}`));
  }
}
