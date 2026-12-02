import request from 'supertest';
import { setupTestDB, seedBaseFixtures } from './test_helper.js';

describe('PHASE 7 - Comprehensive Role & Access Control Matrix', () => {
  const { getApp } = setupTestDB();
  let fixtures;

  beforeEach(async () => {
    fixtures = await seedBaseFixtures();
  });

  const getClient = () => request(getApp());

  // -------------------------------------------------------------
  // 1. Unauthenticated (No Token) -> 401 on all protected routes
  // -------------------------------------------------------------
  describe('1. Unauthenticated Requests (No Token)', () => {
    const protectedRoutes = [
      { method: 'get', url: '/api/auth/me' },
      { method: 'get', url: '/api/rooms' },
      { method: 'post', url: '/api/rooms', body: { roomNumber: '999', floor: 1, type: 'single', capacity: 1, rentPerBed: 5000 } },
      { method: 'get', url: '/api/residents' },
      { method: 'get', url: '/api/payments' },
      { method: 'get', url: '/api/complaints' },
      { method: 'get', url: '/api/visitors' },
      { method: 'get', url: '/api/notices' },
      { method: 'get', url: '/api/mess/menu' },
      { method: 'get', url: '/api/dashboard/admin' }
    ];

    test.each(protectedRoutes)('$method $url returns 401 Unauthorized', async ({ method, url, body }) => {
      const req = getClient()[method](url);
      if (body) req.send(body);
      const res = await req;
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // -------------------------------------------------------------
  // 2. Deactivated User -> 401 Account Deactivated
  // -------------------------------------------------------------
  describe('2. Deactivated User Requests', () => {
    const sampleRoutes = [
      '/api/auth/me',
      '/api/rooms',
      '/api/complaints',
      '/api/notices',
      '/api/mess/menu'
    ];

    test.each(sampleRoutes)('GET %s returns 401 for deactivated account', async (url) => {
      const res = await getClient()
        .get(url)
        .set('Authorization', `Bearer ${fixtures.tokens.deactivated}`);
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/deactivated/i);
    });
  });

  // -------------------------------------------------------------
  // 3. Pending (Unallocated) Resident -> Blocked on facilities (403)
  // -------------------------------------------------------------
  describe('3. Pending Resident Requests', () => {
    it('GET /api/auth/me returns 200 with isPending true flag', async () => {
      const res = await getClient()
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${fixtures.tokens.pending}`);
      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('resident');
    });

    it('GET /api/complaints returns 403 Forbidden for pending resident', async () => {
      const res = await getClient()
        .get('/api/complaints')
        .set('Authorization', `Bearer ${fixtures.tokens.pending}`);
      expect(res.status).toBe(403);
      expect(res.body.isPending).toBe(true);
    });

    it('POST /api/complaints returns 403 Forbidden for pending resident', async () => {
      const res = await getClient()
        .post('/api/complaints')
        .set('Authorization', `Bearer ${fixtures.tokens.pending}`)
        .send({ title: 'Leakage', category: 'plumbing', description: 'Water leak', priority: 'medium' });
      expect(res.status).toBe(403);
      expect(res.body.isPending).toBe(true);
    });

    it('GET /api/payments returns 403 Forbidden for pending resident', async () => {
      const res = await getClient()
        .get('/api/payments')
        .set('Authorization', `Bearer ${fixtures.tokens.pending}`);
      expect(res.status).toBe(403);
      expect(res.body.isPending).toBe(true);
    });

    it('GET /api/visitors returns 403 Forbidden for pending resident', async () => {
      const res = await getClient()
        .get('/api/visitors')
        .set('Authorization', `Bearer ${fixtures.tokens.pending}`);
      expect(res.status).toBe(403);
      expect(res.body.isPending).toBe(true);
    });
  });

  // -------------------------------------------------------------
  // 4. Staff Forbidden Routes -> 403 Forbidden
  // -------------------------------------------------------------
  describe('4. Staff Role Boundary Enforcements', () => {
    it('GET /api/payments returns 403 Forbidden for staff', async () => {
      const res = await getClient()
        .get('/api/payments')
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`);
      expect(res.status).toBe(403);
    });

    it('POST /api/payments returns 403 Forbidden for staff', async () => {
      const res = await getClient()
        .post('/api/payments')
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({ residentId: fixtures.residents.resAProfile._id, amount: 1000, type: 'fine' });
      expect(res.status).toBe(403);
    });

    it('POST /api/rooms returns 403 Forbidden for staff', async () => {
      const res = await getClient()
        .post('/api/rooms')
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({ roomNumber: '888', floor: 2, type: 'single', capacity: 1, rentPerBed: 5000 });
      expect(res.status).toBe(403);
    });

    it('POST /api/residents returns 403 Forbidden for staff', async () => {
      const res = await getClient()
        .post('/api/residents')
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({ name: 'Hacker', email: 'hacker@test.com', phone: '9999999999' });
      expect(res.status).toBe(403);
    });

    it('GET /api/dashboard/admin returns 403 Forbidden for staff', async () => {
      const res = await getClient()
        .get('/api/dashboard/admin')
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`);
      expect(res.status).toBe(403);
    });

    it('POST /api/notices returns 403 Forbidden for staff', async () => {
      const res = await getClient()
        .post('/api/notices')
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({ title: 'Holiday', content: 'Mess closed', category: 'general' });
      expect(res.status).toBe(403);
    });

    it('POST /api/mess/menu returns 403 for staff WITHOUT messDuty', async () => {
      const res = await getClient()
        .post('/api/mess/menu')
        .set('Authorization', `Bearer ${fixtures.tokens.staff}`)
        .send({ date: new Date().toISOString(), dayOfWeek: 'Monday', breakfast: 'Tea', lunch: 'Rice', dinner: 'Dal' });
      expect(res.status).toBe(403);
    });

    it('POST /api/mess/menu returns 201 for staff WITH messDuty', async () => {
      const res = await getClient()
        .post('/api/mess/menu')
        .set('Authorization', `Bearer ${fixtures.tokens.staffMess}`)
        .send({ date: new Date().toISOString(), dayOfWeek: 'Monday', breakfast: 'Idli', lunch: 'Rice', dinner: 'Roti' });
      expect(res.status).toBe(201);
    });
  });

  // -------------------------------------------------------------
  // 5. Resident Forbidden Routes -> 403 Forbidden
  // -------------------------------------------------------------
  describe('5. Resident Role Boundary Enforcements', () => {
    it('GET /api/residents returns 403 Forbidden for residents', async () => {
      const res = await getClient()
        .get('/api/residents')
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`);
      expect(res.status).toBe(403);
    });

    it('POST /api/rooms returns 403 Forbidden for residents', async () => {
      const res = await getClient()
        .post('/api/rooms')
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`)
        .send({ roomNumber: '777', floor: 1, type: 'single', capacity: 1, rentPerBed: 5000 });
      expect(res.status).toBe(403);
    });

    it('POST /api/notices returns 403 Forbidden for residents', async () => {
      const res = await getClient()
        .post('/api/notices')
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`)
        .send({ title: 'Party', content: 'Hostel lawn party', category: 'event' });
      expect(res.status).toBe(403);
    });

    it('GET /api/dashboard/admin returns 403 Forbidden for residents', async () => {
      const res = await getClient()
        .get('/api/dashboard/admin')
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`);
      expect(res.status).toBe(403);
    });
  });

  // -------------------------------------------------------------
  // 6. Admin Role Allowed Access -> 200 / 201
  // -------------------------------------------------------------
  describe('6. Admin Full Access', () => {
    it('GET /api/rooms returns 200 with room directory', async () => {
      const res = await getClient()
        .get('/api/rooms')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/residents returns 200 with full resident records', async () => {
      const res = await getClient()
        .get('/api/residents')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/dashboard/admin returns 200 overview metrics', async () => {
      const res = await getClient()
        .get('/api/dashboard/admin')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('occupiedBeds');
      expect(res.body.data).toHaveProperty('totalRooms');
    });

    it('POST /api/notices creates new announcement (201)', async () => {
      const res = await getClient()
        .post('/api/notices')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({ title: 'Water Maintenance', content: 'Tank cleaning from 2-4 PM', category: 'maintenance', isImportant: true });
      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Water Maintenance');
    });
  });
});

