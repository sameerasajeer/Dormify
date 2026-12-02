import express from 'express';
import {
  getAdminDashboard,
  getResidentDashboard,
  getStaffDashboard,
  getAuditLogs,
  deleteAuditLog,
  clearAuditLogs,
  exportReportCSV
} from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/admin', protect, authorize('admin'), getAdminDashboard);
router.get('/resident', protect, authorize('resident'), getResidentDashboard);
router.get('/staff', protect, authorize('staff'), getStaffDashboard);

router.get('/audit-logs', protect, authorize('admin'), getAuditLogs);
router.delete('/audit-logs/:id', protect, authorize('admin'), deleteAuditLog);
router.delete('/audit-logs', protect, authorize('admin'), clearAuditLogs);
router.get('/reports/:type/csv', protect, authorize('admin'), exportReportCSV);

export default router;
