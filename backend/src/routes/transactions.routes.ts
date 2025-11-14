import { Router } from 'express';
import { TransactionsController } from '../controllers/transactions.controller';
import { authenticateApiToken, requireCompanyAccess } from '../middleware/auth';
import { checkBodStatus } from '../middleware/checkBodStatus'

const router = Router();
const transactionsController = new TransactionsController();

// Transaction routes
router.post('/companies/:companyId/transactions', authenticateApiToken, requireCompanyAccess, checkBodStatus, transactionsController.createTransaction.bind(transactionsController));
router.get('/companies/:companyId/transactions', authenticateApiToken, requireCompanyAccess, transactionsController.getTransactions.bind(transactionsController));
router.get('/companies/:companyId/transactions/summary', authenticateApiToken, requireCompanyAccess, transactionsController.getTransactionSummary.bind(transactionsController));
router.get('/companies/:companyId/transactions/:transactionId', authenticateApiToken, requireCompanyAccess, transactionsController.getTransactionById.bind(transactionsController));
router.put('/companies/:companyId/transactions/:transactionId', authenticateApiToken, requireCompanyAccess, transactionsController.updateTransaction.bind(transactionsController));
router.delete('/companies/:companyId/transactions/:transactionId', authenticateApiToken, requireCompanyAccess, transactionsController.deleteTransaction.bind(transactionsController));

export default router;
