import { faker } from '@faker-js/faker';
import { MessageRules, type MessagePayload } from '@api/models';
import { uniqueId } from '@utils/unique';

/** The subject carries a unique id, which is how a message sent through the UI is found again. */
export function buildMessage(overrides: Partial<MessagePayload> = {}): MessagePayload {
  return {
    name: faker.person.fullName(),
    email: faker.internet.email({ provider: 'example.com' }),
    phone: faker.string.numeric(MessageRules.phone.min + 1),
    subject: `Enquiry ${uniqueId()}`,
    description: faker.lorem.sentence({ min: 8, max: 15 }),
    ...overrides,
  };
}
