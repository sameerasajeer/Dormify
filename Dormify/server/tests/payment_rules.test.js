import request from 'supertest';
import { setupTestDB, seedBaseFixtures } from './test_helper.js';
import Payment from '../models/Payment.js';
import { runOverdueCheck } from '../cron/overdueCron.js';

describe('PHASE 7 - Payment & Finance Rules', () => {
  const { getApp } = setupTestDB();
  let fixtures;

  beforeEach(async () => {
    fixtures = await seedBaseFixtures();
  });

  const getClient = () => request(getApp());

  // 1. Receipt Immutability Rule
  describe('Receipt Immutability', () => {
    it('blocks deletion of a finalized/paid receipt (400)', async () => {
      // Create a paid receipt for Alice
      const paidPayment = await Payment.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        amount: 6000,
        type: 'rent',
        month: '2026-09',
        status: 'paid',
        isSavedReceipt: true,
        dueDate: new Date('2026-09-05'),
        paidDate: new Date('2026-09-04'),
        paymentMethod: 'upi',
        description: 'September Rent'
      });

      const res = await getClient()
        .delete(`/api/payments/${paidPayment._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Cannot delete a payment record after it is saved as a receipt/i);

      // Verify payment still exists in database
      const stillExists = await Payment.findById(paidPayment._id);
      expect(stillExists).not.toBeNull();
    });

    it('allows deleting an un-receipted pending payment (200)', async () => {
      const pendingPayment = await Payment.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        amount: 500,
        type: 'fine',
        status: 'pending',
        isSavedReceipt: false,
        dueDate: new Date('2026-11-20'),
        description: 'Noise fine'
      });

      const res = await getClient()
        .delete(`/api/payments/${pendingPayment._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`);

      expect(res.status).toBe(200);

      const deleted = await Payment.findById(pendingPayment._id);
      expect(deleted).toBeNull();
    });
  });

  // 2. Audit Trail & Corrections
  describe('Payment Corrections Audit Trail', () => {
    it('appends a correction entry with remark to payment receipt (200)', async () => {
      const payment = await Payment.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        amount: 6000,
        type: 'rent',
        month: '2026-10',
        status: 'paid',
        isSavedReceipt: true,
        dueDate: new Date('2026-10-05'),
        paidDate: new Date('2026-10-05'),
        paymentMethod: 'bank_transfer',
        description: 'October Rent'
      });

      const res = await getClient()
        .post(`/api/payments/${payment._id}/correction`)
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({
          remark: 'Waiver applied for AC downtime of 3 days',
          newAmount: 5500
        });

      expect(res.status).toBe(200);
      expect(res.body.data.amount).toBe(5500);
      expect(res.body.data.corrections.length).toBe(1);
      expect(res.body.data.corrections[0].remark).toBe('Waiver applied for AC downtime of 3 days');
      expect(res.body.data.corrections[0].originalAmount).toBe(6000);
      expect(res.body.data.corrections[0].newAmount).toBe(5500);
    });
  });

  // 3. Duplicate Month Rent Constraint
  describe('Unique Billing Month Rent Rule', () => {
    it('blocks creating a duplicate rent payment for the same resident and billing month (400)', async () => {
      // First rent creation succeeds
      const firstRes = await getClient()
        .post('/api/payments')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({
          residentId: fixtures.residents.resAProfile._id,
          amount: 6000,
          type: 'rent',
          month: '2026-11',
          dueDate: new Date('2026-11-10').toISOString(),
          description: 'November Rent'
        });
      expect(firstRes.status).toBe(201);

      // Second rent creation for same resident & month must be rejected
      const secondRes = await getClient()
        .post('/api/payments')
        .set('Authorization', `Bearer ${fixtures.tokens.admin}`)
        .send({
          residentId: fixtures.residents.resAProfile._id,
          amount: 6000,
          type: 'rent',
          month: '2026-11',
          dueDate: new Date('2026-11-10').toISOString(),
          description: 'Duplicate November Rent'
        });

      expect(secondRes.status).toBe(400);
    });
  });

  // 4. Resident Ownership Rule
  describe('Payment Ownership Enforcement', () => {
    it('allows resident to fetch own payment detail (200)', async () => {
      const alicePayment = await Payment.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        amount: 6000,
        type: 'rent',
        month: '2026-08',
        status: 'paid',
        dueDate: new Date('2026-08-05'),
        paidDate: new Date('2026-08-04'),
        description: 'August Rent'
      });

      const res = await getClient()
        .get(`/api/payments/${alicePayment._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.residentA}`);

      expect(res.status).toBe(200);
      expect(res.body.data.amount).toBe(6000);
    });

    it('blocks resident Bob from viewing resident Alice payment detail (403)', async () => {
      const alicePayment = await Payment.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        amount: 6000,
        type: 'rent',
        month: '2026-07',
        status: 'paid',
        dueDate: new Date('2026-07-05'),
        description: 'July Rent'
      });

      const res = await getClient()
        .get(`/api/payments/${alicePayment._id}`)
        .set('Authorization', `Bearer ${fixtures.tokens.residentB}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/Cannot view another resident payment|Access denied/i);
    });
  });

  // 5. Overdue Cron Job Logic
  describe('Overdue Cron Job Functionality', () => {
    it('automatically transitions past-due pending payments to overdue status', async () => {
      const pastDueDate = new Date();
      pastDueDate.setDate(pastDueDate.getDate() - 5); // 5 days ago

      const pastDuePayment = await Payment.create({
        userId: fixtures.users.resAUser._id,
        residentId: fixtures.residents.resAProfile._id,
        amount: 6000,
        type: 'rent',
        month: '2026-05',
        status: 'pending',
        dueDate: pastDueDate,
        description: 'Old Unpaid Rent'
      });

      // Run overdue check
      const modifiedCount = await runOverdueCheck();
      expect(modifiedCount).toBeGreaterThanOrEqual(1);

      // Verify status changed to overdue
      const updated = await Payment.findById(pastDuePayment._id);
      expect(updated.status).toBe('overdue');
    });
  });
});

