export function errorHandler(err, req, res, next) {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  const isMongooseValidation = err?.name === 'ValidationError';
  const isMongooseCast = err?.name === 'CastError';

  if (isMongooseValidation) {
    return res.status(400).json({
      message: 'Validation error',
      details: Object.values(err.errors || {}).map((e) => e.message),
    });
  }

  if (isMongooseCast) {
    return res.status(400).json({ message: 'Invalid ID format' });
  }

  return res.status(statusCode).json({
    message: err.message || 'Server error',
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
}
