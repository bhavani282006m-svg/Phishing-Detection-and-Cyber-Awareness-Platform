const mongoose = require('mongoose');

const awarenessArticleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  summary: { type: String, required: true, maxlength: 500 },
  content: { type: String, required: true, maxlength: 30000 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  published: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('AwarenessArticle', awarenessArticleSchema);
