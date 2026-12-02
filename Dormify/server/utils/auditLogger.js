import AuditLog from '../models/AuditLog.js';

/**
 * Log administrative and operational actions to the audit trail
 * @param {Object} req - Express request object (containing req.user)
 * @param {Object} entry - { action, entityType, entityId, details }
 */
export const logAudit = async (req, { action, entityType, entityId = null, details = {} }) => {
  try {
    const performedBy = req?.user?._id || req?.user?.id;
    if (!performedBy) return;

    await AuditLog.create({
      performedBy,
      performerName: req.user.name || 'Admin',
      performerRole: req.user.role || 'admin',
      action,
      entityType,
      entityId,
      details
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
  }
};

export default logAudit;
