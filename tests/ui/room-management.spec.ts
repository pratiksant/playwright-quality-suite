import { parseResponse } from '@api/response';
import { RoomListSchema, RoomSchema } from '@api/schemas';
import { buildRoom } from '@data/builders';
import { expect, test } from '@fixtures';
import { Tag } from '@utils/tags';

test.describe('Room management', { tag: [Tag.UI, Tag.REGRESSION] }, () => {
  test(
    'an admin can create a room and sees it in the room list',
    { tag: Tag.SMOKE },
    async ({ adminRoomsPage, testData }) => {
      const room = buildRoom({ type: 'Family', accessible: true, roomPrice: 145 });
      await adminRoomsPage.goto();

      await adminRoomsPage.createRoom(room);

      const row = adminRoomsPage.row(room.roomName);
      await expect(row).toContainText('Family');
      await expect(row).toContainText('145');
      // Registers the room for cleanup and proves it was really persisted.
      const created = await testData.trackRoomByName(room.roomName);
      expect(created).toMatchObject({ type: 'Family', accessible: true, roomPrice: 145 });
    },
  );

  test('an admin can change the price and features of a room', async ({
    adminRoomPage,
    adminApi,
    testData,
  }) => {
    const room = await testData.createRoom({ roomPrice: 100, features: ['TV'] });
    await adminRoomPage.goto(room.roomid);
    // Readiness check: editing before the room has loaded lets the late data overwrite our input.
    await expect(adminRoomPage.heading(room.roomName)).toBeVisible();

    await adminRoomPage.edit({ roomPrice: 321, features: ['WiFi', 'Views'] });

    await expect(adminRoomPage.detail('Room price')).toHaveText('Room price: 321');
    await expect(adminRoomPage.detail('Features')).toHaveText('Features: WiFi, Views');
    const saved = await parseResponse(await adminApi.room.get(room.roomid), RoomSchema);
    expect(saved).toMatchObject({ roomPrice: 321, features: ['WiFi', 'Views'] });
  });

  test('an admin can delete a room', async ({ adminRoomsPage, adminApi, testData }) => {
    const room = await testData.createRoom();
    await adminRoomsPage.goto();

    await adminRoomsPage.deleteRoom(room.roomName);

    await expect(adminRoomsPage.row(room.roomName)).toBeHidden();
    const { rooms } = await parseResponse(await adminApi.room.list(), RoomListSchema);
    expect(rooms.map((r) => r.roomid)).not.toContain(room.roomid);
  });

  test('a room without a name is not created', async ({ adminRoomsPage, adminApi }) => {
    const room = buildRoom({ roomName: '' });
    await adminRoomsPage.goto();

    await adminRoomsPage.createRoom(room);

    await expect(adminRoomsPage.validationErrors).toContainText('Room name must be set');
    const { rooms } = await parseResponse(await adminApi.room.list(), RoomListSchema);
    expect(rooms.filter((r) => r.roomName === '')).toHaveLength(0);
  });
});
