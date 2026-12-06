import type { APIResponse } from '@playwright/test';
import type { Branding } from '../schemas';
import { BaseClient } from './base.client';

/**
 * Read-mostly in this suite: updating branding on the shared public instance would change
 * the site for every other visitor, so `update` is only exercised against local environments.
 */
export class BrandingClient extends BaseClient {
  get(): Promise<APIResponse> {
    return this.request.get(this.url('/branding'));
  }

  update(branding: Branding): Promise<APIResponse> {
    return this.request.put(this.url('/branding'), { data: branding });
  }
}
