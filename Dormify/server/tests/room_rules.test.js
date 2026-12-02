import request from 'supertest';
import { setupTestDB, seedBaseFixtures } from './test_helper.js';
import Room from '../models/Room.js';
import Resident from '../models/Resident.js';
import Payment from '../models/Payment.js';

describe('PHASE 7 - Room & Allocation Rules', () => {
  const { getApp } = setupTestDB();
  let fixtures;

  beforeEach(async () => {
    fixtures = await seedBaseFixtures();
  });

  const getClient = () => request(getApp());

  // 1. Double Bed Allocation Block
  it('blocks double-allocation when assigning an already occupied bed (400)', async () => {
    // Bed 1 in Room 101 is already occupied by Resident Alice
    const res = await getClient()
      .post(`/api/rooms/${fixtures.rooms.room101._id}/assign`)
      .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
      .send({
        residentId: fixtures.residents.pendingProfile._id,
        bedNumber: '1'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already occupied|Cannot double-allocate/i);
  });

  // 2. Maintenance Room Allocation Block
  it('blocks assignment to a room currently under maintenance (400)', async () => {
    const res = await getClient()
      .post(`/api/rooms/${fixtures.rooms.roomMaintenance._id}/assign`)
      .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
      .send({
        residentId: fixtures.residents.pendingProfile._id,
        bedNumber: '1'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/maintenance/i);
  });

  // 3. Successful Assignment to Available Bed
  it('successfully assigns pending resident to available Bed 2 in Room 102 (200)', async () => {
    const res = await getClient()
      .post(`/api/rooms/${fixtures.rooms.room102._id}/assign`)
      .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
      .send({
        residentId: fixtures.residents.pendingProfile._id,
        bedNumber: '2'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.resident.status).toBe('active');
    expect(res.body.data.resident.bedNumber).toBe('2');

    // Verify bed is marked occupied and room status is occupied (both beds taken)
    const updatedRoom = await Room.findById(fixtures.rooms.room102._id);
    const bed2 = updatedRoom.beds.find((b) => b.bedNumber === '2');
    expect(bed2.status).toBe('occupied');
    expect(updatedRoom.status).toBe('occupied');
  });

  // 4. Move Resident Rules
  describe('Move Resident Flow', () => {
    it('blocks moving resident to a maintenance room (400)', async () => {
      const res = await getClient()
        .post('/api/rooms/move')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({
          residentId: fixtures.residents.resAProfile._id,
          toRoomId: fixtures.rooms.roomMaintenance._id,
          toBedNumber: '1'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/maintenance/i);
    });

    it('blocks moving resident to an already occupied bed (400)', async () => {
      // Bed 1 in Room 102 is occupied by Bob
      const res = await getClient()
        .post('/api/rooms/move')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({
          residentId: fixtures.residents.resAProfile._id,
          toRoomId: fixtures.rooms.room102._id,
          toBedNumber: '1'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/already occupied/i);
    });

    it('moves Alice from Room 101 Bed 1 to Room 102 Bed 2, recomputing both rooms (200)', async () => {
      const res = await getClient()
        .post('/api/rooms/move')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({
          residentId: fixtures.residents.resAProfile._id,
          toRoomId: fixtures.rooms.room102._id,
          toBedNumber: '2'
        });

      expect(res.status).toBe(200);

      // Verify Old Room (101) is now available and bed 1 freed
      const oldRoom = await Room.findById(fixtures.rooms.room101._id);
      expect(oldRoom.beds[0].status).toBe('available');
      expect(oldRoom.beds[0].residentId).toBeNull();
      expect(oldRoom.status).toBe('available');

      // Verify New Room (102) has bed 2 occupied by Alice
      const newRoom = await Room.findById(fixtures.rooms.room102._id);
      const bed2 = newRoom.beds.find((b) => b.bedNumber === '2');
      expect(bed2.status).toBe('occupied');
      expect(bed2.residentId.toString()).toBe(fixtures.residents.resAProfile._id.toString());
      expect(newRoom.status).toBe('occupied');
    });
  });

  // 5. Unassign Resident Rule
  it('unassigns resident from Room 101, resets resident to pending and frees bed (200)', async () => {
    const res = await getClient()
      .post(`/api/rooms/${fixtures.rooms.room101._id}/unassign`)
      .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
      .send({
        residentId: fixtures.residents.resAProfile._id
      });

    expect(res.status).toBe(200);
    expect(res.body.data.resident.status).toBe('pending');
    expect(res.body.data.resident.roomId).toBeNull();
    expect(res.body.data.resident.bedNumber).toBeNull();

    // Verify bed freed in database
    const room101 = await Room.findById(fixtures.rooms.room101._id);
    expect(room101.beds[0].status).toBe('available');
    expect(room101.status).toBe('available');
  });

  // 6. Check-Out Resident with Unpaid Dues Confirmation
  describe('Resident Check-out Rules', () => {
    it('blocks checkout without explicit confirmation when unpaid dues exist (400)', async () => {
      // Create pending rent for Alice
      await Payment.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        amount: 6000,
        type: 'rent',
        month: '2026-10',
        status: 'pending',
        dueDate: new Date('2026-10-05'),
        description: 'October Rent'
      });

      // Checkout attempt without confirmUnpaidDues
      const res = await getClient()
        .put(`/api/residents/${fixtures.residents.resAProfile._id}/checkout`)
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.requiresConfirmation).toBe(true);
      expect(res.body.unpaidCount).toBe(1);
    });

    it('succeeds checkout with confirmUnpaidDues: true, frees bed and marks checkedOut (200)', async () => {
      const res = await getClient()
        .put(`/api/residents/${fixtures.residents.resAProfile._id}/checkout`)
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({ confirmUnpaidDues: true });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('checkedOut');
      expect(res.body.data.roomId).toBeNull();
      expect(res.body.data.bedNumber).toBeNull();

      // Verify bed 1 in room 101 was freed
      const room = await Room.findById(fixtures.rooms.room101._id);
      expect(room.beds[0].status).toBe('available');
      expect(room.status).toBe('available');

      // Second check-out attempt returns 400 (already checked out)
      const secondAttempt = await getClient()
        .put(`/api/residents/${fixtures.residents.resAProfile._id}/checkout`)
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({ confirmUnpaidDues: true });

      expect(secondAttempt.status).toBe(400);
      expect(secondAttempt.body.message).toMatch(/already checked out/i);
    });
  });

  // 7. Capacity Reduction Safety Constraint
  it('blocks reducing room capacity below active occupancy (400)', async () => {
    // Room 102: occupy bed 2 so occupiedCount is 2
    const room = await Room.findById(fixtures.rooms.room102._id);
    room.beds[1].status = 'occupied';
    room.beds[1].residentId = fixtures.residents.resAProfile._id;
    await room.save();

    const res = await getClient()
      .put(`/api/rooms/${fixtures.rooms.room102._id}`)
      .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
      .send({ capacity: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Cannot reduce room capacity/i);
  });
});
