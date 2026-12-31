const express = require('express');
const { z } = require('zod');
const User = require('../models/User');
const ScanHistory = require('../models/ScanHistory');
const AwarenessArticle = require('../models/AwarenessArticle');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const audit = require('../utils/audit');
const { publicUser } = require('./auth');

const articleSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(200),
  summary: z.string().trim().min(1).max(500),
  content: z.string().trim().min(1).max(30000),
  category: z.string().trim().min(1).max(80),
  published: z.boolean().optional()
}).strict();
const questionSchema = z.object({
  prompt: z.string().trim().min(1).max(1000),
  options: z.array(z.string().trim().min(1).max(500)).min(2).max(10),
  correctOption: z.number().int().min(0),
  explanation: z.string().trim().min(1).max(2000)
}).strict().refine((value) => value.correctOption < value.options.length, { message: 'correctOption must refer to an option' });
const quizSchema = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(1000),
  questions: z.array(questionSchema).min(1).max(100),
  published: z.boolean().optional()
}).strict();

function createAdminRouter(env) {
  const router = express.Router();
  router.use(requireAuth(env), requireRole('admin'));

  router.get('/overview', asyncHandler(async (req, res) => {
    const [users, activeUsers, scans, categoryCounts, attempts, articles, quizzes] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ active: true }),
      ScanHistory.countDocuments(),
      ScanHistory.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      QuizAttempt.aggregate([{ $group: { _id: null, count: { $sum: 1 }, averageScore: { $avg: '$score' } } }]),
      AwarenessArticle.countDocuments(),
      Quiz.countDocuments()
    ]);
    return res.json({
      users, activeUsers, scans, scansByCategory: Object.fromEntries(categoryCounts.map(({ _id, count }) => [_id, count])),
      quizAttempts: attempts[0] || { count: 0, averageScore: 0 }, articles, quizzes
    });
  }));
  router.get('/users', asyncHandler(async (req, res) => {
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const query = {};
    if (['true', 'false'].includes(req.query.active)) query.active = req.query.active === 'true';
    const [items, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(query)
    ]);
    return res.json({ items: items.map(publicUser), pagination: { page, limit, total } });
  }));
  router.get('/articles', asyncHandler(async (req, res) => {
    const items = await AwarenessArticle.find().sort({ updatedAt: -1 }).lean();
    return res.json({ items });
  }));
  router.get('/quizzes', asyncHandler(async (req, res) => {
    const items = await Quiz.find().sort({ updatedAt: -1 }).lean();
    return res.json({ items });
  }));
  router.patch('/users/:id/status', validate(z.object({ active: z.boolean() }).strict()), asyncHandler(async (req, res) => {
    if (String(req.user._id) === req.params.id && req.body.active === false) return res.status(400).json({ error: 'You cannot deactivate your own account' });
    const user = await User.findByIdAndUpdate(req.params.id, { active: req.body.active }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    await audit(req, req.body.active ? 'admin.user_activated' : 'admin.user_deactivated', 'User', user._id);
    return res.json({ user: publicUser(user) });
  }));
  router.get('/scans', asyncHandler(async (req, res) => {
    const query = {};
    if (['url', 'email', 'sms'].includes(req.query.type)) query.type = req.query.type;
    if (['safe', 'suspicious', 'phishing'].includes(req.query.category)) query.category = req.query.category;
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const [items, total] = await Promise.all([
      ScanHistory.find(query).populate('user', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-input').lean(),
      ScanHistory.countDocuments(query)
    ]);
    return res.json({ items, pagination: { page, limit, total } });
  }));
  router.get('/reports', asyncHandler(async (req, res) => {
    const now = Date.now();
    const [daily, weekly, monthly, registrations, types, categories, indicators] = await Promise.all([
      ScanHistory.aggregate([
        { $match: { createdAt: { $gte: new Date(now - 30 * 86400000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      ScanHistory.aggregate([
        { $match: { createdAt: { $gte: new Date(now - 84 * 86400000) } } },
        { $group: { _id: { $dateToString: { format: '%G-W%V', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      ScanHistory.aggregate([
        { $match: { createdAt: { $gte: new Date(now - 365 * 86400000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: new Date(now - 30 * 86400000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      ScanHistory.aggregate([{ $group: { _id: '$type', count: { $sum: 1 }, averageScore: { $avg: '$score' } } }]),
      ScanHistory.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      ScanHistory.aggregate([
        { $match: { createdAt: { $gte: new Date(now - 30 * 86400000) } } },
        { $unwind: '$indicators' },
        { $group: { _id: '$indicators', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 10 }
      ])
    ]);
    return res.json({
      periodDays: 30, dailyScans: daily, weeklyScans: weekly, monthlyScans: monthly,
      registrations, byType: types, byCategory: categories, commonIndicators: indicators
    });
  }));
  router.get('/audit-logs', asyncHandler(async (req, res) => {
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 50));
    const [items, total] = await Promise.all([
      AuditLog.find().populate('actor', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AuditLog.countDocuments()
    ]);
    return res.json({ items, pagination: { page, limit, total } });
  }));

  router.post('/articles', validate(articleSchema), asyncHandler(async (req, res) => {
    const article = await AwarenessArticle.create({ ...req.body, createdBy: req.user._id });
    await audit(req, 'admin.article_created', 'AwarenessArticle', article._id);
    return res.status(201).json({ article });
  }));
  router.patch('/articles/:id', validate(articleSchema.partial()), asyncHandler(async (req, res) => {
    const article = await AwarenessArticle.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!article) return res.status(404).json({ error: 'Article not found' });
    await audit(req, 'admin.article_updated', 'AwarenessArticle', article._id);
    return res.json({ article });
  }));
  router.delete('/articles/:id', asyncHandler(async (req, res) => {
    const article = await AwarenessArticle.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ error: 'Article not found' });
    await audit(req, 'admin.article_deleted', 'AwarenessArticle', article._id);
    return res.json({ message: 'Article deleted' });
  }));
  router.post('/quizzes', validate(quizSchema), asyncHandler(async (req, res) => {
    const quiz = await Quiz.create({ ...req.body, createdBy: req.user._id });
    await audit(req, 'admin.quiz_created', 'Quiz', quiz._id);
    return res.status(201).json({ quiz });
  }));
  router.patch('/quizzes/:id', validate(quizSchema.partial()), asyncHandler(async (req, res) => {
    const quiz = await Quiz.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    await audit(req, 'admin.quiz_updated', 'Quiz', quiz._id);
    return res.json({ quiz });
  }));
  router.delete('/quizzes/:id', asyncHandler(async (req, res) => {
    const quiz = await Quiz.findByIdAndDelete(req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    await audit(req, 'admin.quiz_deleted', 'Quiz', quiz._id);
    return res.json({ message: 'Quiz deleted' });
  }));
  return router;
}

module.exports = { createAdminRouter };
