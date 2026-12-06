import { faker } from '@faker-js/faker';
import { RoomRules, type RoomPayload } from '@api/models';
import { uniqueId } from '@utils/unique';

/**
 * Factory with sensible random defaults; a test overrides only the fields it cares about,
 * which keeps each test focused on its intent: buildRoom({ roomPrice: 999 }).
 */
export function buildRoom(overrides: Partial<RoomPayload> = {}): RoomPayload {
  return {
    roomName: `QA-${uniqueId()}`,
    type: faker.helpers.arrayElement(RoomRules.types),
    accessible: faker.datatype.boolean(),
    description: faker.lorem.sentence(),
    image: '/images/room2.jpg',
    roomPrice: faker.number.int(RoomRules.price),
    features: faker.helpers.arrayElements(RoomRules.features, { min: 1, max: 3 }),
    ...overrides,
  };
}
