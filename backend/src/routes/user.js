const express = require('express');
const { z } = require('zod');
const User = require('../models/User');
const ScanHistory = require('../models/ScanHistory');
const QuizAttempt = require('../models/QuizAttempt');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { publicUser } = require('./auth');

function createUserRouter(env) {
  const router = express.Router();
  router.use(requireAuth(env));
  router.get('/profile', (req, res) => res.json({ user: publicUser(req.user) }));
  router.patch('/profile', validate(z.object({ name: z.string().trim().min(1).max(100) }).strict()), asyncHandler(async (req, res) => {
    req.user.name = req.body.name;
    await req.user.save();
    return res.json({ user: publicUser(req.user) });
  }));

  router.get('/scans', asyncHandler(async (req, res) => {
    const query = { user: req.user._id };
    if (['url', 'email', 'sms'].includes(req.query.type)) query.type = req.query.type;
    if (['safe', 'suspicious', 'phishing'].includes(req.query.category)) query.category = req.query.category;
    if (req.query.q && typeof req.query.q === 'string') query.$text = { $search: req.query.q.slice(0, 100) };
    const allowedSorts = { createdAt: 'createdAt', score: 'score' };
    const sortField = allowedSorts[req.query.sort] || 'createdAt';
    const direction = req.query.order === 'asc' ? 1 : -1;
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 20));
    const [items, total] = await Promise.all([
      ScanHistory.find(query).sort({ [sortField]: direction, _id: -1 }).skip((page - 1) * limit).limit(limit).select('+input').lean(),
      ScanHistory.countDocuments(query)
    ]);
    return res.json({ items: items.map((item) => ({ ...item, content: item.input.slice(0, 240), input: undefined, id: String(item._id), _id: undefined })), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  }));

  router.get('/scans/:id', asyncHandler(async (req, res) => {
    const item = await ScanHistory.findOne({ _id: req.params.id, user: req.user._id }).select('+input').lean();
    if (!item) return res.status(404).json({ error: 'Scan not found' });
    return res.json({ scan: { ...item, content: item.input, input: undefined, id: String(item._id), _id: undefined } });
  }));

  router.delete('/scans/:id', asyncHandler(async (req, res) => {
    const deleted = await ScanHistory.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) return res.status(404).json({ error: 'Scan not found' });
    return res.json({ message: 'Scan deleted' });
  }));
  router.delete('/scans', asyncHandler(async (req, res) => {
    const result = await ScanHistory.deleteMany({ user: req.user._id });
    return res.json({ message: 'Scan history cleared', deletedCount: result.deletedCount });
  }));

  router.get('/dashboard', asyncHandler(async (req, res) => {
    const [totalScans, byCategory, recentScans, quizStats, weeklyCounts] = await Promise.all([
      ScanHistory.countDocuments({ user: req.user._id }),
      ScanHistory.aggregate([{ $match: { user: req.user._id } }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
      ScanHistory.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5).select('+input').lean(),
      QuizAttempt.aggregate([{ $match: { user: req.user._id } }, { $group: { _id: null, attempts: { $sum: 1 }, averageScore: { $avg: '$score' } } }]),
      ScanHistory.aggregate([
        { $match: { user: req.user._id, createdAt: { $gte: new Date(Date.now() - 6 * 86400000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, scans: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ])
    ]);
    const countsByDay = new Map(weeklyCounts.map((entry) => [entry._id, entry.scans]));
    const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setUTCHours(0, 0, 0, 0);
      date.setUTCDate(date.getUTCDate() - (6 - index));
      const key = date.toISOString().slice(0, 10);
      return { day: date.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }), scans: countsByDay.get(key) || 0 };
    });
    return res.json({
      totalScans,
      scansByCategory: Object.fromEntries(byCategory.map(({ _id, count }) => [_id, count])),
      recentScans: recentScans.map((item) => ({ ...item, content: item.input.slice(0, 240), input: undefined, id: String(item._id), _id: undefined })),
      weeklyActivity,
      quizzes: quizStats[0] || { attempts: 0, averageScore: 0 }
    });
  }));
  return router;
}

module.exports = { createUserRouter };
