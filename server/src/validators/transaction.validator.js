import { z } from 'zod';
import {
  PAYMENT_METHODS,
  TRANSACTION_TYPES,
  isValidCategoryForType,
} from '../utils/constants.js';
import {
  MAX_SUPPORTED_YEAR,
  MIN_SUPPORTED_YEAR,
  isValidDateString,
} from '../utils/date.js';
import { parseRupeesToPaise } from '../utils/money.js';

const amountSchema = z
  .union([z.string(), z.number()], { required_error: 'Amount is required' })
  .transform((val, ctx) => {
    try {
      return parseRupeesToPaise(val);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err.message,
      });
      return z.NEVER;
    }
  });

export const createTransactionSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES, {
      errorMap: () => ({ message: 'Transaction type must be income or expense' }),
    }),
    amount: amountSchema,
    category: z.string({ required_error: 'Category is required' }).trim().min(1, 'Category is required'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(1, 'Description is required')
      .max(140, 'Description cannot exceed 140 characters'),
    date: z
      .string({ required_error: 'Date is required' })
      .trim()
      .refine(isValidDateString, 'Date must be a valid YYYY-MM-DD calendar date'),
    paymentMethod: z.enum(PAYMENT_METHODS, {
      errorMap: () => ({ message: 'Payment method must be UPI, Cash, Card, or Bank' }),
    }),
    notes: z
      .string()
      .trim()
      .max(500, 'Notes cannot exceed 500 characters')
      .optional()
      .default(''),
  })
  .superRefine((data, ctx) => {
    if (!isValidCategoryForType(data.type, data.category)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['category'],
        message: `Category "${data.category}" is not supported for ${data.type} transactions`,
      });
    }
  });

export const updateTransactionSchema = z
  .object({
    type: z
      .enum(TRANSACTION_TYPES, {
        errorMap: () => ({ message: 'Transaction type must be income or expense' }),
      })
      .optional(),
    amount: amountSchema.optional(),
    category: z.string().trim().min(1, 'Category cannot be empty').optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Description cannot be empty')
      .max(140, 'Description cannot exceed 140 characters')
      .optional(),
    date: z
      .string()
      .trim()
      .refine(isValidDateString, 'Date must be a valid YYYY-MM-DD calendar date')
      .optional(),
    paymentMethod: z
      .enum(PAYMENT_METHODS, {
        errorMap: () => ({ message: 'Payment method must be UPI, Cash, Card, or Bank' }),
      })
      .optional(),
    notes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const emptyToUndefined = (val) => (val === '' ? undefined : val);

export const listTransactionsQuerySchema = z
  .object({
    type: z.preprocess(emptyToUndefined, z.enum(TRANSACTION_TYPES).optional()),
    category: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    paymentMethod: z.preprocess(emptyToUndefined, z.enum(PAYMENT_METHODS).optional()),
    month: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(12).optional()
    ),
    year: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(MIN_SUPPORTED_YEAR).max(MAX_SUPPORTED_YEAR).optional()
    ),
    search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    sortBy: z.preprocess(
      emptyToUndefined,
      z.enum(['date', 'amountPaise', 'createdAt']).optional().default('date')
    ),
    sortOrder: z.preprocess(
      emptyToUndefined,
      z.enum(['asc', 'desc']).optional().default('desc')
    ),
    page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).optional().default(1)),
    limit: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(100).optional().default(10)
    ),
  })
  .refine(
    (q) => (q.month === undefined && q.year === undefined) || (q.month !== undefined && q.year !== undefined),
    {
      message: 'Both month and year must be provided together when filtering by month',
      path: ['month'],
    }
  );
