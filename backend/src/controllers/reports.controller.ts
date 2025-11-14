import { Request, Response, NextFunction } from 'express';
import { ReportsPrismaService } from '../services/reports-prisma.service';
import { createError } from '../middleware/errorHandler';

/**
 * Reports Controller
 * Handles financial report generation
 */
export class ReportsController {
  private reportsService = new ReportsPrismaService();

  async getTrialBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const { asOnDate } = req.query;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      const asOnDateObj = asOnDate ? new Date(asOnDate as string) : undefined;
      const trialBalance = await this.reportsService.getTrialBalance(companyId, asOnDateObj);

      res.status(200).json({
        success: true,
        data: trialBalance
      });
    } catch (error) {
      next(error);
    }
  }

  async getBalanceSheet(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const { asOnDate } = req.query;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      const asOnDateObj = asOnDate ? new Date(asOnDate as string) : undefined;
      const balanceSheet = await this.reportsService.getBalanceSheet(companyId, asOnDateObj);

      res.status(200).json({
        success: true,
        data: balanceSheet
      });
    } catch (error) {
      next(error);
    }
  }

  async getProfitLoss(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const { fromDate, toDate } = req.query;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      if (!fromDate || !toDate) {
        throw createError('From date and To date are required', 400);
      }

      const fromDateObj = new Date(fromDate as string);
      const toDateObj = new Date(toDate as string);
      
      const profitLoss = await this.reportsService.getProfitLoss(companyId, fromDateObj, toDateObj);

      res.status(200).json({
        success: true,
        data: profitLoss
      });
    } catch (error) {
      next(error);
    }
  }

  async getDayBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const { fromDate, toDate } = req.query;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      if (!fromDate || !toDate) {
        throw createError('From date and To date are required', 400);
      }

      const fromDateObj = new Date(fromDate as string);
      const toDateObj = new Date(toDate as string);
      
      const dayBook = await this.reportsService.getDayBook(companyId, fromDateObj, toDateObj);

      res.status(200).json({
        success: true,
        data: dayBook
      });
    } catch (error) {
      next(error);
    }
  }

  async getReceivablesPayables(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      const receivablesPayables = await this.reportsService.getReceivablesPayables(companyId);

      res.status(200).json({
        success: true,
        data: receivablesPayables
      });
    } catch (error) {
      next(error);
    }
  }
}
