import type { APIResponse } from '@playwright/test';
import type { MessagePayload } from '../models';
import { BaseClient } from './base.client';

export class MessageClient extends BaseClient {
  list(): Promise<APIResponse> {
    return this.request.get(this.url('/message'));
  }

  get(messageId: number): Promise<APIResponse> {
    return this.request.get(this.url(`/message/${messageId}`));
  }

  create(message: MessagePayload): Promise<APIResponse> {
    return this.request.post(this.url('/message'), { data: message });
  }

  delete(messageId: number): Promise<APIResponse> {
    return this.request.delete(this.url(`/message/${messageId}`));
  }
}
