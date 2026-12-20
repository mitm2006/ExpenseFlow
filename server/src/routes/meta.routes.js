import { Router } from 'express';
import {
  DEFAULT_CURRENCY,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  REPORTING_TIMEZONE,
  TRANSACTION_TYPES,
} from '../utils/constants.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      expenseCategories: EXPENSE_CATEGORIES,
      incomeCategories: INCOME_CATEGORIES,
      paymentMethods: PAYMENT_METHODS,
      transactionTypes: TRANSACTION_TYPES,
      currency: DEFAULT_CURRENCY,
      timezone: REPORTING_TIMEZONE,
    },
  });
});

export default router;
