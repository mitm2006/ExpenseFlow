import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function csrfOrigin(req, _res, next) {
  if (!env.isProd || !STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  const host = req.get('host');

  if (!host) {
    return next();
  }

  const sourceUrl = originHeader || refererHeader;
  if (!sourceUrl) {
    return next();
  }

  try {
    const parsed = new URL(sourceUrl);
    if (parsed.host !== host) {
      return next(new AppError('Invalid request origin', 403, 'FORBIDDEN_ORIGIN'));
    }
  } catch {
    return next(new AppError('Invalid request origin', 403, 'FORBIDDEN_ORIGIN'));
  }

  next();
}
