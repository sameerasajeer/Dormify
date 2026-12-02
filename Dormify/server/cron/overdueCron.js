import cron from 'node-cron';
import Payment from '../models/Payment.js';

/**
 * Check and mark past-due pending payments as 'overdue'
 */
export const runOverdueCheck = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const result = await Payment.updateMany(
    {
      status: 'pending',
      dueDate: { $lt: today }
    },
    {
      $set: { status: 'overdue' }
    }
  );

  if (result.modifiedCount > 0) {
    console.log(`[Cron] Marked ${result.modifiedCount} overdue payment(s).`);
  }
  return result.modifiedCount;
};

/**
 * Daily cron job to mark past-due pending payments as 'overdue'
 * Runs daily at midnight (00:00:00)
 */
export const initOverdueCron = () => {
  cron.schedule('0 0 * * *', async () => {
    try {
      await runOverdueCheck();
    } catch (err) {
      console.error('[Cron] Failed to run daily overdue payments job:', err.message);
    }
  });

  console.log('[Cron] Daily payment overdue checker initialized (0 0 * * *).');
};

export default initOverdueCron;
