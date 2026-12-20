import { z } from 'zod';
import {
  EXPENSE_CATEGORIES,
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

const emptyToUndefined = (val) => (val === '' ? undefined : val);

export const aiPeriodQuerySchema = z
  .object({
    month: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(12).optional()),
    year: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(MIN_SUPPORTED_YEAR).max(MAX_SUPPORTED_YEAR).optional()
    ),
  })
  .refine(
    (q) =>
      (q.month === undefined && q.year === undefined) ||
      (q.month !== undefined && q.year !== undefined),
    {
      message: 'Both month and year must be provided together',
      path: ['month'],
    }
  );

export const chatRequestSchema = z
  .object({
    question: z
      .string({ required_error: 'Question is required' })
      .trim()
      .min(2, 'Question must be at least 2 characters')
      .max(500, 'Question cannot exceed 500 characters'),
    month: z.coerce.number().int().min(1).max(12).optional(),
    year: z.coerce.number().int().min(MIN_SUPPORTED_YEAR).max(MAX_SUPPORTED_YEAR).optional(),
    history: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().trim().min(1).max(1000),
        })
      )
      .max(6)
      .optional()
      .default([]),
  })
  .refine(
    (body) =>
      (body.month === undefined && body.year === undefined) ||
      (body.month !== undefined && body.year !== undefined),
    {
      message: 'Both month and year must be provided together',
      path: ['month'],
    }
  );

export const parseTransactionRequestSchema = z.object({
  text: z
    .string({ required_error: 'Transaction description text is required' })
    .trim()
    .min(3, 'Please enter at least 3 characters describing the transaction')
    .max(400, 'Description text cannot exceed 400 characters'),
});

// Structured AI output validation schemas

export const monthlyReportResponseSchema = z.object({
  summary: z.string().trim().min(10).max(1200),
  positiveHabits: z.array(z.string().trim().min(3).max(300)).max(6),
  attentionAreas: z.array(z.string().trim().min(3).max(300)).max(6),
  recommendations: z.array(z.string().trim().min(3).max(300)).min(1).max(6),
});

export const budgetAdvisorResponseSchema = z.object({
  overallAdvice: z.string().trim().min(10).max(1000),
  recommendations: z
    .array(
      z.object({
        category: z.enum(EXPENSE_CATEGORIES),
        actionType: z.enum(['increase', 'decrease', 'keep', 'create']),
        currentBudgetRupees: z.number().finite().min(0),
        suggestedBudgetRupees: z.number().finite().positive(),
        potentialMonthlySavingsRupees: z.number().finite().min(0),
        reason: z.string().trim().min(5).max(350),
      })
    )
    .max(9),
});

export const parsedTransactionResponseSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES),
    amount: z.union([z.number(), z.string()]).transform((val, ctx) => {
      try {
        const paise = parseRupeesToPaise(val);
        return paise / 100;
      } catch (err) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: err.message });
        return z.NEVER;
      }
    }),
    category: z.string().trim().min(1),
    description: z.string().trim().min(1).max(140),
    paymentMethod: z.enum(PAYMENT_METHODS),
    date: z
      .string()
      .trim()
      .refine(isValidDateString, 'Parsed date must be a valid YYYY-MM-DD calendar date'),
    notes: z.string().trim().max(500).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (!isValidCategoryForType(data.type, data.category)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['category'],
        message: `Parsed category "${data.category}" is invalid for type "${data.type}"`,
      });
    }
  });

export const spendingInsightsResponseSchema = z.object({
  headline: z.string().trim().min(5).max(300),
  insights: z
    .array(
      z.object({
        title: z.string().trim().min(3).max(120),
        category: z.string().trim().min(1).max(60),
        severity: z.enum(['info', 'warning', 'critical']),
        explanation: z.string().trim().min(5).max(400),
        suggestedAction: z.string().trim().min(5).max(300),
      })
    )
    .max(8),
});
