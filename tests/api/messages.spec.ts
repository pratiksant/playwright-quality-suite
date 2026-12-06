import { faker } from '@faker-js/faker';
import { MessageRules } from '@api/models';
import { expectStatus, parseResponse } from '@api/response';
import { MessageSchema, ValidationErrorSchema } from '@api/schemas';
import { buildMessage } from '@data/builders';
import { expect, test } from '@fixtures';
import { boundaryCases } from '@utils/boundaries';
import { Defect, knownDefect } from '@utils/defects';
import { Tag } from '@utils/tags';

test.describe('Messages API', { tag: [Tag.API, Tag.REGRESSION] }, () => {
  test(
    'a guest can send a message to the hotel',
    { tag: Tag.SMOKE },
    async ({ guestApi, testData }) => {
      const payload = buildMessage();

      const response = await guestApi.message.create(payload);
      await testData.trackMessageIfCreated(response);

      const message = await parseResponse(response, MessageSchema, 201);
      expect(message).toEqual({ messageid: message.messageid, ...payload });
    },
  );

  test('an admin can read the full details of a message', async ({
    adminApi,
    guestApi,
    testData,
  }) => {
    const response = await guestApi.message.create(buildMessage());
    await testData.trackMessageIfCreated(response);
    const sent = await parseResponse(response, MessageSchema, 201);

    const read = await parseResponse(await adminApi.message.get(sent.messageid), MessageSchema);

    expect(read).toEqual(sent);
  });

  test("a guest cannot read another guest's message details", async ({ guestApi, testData }) => {
    knownDefect(Defect.MESSAGE_PII_PUBLIC);
    const response = await guestApi.message.create(buildMessage());
    await testData.trackMessageIfCreated(response);
    const sent = await parseResponse(response, MessageSchema, 201);

    // A second anonymous caller must not see the sender's email and phone.
    expect((await guestApi.message.get(sent.messageid)).status()).toBe(403);
  });

  test('a guest cannot delete a message', async ({ guestApi, adminApi, testData }) => {
    const response = await guestApi.message.create(buildMessage());
    await testData.trackMessageIfCreated(response);
    const sent = await parseResponse(response, MessageSchema, 201);

    expect((await guestApi.message.delete(sent.messageid)).status()).toBe(403);
    await expectStatus(await adminApi.message.get(sent.messageid), 200);
  });

  test.describe('field validation', () => {
    const lengthRules = [
      { field: 'subject', rule: MessageRules.subject },
      { field: 'description', rule: MessageRules.description },
    ] as const;

    for (const { field, rule } of lengthRules) {
      const cases = boundaryCases(rule);

      for (const { value: length } of cases.filter((c) => c.valid)) {
        test(`a ${length}-character ${field} is accepted`, async ({ guestApi, testData }) => {
          const response = await guestApi.message.create(
            buildMessage({ [field]: faker.string.alpha(length) }),
          );
          await testData.trackMessageIfCreated(response);

          expect(response.status()).toBe(201);
        });
      }

      for (const { value: length } of cases.filter((c) => !c.valid)) {
        test(`a ${length}-character ${field} is rejected with a field error`, async ({
          guestApi,
          testData,
        }) => {
          const response = await guestApi.message.create(
            buildMessage({ [field]: faker.string.alpha(length) }),
          );
          await testData.trackMessageIfCreated(response);

          const error = await parseResponse(response, ValidationErrorSchema, 400);
          expect(error.fieldErrors.join(' ')).toContain(`between ${rule.min} and ${rule.max}`);
        });
      }
    }
  });
});
