import { Router } from 'express';
import { ReportsController } from '../controllers/reports.controller';
import { authenticateApiToken, requireCompanyAccess } from '../middleware/auth';

const router = Router();
const reportsController = new ReportsController();

// Report routes
router.get('/companies/:companyId/reports/trial-balance', authenticateApiToken, requireCompanyAccess, reportsController.getTrialBalance.bind(reportsController));
router.get('/companies/:companyId/reports/balance-sheet', authenticateApiToken, requireCompanyAccess, reportsController.getBalanceSheet.bind(reportsController));
router.get('/companies/:companyId/reports/profit-loss', authenticateApiToken, requireCompanyAccess, reportsController.getProfitLoss.bind(reportsController));
router.get('/companies/:companyId/reports/day-book', authenticateApiToken, requireCompanyAccess, reportsController.getDayBook.bind(reportsController));
router.get('/companies/:companyId/reports/receivables-payables', authenticateApiToken, requireCompanyAccess, reportsController.getReceivablesPayables.bind(reportsController));

export default router;
