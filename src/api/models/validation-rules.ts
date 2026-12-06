/**
 * Server-side validation rules, observed by probing the API (no public spec exists).
 *
 * Builders use these to generate valid data, and boundary tests derive their cases from them,
 * so if the API's rules change there is exactly one place to update.
 */
export const BookingRules = {
  firstname: { min: 3, max: 18 },
  lastname: { min: 3, max: 30 },
  phone: { min: 11, max: 21 },
} as const;

export const RoomRules = {
  price: { min: 1, max: 999 },
  types: ['Single', 'Double', 'Twin', 'Family', 'Suite'],
  features: ['WiFi', 'TV', 'Radio', 'Refreshments', 'Safe', 'Views'],
} as const;

export interface LengthRule {
  readonly min: number;
  readonly max: number;
}

export const MessageRules = {
  phone: { min: 11, max: 21 },
  subject: { min: 5, max: 100 },
  description: { min: 20, max: 2000 },
} as const;
