const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, maxlength: 1000 },
  options: [{ type: String, required: true, maxlength: 500 }],
  correctOption: { type: Number, required: true, min: 0 },
  explanation: { type: String, required: true, maxlength: 2000 }
}, { _id: true });

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, required: true, maxlength: 1000 },
  questions: { type: [quizQuestionSchema], required: true, validate: (v) => v.length > 0 },
  published: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('Quiz', quizSchema);
