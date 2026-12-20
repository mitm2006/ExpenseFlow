import { Router } from 'express';
import * as budgetController from '../controllers/budget.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createBudgetSchema,
  monthYearQuerySchema,
  updateBudgetSchema,
} from '../validators/budget.validator.js';

const router = Router();

router.use(authenticate);
router.get('/', validate(monthYearQuerySchema, 'query'), budgetController.list);
router.post('/', validate(createBudgetSchema), budgetController.create);
router.patch('/:id', validate(updateBudgetSchema), budgetController.update);
router.delete('/:id', budgetController.remove);

export default router;
