const express = require('express');
const { z } = require('zod');
const AwarenessArticle = require('../models/AwarenessArticle');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const audit = require('../utils/audit');

const fullSubmissionSchema = z.object({ answers: z.array(z.object({ questionId: z.string().min(1), selectedOption: z.number().int().min(0) }).strict()) }).strict();
const singleSubmissionSchema = z.object({
  questionId: z.string().min(1),
  answer: z.number().int().min(0).nullable(),
  selectedAnswer: z.number().int().min(0).nullable().optional()
}).strict().refine((value) => value.selectedAnswer === undefined || value.selectedAnswer === value.answer, {
  message: 'Answer fields must match'
});
const submissionSchema = z.union([fullSubmissionSchema, singleSubmissionSchema]);

function createLearningRouter(env) {
  const router = express.Router();
  router.get('/articles', asyncHandler(async (req, res) => {
    const items = await AwarenessArticle.find({ published: true }).sort({ createdAt: -1 }).lean();
    return res.json({ items });
  }));
  router.get('/articles/:id', asyncHandler(async (req, res) => {
    const article = await AwarenessArticle.findOne({ _id: req.params.id, published: true }).lean();
    if (!article) return res.status(404).json({ error: 'Article not found' });
    return res.json({ article });
  }));
  router.get('/quizzes', asyncHandler(async (req, res) => {
    const quizzes = await Quiz.find({ published: true }).sort({ createdAt: -1 }).lean();
    return res.json({ items: quizzes.map((quiz) => ({
      id: String(quiz._id), title: quiz.title, description: quiz.description,
      questions: quiz.questions.map(({ _id, prompt, options }) => ({ id: String(_id), prompt, options }))
    })) });
  }));
  router.get('/quiz-progress', requireAuth(env), asyncHandler(async (req, res) => {
    const attempts = await QuizAttempt.find({ user: req.user._id }).populate('quiz', 'title').sort({ createdAt: -1 }).lean();
    return res.json({ items: attempts.map((attempt) => ({
      id: String(attempt._id), quizId: String(attempt.quiz?._id || attempt.quiz), quizTitle: attempt.quiz?.title || 'Deleted quiz',
      score: attempt.score, correctCount: attempt.correctCount, totalQuestions: attempt.totalQuestions, createdAt: attempt.createdAt
    })) });
  }));
  router.get('/quizzes/:id', asyncHandler(async (req, res) => {
    const quiz = await Quiz.findOne({ _id: req.params.id, published: true }).lean();
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    return res.json({ quiz: {
      id: String(quiz._id), title: quiz.title, description: quiz.description,
      questions: quiz.questions.map(({ _id, prompt, options }) => ({ id: String(_id), prompt, options }))
    } });
  }));

  router.post('/quizzes/:id/submit', requireAuth(env), validate(submissionSchema), asyncHandler(async (req, res) => {
    const quiz = await Quiz.findOne({ _id: req.params.id, published: true });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    if (req.body.questionId) {
      const question = quiz.questions.id(req.body.questionId);
      const selectedOption = req.body.answer;
      if (!question || (selectedOption !== null && selectedOption >= question.options.length)) {
        return res.status(400).json({ error: 'Answer must reference a valid question and option' });
      }
      const correct = selectedOption !== null && question.correctOption === selectedOption;
      const attempt = await QuizAttempt.create({
        user: req.user._id, quiz: quiz._id, score: correct ? 100 : 0,
        correctCount: correct ? 1 : 0, totalQuestions: 1,
        answers: [{ questionId: question._id, selectedOption, correct }]
      });
      await audit(req, 'quiz.submit', 'QuizAttempt', attempt._id, { quizId: String(quiz._id), score: attempt.score });
      return res.status(201).json({
        id: String(attempt._id), score: attempt.score, correctCount: attempt.correctCount,
        totalQuestions: 1, correct, correctOption: question.correctOption,
        explanation: question.explanation, createdAt: attempt.createdAt
      });
    }
    const answers = [];
    for (const submitted of req.body.answers) {
      const question = quiz.questions.id(submitted.questionId);
      if (!question || submitted.selectedOption >= question.options.length || answers.some((a) => String(a.questionId) === submitted.questionId)) {
        return res.status(400).json({ error: 'Answers must contain valid, unique questions and options' });
      }
      answers.push({ questionId: question._id, selectedOption: submitted.selectedOption, correct: question.correctOption === submitted.selectedOption });
    }
    if (answers.length !== quiz.questions.length) return res.status(400).json({ error: 'Answer every quiz question exactly once' });
    const correctCount = answers.filter((answer) => answer.correct).length;
    const score = Math.round((correctCount / quiz.questions.length) * 100);
    const attempt = await QuizAttempt.create({ user: req.user._id, quiz: quiz._id, score, correctCount, totalQuestions: quiz.questions.length, answers });
    await audit(req, 'quiz.submit', 'QuizAttempt', attempt._id, { quizId: String(quiz._id), score });
    const resultById = new Map(answers.map((answer) => [String(answer.questionId), answer]));
    return res.status(201).json({
      id: String(attempt._id), score, correctCount, totalQuestions: quiz.questions.length,
      results: quiz.questions.map((question) => ({
        questionId: String(question._id), correct: resultById.get(String(question._id)).correct,
        correctOption: question.correctOption, explanation: question.explanation
      })),
      createdAt: attempt.createdAt
    });
  }));
  return router;
}

module.exports = { createLearningRouter };
