import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { monthYearQuerySchema } from '../validators/budget.validator.js';

const router = Router();

router.use(authenticate);
router.get('/summary', validate(monthYearQuerySchema, 'query'), dashboardController.summary);

export default router;
