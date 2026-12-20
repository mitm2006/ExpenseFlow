import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  createTransactionSchema,
  listTransactionsQuerySchema,
  updateTransactionSchema,
} from '../validators/transaction.validator.js';

const router = Router();

router.use(authenticate);
router.get('/', validate(listTransactionsQuerySchema, 'query'), transactionController.list);
router.post('/', validate(createTransactionSchema), transactionController.create);
router.get('/:id', transactionController.getById);
router.patch('/:id', validate(updateTransactionSchema), transactionController.update);
router.delete('/:id', transactionController.remove);

export default router;
