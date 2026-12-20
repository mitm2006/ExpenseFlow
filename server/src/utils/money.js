import { AppError } from './AppError.js';

export const MAX_AMOUNT_PAISE = 99999999999; // ~100 crore INR

export function parseRupeesToPaise(input) {
  if (input === null || input === undefined) {
    throw new AppError('Amount is required', 400, 'VALIDATION_ERROR');
  }

  if (typeof input === 'number' && !Number.isFinite(input)) {
    throw new AppError('Amount must be a finite positive number', 400, 'VALIDATION_ERROR');
  }

  const raw = String(input).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new AppError(
      'Amount must be a positive number with at most two decimal places',
      400,
      'VALIDATION_ERROR'
    );
  }

  const [wholePart, fracPart = ''] = raw.split('.');
  const paise = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));

  if (!Number.isSafeInteger(paise) || paise <= 0 || paise > MAX_AMOUNT_PAISE) {
    throw new AppError(
      'Amount must be greater than zero and within supported limits',
      400,
      'VALIDATION_ERROR'
    );
  }

  return paise;
}
