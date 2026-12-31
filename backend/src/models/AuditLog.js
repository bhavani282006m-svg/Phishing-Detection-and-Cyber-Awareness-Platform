const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  action: { type: String, required: true, index: true },
  targetType: { type: String, required: true },
  targetId: String,
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  ip: String
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('AuditLog', auditLogSchema);
