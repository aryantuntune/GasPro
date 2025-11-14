import { Request, Response, NextFunction } from 'express';
import { TransactionsPrismaService } from '../services/transactions-prisma.service';
import { createError } from '../middleware/errorHandler';

/**
 * Transactions Controller
 * Handles daily business transactions (unbalanced entries)
 */
export class TransactionsController {
  private transactionsService = new TransactionsPrismaService();

  async createTransaction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const user = (req as any).user;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      const transactionData = req.body;
      const transactionId = await this.transactionsService.createTransaction(companyId, user.userId, transactionData);

      res.status(201).json({
        success: true,
        data: { id: transactionId, ...transactionData }
      });
    } catch (error) {
      next(error);
    }
  }

  async getTransactions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const { 
        page = 1, 
        limit = 10, 
        search, 
        type, 
        startDate, 
        endDate 
      } = req.query;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      const result = await this.transactionsService.getTransactions(companyId, {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        search: search as string,
        type: type as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined
      });

      res.status(200).json({
        success: true,
        data: result.transactions,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total: result.total,
          totalPages: Math.ceil(result.total / parseInt(limit as string))
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async getTransactionById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, transactionId } = req.params;

      if (!companyId || !transactionId) {
        throw createError('Company ID and Transaction ID are required', 400);
      }

      const transaction = await this.transactionsService.getTransactionById(companyId, transactionId);

      if (!transaction) {
        throw createError('Transaction not found', 404);
      }

      res.status(200).json({
        success: true,
        data: transaction
      });
    } catch (error) {
      next(error);
    }
  }

  async updateTransaction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, transactionId } = req.params;
      const user = (req as any).user;

      if (!companyId || !transactionId) {
        throw createError('Company ID and Transaction ID are required', 400);
      }

      const updates = req.body;
      await this.transactionsService.updateTransaction(companyId, user.userId, transactionId, updates);

      res.status(200).json({
        success: true,
        message: 'Transaction updated successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteTransaction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, transactionId } = req.params;
      const user = (req as any).user;

      if (!companyId || !transactionId) {
        throw createError('Company ID and Transaction ID are required', 400);
      }

      await this.transactionsService.deleteTransaction(companyId, user.userId, transactionId);

      res.status(200).json({
        success: true,
        message: 'Transaction deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  async getTransactionSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const { startDate, endDate } = req.query;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      const summary = await this.transactionsService.getTransactionSummary(
        companyId,
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );

      res.status(200).json({
        success: true,
        data: summary
      });
    } catch (error) {
      next(error);
    }
  }
}
