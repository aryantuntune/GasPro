import { Request, Response, NextFunction } from 'express';
import { CompanyService } from '../services/company.service';
import { createError } from '../middleware/errorHandler';

/**
 * Company Controller
 * Handles company-related endpoints
 */
export class CompanyController {
  private companyService = new CompanyService();

  /**
   * Get all companies
   * GET /api/v1/companies
   */
  async getAllCompanies(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;

      // Get companies (filter by user's company if available)
      const companies = await this.companyService.getAllCompanies(
        user?.userId,
        user?.companyCode
      );

      res.status(200).json({
        success: true,
        data: companies
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get company by ID
   * GET /api/v1/companies/:companyId
   */
  async getCompanyById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companyId = parseInt(req.params['companyId']);

      if (isNaN(companyId)) {
        throw createError('Invalid company ID', 400);
      }

      const company = await this.companyService.getCompanyById(companyId);

      res.status(200).json({
        success: true,
        data: company
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create new company
   * POST /api/v1/companies
   */
  async createCompany(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;

      // Check if user is admin or superadmin
      const userRole = user?.userRole || user?.role;
      if (userRole !== 'ADMIN' && userRole !== 'SUPERADMIN') {
        throw createError('Only admin or superadmin can create companies', 403);
      }

      const companyData = req.body;

      // Create company
      const company = await this.companyService.createCompany(
        companyData,
        user?.userId || 'system'
      );

      res.status(201).json({
        success: true,
        data: company
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update company
   * PUT /api/v1/companies/:companyId
   */
  async updateCompany(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const companyId = parseInt(req.params['companyId']);

      // Check if user is admin or superadmin
      const userRole = user?.userRole || user?.role;
      if (userRole !== 'ADMIN' && userRole !== 'SUPERADMIN') {
        throw createError('Only admin or superadmin can update companies', 403);
      }

      if (isNaN(companyId)) {
        throw createError('Invalid company ID', 400);
      }

      const updates = req.body;

      // Update company
      const company = await this.companyService.updateCompany(
        companyId,
        updates,
        user?.userId || 'system'
      );

      res.status(200).json({
        success: true,
        data: company
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get dashboard statistics for a company
   * GET /api/v1/companies/:companyId/dashboard
   */
  async getDashboardStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companyId = parseInt(req.params['companyId']);
      const user = (req as any).user;

      if (isNaN(companyId)) {
        throw createError('Invalid company ID', 400);
      }

      // Get dashboard stats
      const stats = await this.companyService.getDashboardStats(
        companyId,
        user?.branchCode
      );

      res.status(200).json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }
}