import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '../utils/constants.js';
import { MAX_SUPPORTED_YEAR, MIN_SUPPORTED_YEAR } from '../utils/date.js';
import { parseRupeesToPaise } from '../utils/money.js';

const amountSchema = z
  .union([z.string(), z.number()], { required_error: 'Budget amount is required' })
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

export const createBudgetSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES, {
    errorMap: () => ({ message: 'Budgets are only supported for valid expense categories' }),
  }),
  amount: amountSchema,
  month: z.coerce
    .number({ invalid_type_error: 'Month must be a number' })
    .int('Month must be an integer')
    .min(1, 'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12'),
  year: z.coerce
    .number({ invalid_type_error: 'Year must be a number' })
    .int('Year must be an integer')
    .min(MIN_SUPPORTED_YEAR, `Year must be between ${MIN_SUPPORTED_YEAR} and ${MAX_SUPPORTED_YEAR}`)
    .max(MAX_SUPPORTED_YEAR, `Year must be between ${MIN_SUPPORTED_YEAR} and ${MAX_SUPPORTED_YEAR}`),
});

export const updateBudgetSchema = z
  .object({
    category: z
      .enum(EXPENSE_CATEGORIES, {
        errorMap: () => ({ message: 'Budgets are only supported for valid expense categories' }),
      })
      .optional(),
    amount: amountSchema.optional(),
    month: z.coerce.number().int().min(1).max(12).optional(),
    year: z.coerce.number().int().min(MIN_SUPPORTED_YEAR).max(MAX_SUPPORTED_YEAR).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const emptyToUndefined = (val) => (val === '' ? undefined : val);

export const monthYearQuerySchema = z
  .object({
    month: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(12).optional()
    ),
    year: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(MIN_SUPPORTED_YEAR).max(MAX_SUPPORTED_YEAR).optional()
    ),
  })
  .refine(
    (q) => (q.month === undefined && q.year === undefined) || (q.month !== undefined && q.year !== undefined),
    {
      message: 'Both month and year must be provided together',
      path: ['month'],
    }
  );
