function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err && err.code === 11000) return res.status(409).json({ error: 'A record with that value already exists' });
  if (err && err.name === 'ValidationError') {
    return res.status(400).json({ error: 'Invalid data', details: Object.values(err.errors).map((e) => e.message) });
  }
  if (err && err.name === 'CastError') return res.status(400).json({ error: 'Invalid identifier' });
  if (process.env.NODE_ENV !== 'production') console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;
