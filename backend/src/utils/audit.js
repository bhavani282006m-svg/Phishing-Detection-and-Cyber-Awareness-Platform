const AuditLog = require('../models/AuditLog');

async function audit(req, action, targetType, targetId, metadata = {}) {
  await AuditLog.create({
    actor: req.user ? req.user._id : undefined,
    action,
    targetType,
    targetId: targetId ? String(targetId) : undefined,
    metadata,
    ip: req.ip
  });
}

module.exports = audit;
