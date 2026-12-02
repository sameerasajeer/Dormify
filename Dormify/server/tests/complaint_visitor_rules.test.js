import request from 'supertest';
import { setupTestDB, seedBaseFixtures } from './test_helper.js';
import Complaint from '../models/Complaint.js';
import Visitor from '../models/Visitor.js';

describe('PHASE 7 - Complaints, Visitors, and Privacy Rules', () => {
  const { getApp } = setupTestDB();
  let fixtures;

  beforeEach(async () => {
    fixtures = await seedBaseFixtures();
  });

  const getClient = () => request(getApp());

  // -------------------------------------------------------------
  // 1. Complaint Flow & Role State Machine
  // -------------------------------------------------------------
  describe('Complaint Management & State Transitions', () => {
    it('resident creates a complaint successfully (201)', async () => {
      const res = await getClient()
        .post('/api/complaints')
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`)
        .send({
          title: 'Ceiling Fan Not Working',
          category: 'electrical',
          description: 'The ceiling fan in Room 101 stopped spinning.',
          priority: 'high'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('pending');
      expect(res.body.data.category).toBe('electrical');
    });

    it('blocks resident Bob from viewing Alice complaint (403)', async () => {
      const aliceComplaint = await Complaint.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        title: 'Leaking Tap',
        category: 'plumbing',
        description: 'Bathroom tap is dripping constantly',
        status: 'pending',
        priority: 'medium'
      });

      const res = await getClient()
        .get(`/api/complaints/${aliceComplaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.residentB}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/Cannot view another resident complaint/i);
    });

    it('blocks staff from viewing or updating an unassigned complaint (403)', async () => {
      const unassignedComplaint = await Complaint.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        title: 'Broken Chair',
        category: 'furniture',
        description: 'Study chair leg is broken',
        status: 'pending',
        priority: 'low',
        assignedTo: null
      });

      // Staff viewing unassigned complaint
      const viewRes = await getClient()
        .get(`/api/complaints/${unassignedComplaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`);
      expect(viewRes.status).toBe(403);

      // Staff updating unassigned complaint
      const updateRes = await getClient()
        .put(`/api/complaints/${unassignedComplaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({
          status: 'inProgress',
          adminNotes: 'I will inspect it'
        });
      expect(updateRes.status).toBe(403);
    });

    it('allows assigned staff to transition pending -> inProgress -> resolved with remarks (200)', async () => {
      const complaint = await Complaint.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        title: 'Wifi router offline',
        category: 'internet',
        description: '1st floor corridor router has no internet light',
        status: 'pending',
        priority: 'high',
        assignedTo: fixtures.users.staffUser._id
      });

      // 1. Pending -> inProgress
      const inProgressRes = await getClient()
        .put(`/api/complaints/${complaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({
          status: 'inProgress',
          adminNotes: 'Checking optic fiber connection at main switch.'
        });
      expect(inProgressRes.status).toBe(200);
      expect(inProgressRes.body.data.status).toBe('inProgress');

      // 2. inProgress -> resolved
      const resolvedRes = await getClient()
        .put(`/api/complaints/${complaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({
          status: 'resolved',
          adminNotes: 'Rebooted ONT and fiber signal is green.'
        });
      expect(resolvedRes.status).toBe(200);
      expect(resolvedRes.body.data.status).toBe('resolved');
    });

    it('blocks staff from cancelling complaints (403)', async () => {
      const complaint = await Complaint.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        title: 'Light flickering',
        category: 'electrical',
        description: 'Tube light flickering in 101',
        status: 'pending',
        priority: 'low',
        assignedTo: fixtures.users.staffUser._id
      });

      const res = await getClient()
        .put(`/api/complaints/${complaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({
          status: 'cancelled',
          adminNotes: 'Cannot fix'
        });
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/Staff cannot cancel complaints/i);
    });

    it('allows resident to cancel their own complaint only while pending (200 vs 400)', async () => {
      const pendingComplaint = await Complaint.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        title: 'Door squeak',
        category: 'other',
        description: 'Door hinge is making noise',
        status: 'pending',
        priority: 'low'
      });

      // Cancel while pending -> 200
      const cancelRes = await getClient()
        .put(`/api/complaints/${pendingComplaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`)
        .send({ status: 'cancelled' });
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('cancelled');

      // In-progress complaint cannot be cancelled by resident -> 400
      const inProgressComplaint = await Complaint.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        title: 'Geyser cold',
        category: 'electrical',
        description: 'Geyser not heating water',
        status: 'inProgress',
        priority: 'high'
      });

      const cancelInProgress = await getClient()
        .put(`/api/complaints/${inProgressComplaint._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`)
        .send({ status: 'cancelled' });
      expect(cancelInProgress.status).toBe(400);
      expect(cancelInProgress.body.message).toMatch(/Only pending complaints can be cancelled/i);
    });
  });

  // -------------------------------------------------------------
  // 2. Visitor Management & Check-in / Check-out Flows
  // -------------------------------------------------------------
  describe('Visitor Logging & Check-out Rules', () => {
    it('resident pre-registers visitor with residentId automatically bound (201)', async () => {
      const res = await getClient()
        .post('/api/visitors')
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`)
        .send({
          visitorName: 'John Doe',
          phone: '9123456780',
          purpose: 'Parent visiting',
          entryTime: new Date().toISOString()
        });

      expect(res.status).toBe(201);
      expect(res.body.data.residentUserId._id.toString()).toBe(fixtures.users.resAUser._id.toString());
      expect(res.body.data.visitorName).toBe('John Doe');
    });

    it('blocks resident Bob from viewing Alice visitor record (403)', async () => {
      const aliceVisitor = await Visitor.create({
        residentId: fixtures.residents.resAProfile._id,
        residentUserId: fixtures.users.resAUser._id,
        visitorName: 'Mary Smith',
        visitorPhone: '9876543210',
        purpose: 'Friend',
        entryTime: new Date()
      });

      const res = await getClient()
        .get(`/api/visitors/${aliceVisitor._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.residentB}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/Cannot view another resident visitor/i);
    });

    it('rejects duplicate check-out of an already checked-out visitor (400)', async () => {
      const visitor = await Visitor.create({
        residentId: fixtures.residents.resAProfile._id,
        residentUserId: fixtures.users.resAUser._id,
        visitorName: 'David Lee',
        visitorPhone: '9876543219',
        purpose: 'Delivery',
        entryTime: new Date(Date.now() - 3600000)
      });

      // First check-out -> 200
      const checkoutRes = await getClient()
        .put(`/api/visitors/${visitor._id}/checkout`)
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`);
      expect(checkoutRes.status).toBe(200);
      expect(checkoutRes.body.data.exitTime).not.toBeNull();

      // Second check-out -> 400
      const secondCheckout = await getClient()
        .put(`/api/visitors/${visitor._id}/checkout`)
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`);
      expect(secondCheckout.status).toBe(400);
      expect(secondCheckout.body.message).toMatch(/Visitor is already checked out/i);
    });
  });

  // -------------------------------------------------------------
  // 3. Roommate Privacy Enforcement
  // -------------------------------------------------------------
  describe('Roommate Privacy Rule', () => {
    it('masks roommate phone and email when a resident views a room (200)', async () => {
      // Alice views Room 102 (which has Bob as active occupant)
      const res = await getClient()
        .get(`/api/rooms/${fixtures.rooms.room102._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`);

      expect(res.status).toBe(200);
      // Roommates private list is empty or masked
      expect(res.body.data.residents).toEqual([]);
      // Beds only reveal occupied/available without contact info
      const beds = res.body.data.beds;
      expect(beds[0].status).toBe('occupied');
      expect(beds[0]).not.toHaveProperty('residentId.phone');
      expect(beds[0]).not.toHaveProperty('residentId.email');
    });

    it('reveals full occupant contact information when admin views a room (200)', async () => {
      const res = await getClient()
        .get(`/api/rooms/${fixtures.rooms.room102._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`);

      expect(res.status).toBe(200);
      expect(res.body.data.residents.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.residents[0].userId).toHaveProperty('phone');
      expect(res.body.data.residents[0].userId).toHaveProperty('email');
    });
  });
});

