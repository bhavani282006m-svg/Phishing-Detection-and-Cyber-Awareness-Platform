const mongoose = require('mongoose');

const scanHistorySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['url', 'email', 'sms'], required: true, index: true },
  input: { type: String, required: true, maxlength: 10000, select: false },
  score: { type: Number, required: true, min: 0, max: 100 },
  category: { type: String, enum: ['safe', 'suspicious', 'phishing'], required: true },
  reasons: [{ type: String }],
  recommendations: [{ type: String }],
  indicators: [{ type: String }]
}, { timestamps: true, versionKey: false });

scanHistorySchema.index({ input: 'text', reasons: 'text', indicators: 'text' });

module.exports = mongoose.model('ScanHistory', scanHistorySchema);
