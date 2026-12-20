import { Router } from 'express';
import * as aiController from '../controllers/ai.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { aiRateLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  aiPeriodQuerySchema,
  chatRequestSchema,
  parseTransactionRequestSchema,
} from '../validators/ai.validator.js';

const router = Router();

router.use(authenticate);
router.use(aiRateLimiter);

router.post('/chat', validate(chatRequestSchema), aiController.chatWithAI);
router.get(
  '/monthly-report',
  validate(aiPeriodQuerySchema, 'query'),
  aiController.generateMonthlyReportHandler
);
router.get(
  '/budget-suggestions',
  validate(aiPeriodQuerySchema, 'query'),
  aiController.getBudgetSuggestions
);
router.post(
  '/parse-transaction',
  validate(parseTransactionRequestSchema),
  aiController.parseTransaction
);
router.get(
  '/spending-insights',
  validate(aiPeriodQuerySchema, 'query'),
  aiController.getSpendingInsightsHandler
);

export default router;
