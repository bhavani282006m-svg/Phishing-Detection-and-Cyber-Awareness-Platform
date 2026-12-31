const mongoose = require('mongoose');

const quizAttemptSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
  score: { type: Number, required: true, min: 0, max: 100 },
  correctCount: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  answers: [{ questionId: mongoose.Schema.Types.ObjectId, selectedOption: Number, correct: Boolean }]
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
