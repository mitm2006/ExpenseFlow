import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request payload exceeds maximum allowed size';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'Invalid identifier format';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const firstErr = Object.values(err.errors || {})[0];
    message = firstErr?.message || 'Validation failed';
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const duplicateKey = Object.keys(err.keyPattern || {})[0];
    message =
      duplicateKey === 'email'
        ? 'An account with this email already exists'
        : 'A duplicate record already exists';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = 'Invalid or expired authentication token';
  }

  if (statusCode >= 500 && env.isProd) {
    message = 'An unexpected error occurred';
    details = undefined;
  }

  const errorPayload = {
    code,
    message,
  };

  if (!env.isProd && details) {
    errorPayload.details = details;
  }

  if (!env.isProd && statusCode >= 500) {
    // Log server errors in development/test only when unexpected
    if (!env.isTest) {
      console.error(err);
    }
  }

  res.status(statusCode).json({
    success: false,
    error: errorPayload,
  });
}
