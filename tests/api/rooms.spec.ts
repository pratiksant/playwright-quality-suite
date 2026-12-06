import { RoomRules } from '@api/models';
import { expectStatus, parseResponse } from '@api/response';
import { RoomListSchema, RoomSchema, ValidationErrorSchema } from '@api/schemas';
import { buildRoom } from '@data/builders';
import { expect, test } from '@fixtures';
import { boundaryCases } from '@utils/boundaries';
import { Defect, knownDefect } from '@utils/defects';
import { Tag } from '@utils/tags';

test.describe('Rooms API', { tag: [Tag.API, Tag.REGRESSION] }, () => {
  test.describe('browsing as a guest', () => {
    test('every listed room matches the room schema', { tag: Tag.SMOKE }, async ({ guestApi }) => {
      const { rooms } = await parseResponse(await guestApi.room.list(), RoomListSchema);

      expect(rooms.length).toBeGreaterThan(0);
    });

    test('a guest can view the details of a single room', async ({ guestApi, testData }) => {
      const room = await testData.createRoom();

      const fetched = await parseResponse(await guestApi.room.get(room.roomid), RoomSchema);

      expect(fetched).toEqual(room);
    });

    test('requesting a room that does not exist returns 404', async ({
      adminApi,
      guestApi,
      testData,
    }) => {
      knownDefect(Defect.MISSING_ROOM_RETURNS_500);
      // A room we just deleted is guaranteed not to exist, unlike a "magic" id such as 99999.
      const room = await testData.createRoom();
      await expectStatus(await adminApi.room.delete(room.roomid), 202);

      const response = await guestApi.room.get(room.roomid);

      expect(response.status()).toBe(404);
    });
  });

  test.describe('managing rooms as an admin', () => {
    test(
      'an admin can create a room and it appears in the room list',
      { tag: Tag.SMOKE },
      async ({ adminApi, testData }) => {
        const payload = buildRoom();

        const response = await adminApi.room.create(payload);
        await testData.trackRoomIfCreated(response, payload.roomName);

        expect(response.status()).toBe(201);
        const { rooms } = await parseResponse(await adminApi.room.list(), RoomListSchema);
        expect(rooms).toContainEqual(expect.objectContaining(payload));
      },
    );

    test('an admin can update every detail of a room', async ({ adminApi, testData }) => {
      const room = await testData.createRoom({ type: 'Single', accessible: false, roomPrice: 50 });
      const changes = buildRoom({ type: 'Suite', accessible: true, roomPrice: 500 });

      const updated = await parseResponse(
        await adminApi.room.update(room.roomid, changes),
        RoomSchema,
        202,
      );

      expect(updated).toEqual({ roomid: room.roomid, ...changes });
      const fetched = await parseResponse(await adminApi.room.get(room.roomid), RoomSchema);
      expect(fetched).toEqual(updated);
    });

    test('an admin can delete a room and it disappears from the room list', async ({
      adminApi,
      testData,
    }) => {
      const room = await testData.createRoom();

      await expectStatus(await adminApi.room.delete(room.roomid), 202);

      const { rooms } = await parseResponse(await adminApi.room.list(), RoomListSchema);
      expect(rooms.map((r) => r.roomid)).not.toContain(room.roomid);
    });

    test('deleting a room also removes its bookings', async ({ adminApi, testData }) => {
      knownDefect(Defect.ROOM_DELETE_ORPHANS_BOOKINGS);
      const room = await testData.createRoom();
      const booking = await testData.createBooking(room.roomid);

      await expectStatus(await adminApi.room.delete(room.roomid), 202);

      expect((await adminApi.booking.get(booking.bookingid)).status()).toBe(404);
    });
  });

  test.describe('validation', () => {
    test('a room without a name is rejected with a field error', async ({ adminApi, testData }) => {
      const payload = buildRoom({ roomName: '' });

      const response = await adminApi.room.create(payload);
      await testData.trackRoomIfCreated(response, payload.roomName);

      const error = await parseResponse(response, ValidationErrorSchema, 400);
      expect(error.fieldErrors).toContain('Room name must be set');
    });

    test('a room with an unsupported type is rejected with a field error', async ({
      adminApi,
      testData,
    }) => {
      // Cast: deliberately sending a value the type system (correctly) forbids.
      const payload = buildRoom({ type: 'Castle' as never });

      const response = await adminApi.room.create(payload);
      await testData.trackRoomIfCreated(response, payload.roomName);

      const error = await parseResponse(response, ValidationErrorSchema, 400);
      expect(error.fieldErrors.join()).toContain('Single, Double, Twin, Family or Suite');
    });

    for (const { value: price, valid } of boundaryCases(RoomRules.price)) {
      test(`a room priced at ${price} is ${valid ? 'accepted' : 'rejected'}`, async ({
        adminApi,
        testData,
      }) => {
        const payload = buildRoom({ roomPrice: price });

        const response = await adminApi.room.create(payload);
        await testData.trackRoomIfCreated(response, payload.roomName);

        expect(response.status()).toBe(valid ? 201 : 400);
      });
    }

    test('validation errors do not expose server implementation details', async ({
      adminApi,
      testData,
    }) => {
      knownDefect(Defect.ERRORS_LEAK_INTERNALS);
      const payload = buildRoom({ roomPrice: 0 });

      const response = await adminApi.room.create(payload);
      await testData.trackRoomIfCreated(response, payload.roomName);

      const error = await parseResponse(response, ValidationErrorSchema, 400);
      expect(error.errorMessage).not.toMatch(
        /org\.springframework|com\.automationintesting|java\./,
      );
    });
  });

  test.describe('access control', () => {
    test('a guest cannot create a room', async ({ guestApi, testData }) => {
      const payload = buildRoom();

      const response = await guestApi.room.create(payload);
      await testData.trackRoomIfCreated(response, payload.roomName);

      expect(response.status()).toBe(403);
    });

    test('a guest cannot update a room', async ({ guestApi, testData }) => {
      const room = await testData.createRoom();

      const response = await guestApi.room.update(room.roomid, buildRoom());

      expect(response.status()).toBe(403);
      const unchanged = await parseResponse(await guestApi.room.get(room.roomid), RoomSchema);
      expect(unchanged).toEqual(room);
    });

    test('a guest cannot delete a room', async ({ guestApi, testData }) => {
      const room = await testData.createRoom();

      const response = await guestApi.room.delete(room.roomid);

      expect(response.status()).toBe(403);
      await expectStatus(await guestApi.room.get(room.roomid), 200);
    });
  });
});
