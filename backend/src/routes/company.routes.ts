import { Router } from 'express';
import { CompanyController } from '../controllers/company.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const companyController = new CompanyController();

/**
 * Company Routes
 * Base path: /api/v1/companies
 */

// Get all companies
router.get('/', authenticateToken, (req, res, next) => {
  companyController.getAllCompanies(req, res, next);
});

// Create new company (admin only)
router.post('/', authenticateToken, (req, res, next) => {
  companyController.createCompany(req, res, next);
});

// Get dashboard stats for a company
router.get('/:companyId/dashboard', authenticateToken, (req, res, next) => {
  companyController.getDashboardStats(req, res, next);
});

// Update company (admin only)
router.put('/:companyId', authenticateToken, (req, res, next) => {
  companyController.updateCompany(req, res, next);
});

// Get company by ID (must be last to avoid route conflicts)
router.get('/:companyId', authenticateToken, (req, res, next) => {
  companyController.getCompanyById(req, res, next);
});

export default router;