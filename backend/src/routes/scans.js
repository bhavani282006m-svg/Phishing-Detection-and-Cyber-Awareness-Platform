const express = require('express');
const { z } = require('zod');
const ScanHistory = require('../models/ScanHistory');
const { scanUrl, scanEmail, scanSms } = require('../services/scanners');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const audit = require('../utils/audit');

const scanSchema = z.object({ input: z.string().trim().min(1).max(10000) }).strict();
const types = { url: scanUrl, email: scanEmail, sms: scanSms };

function createScanRouter(env) {
  const router = express.Router();
  router.use(requireAuth(env));
  router.post('/:type', (req, res, next) => {
    if (!types[req.params.type]) return res.status(404).json({ error: 'Unknown scan type' });
    return validate(scanSchema)(req, res, next);
  }, asyncHandler(async (req, res) => {
    const result = types[req.params.type](req.body.input);
    const record = await ScanHistory.create({
      user: req.user._id, type: req.params.type, input: req.body.input,
      score: result.score, category: result.category,
      reasons: result.reasons, recommendations: result.recommendations, indicators: result.indicators
    });
    await audit(req, `scan.${req.params.type}`, 'ScanHistory', record._id);
    return res.status(201).json({
      type: result.type, score: result.score, category: result.category,
      reasons: result.reasons, recommendations: result.recommendations,
      indicators: result.indicators, createdAt: record.createdAt, id: String(record._id)
    });
  }));
  return router;
}

module.exports = { createScanRouter };
