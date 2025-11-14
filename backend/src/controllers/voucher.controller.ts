import { Request, Response, NextFunction } from 'express';
import { VoucherPrismaService } from '../services/voucher-prisma.service';
import { createVoucherSchema } from '../schemas/validation';
import { createError } from '../middleware/errorHandler';
import { VoucherEntry } from '../types';

/**
 * Voucher Controller
 * Handles voucher-related endpoints
 */
export class VoucherController {
  private voucherService = new VoucherPrismaService();

  /**
   * Create a new voucher
   * POST /api/v1/companies/:companyId/vouchers
   */
  async createVoucher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;
      const user = (req as any).user;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      // Validate request body
      const validatedData = createVoucherSchema.parse(req.body);

      // Convert date string to Date object
      const entries: VoucherEntry[] = validatedData.entries.map((entry) => ({
        ledgerId: String(entry.ledgerId),
        amount: Number(entry.amount),
        type: entry.type as 'Dr' | 'Cr',
        narration: entry.narration || undefined
      }));

      const voucherData: {
        voucherType: typeof validatedData.voucherType;
        date: Date;
        entries: VoucherEntry[];
        inventoryItems?: NonNullable<typeof validatedData.inventoryItems>;
        narration?: string;
        partyLedgerId?: string;
        billAllocations?: NonNullable<(typeof validatedData)['billAllocations']>;
      } = {
        voucherType: validatedData.voucherType,
        date: new Date(validatedData.date),
        entries
      };

      if (validatedData.inventoryItems) {
        voucherData.inventoryItems = validatedData.inventoryItems;
      }

      if (validatedData.narration) {
        voucherData.narration = validatedData.narration;
      }

      if (validatedData.partyLedgerId) {
        voucherData.partyLedgerId = validatedData.partyLedgerId;
      }

      if (validatedData.billAllocations) {
        voucherData.billAllocations = validatedData.billAllocations.map((a: any) => ({
          type: a.type as 'NewRef' | 'AgstRef',
          refName: a.refName || undefined,
          billId: a.billId || undefined,
          amount: Number(a.amount)
        }))
      }

      // Additional validation: Sales/Purchase must include inventory items
      if ((validatedData.voucherType === 'Sales' || validatedData.voucherType === 'Purchase') && (!validatedData.inventoryItems || validatedData.inventoryItems.length === 0)) {
        throw createError(`${validatedData.voucherType} voucher must include inventory items`, 400);
      }

      // Create voucher
      const voucherId = await this.voucherService.createVoucher(
        companyId,
        user.userId,
        voucherData as any
      );

      // Get created voucher
      const voucher = await this.voucherService.getVoucherById(companyId, voucherId);

      res.status(201).json({
        success: true,
        data: voucher
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get voucher by ID
   * GET /api/v1/companies/:companyId/vouchers/:voucherId
   */
  async getVoucherById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, voucherId } = req.params;

      if (!companyId || !voucherId) {
        throw createError('Company ID and Voucher ID are required', 400);
      }

      const voucher = await this.voucherService.getVoucherById(companyId, voucherId);

      if (!voucher) {
        throw createError('Voucher not found', 404);
      }

      res.status(200).json({
        success: true,
        data: voucher
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get vouchers with pagination and filtering
   * GET /api/v1/companies/:companyId/vouchers
   */
  async getVouchers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params;

      if (!companyId) {
        throw createError('Company ID is required', 400);
      }

      const {
        page = 1,
        limit = 10,
        voucherType,
        startDate,
        endDate,
        search
      } = req.query;

      const options: any = {
        page: parseInt(page as string),
        limit: parseInt(limit as string)
      };

      if (voucherType) {
        options.voucherType = voucherType as string;
      }

      if (startDate) {
        options.startDate = new Date(startDate as string);
      }

      if (endDate) {
        options.endDate = new Date(endDate as string);
      }

      if (search) {
        options.search = search as string;
      }

      const result = await this.voucherService.getVouchers(companyId, options);

      res.status(200).json({
        success: true,
        data: result.vouchers,
        pagination: {
          page: options.page,
          limit: options.limit,
          total: result.total,
          totalPages: Math.ceil(result.total / options.limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cancel a voucher
   * POST /api/v1/companies/:companyId/vouchers/:voucherId/cancel
   */
  async cancelVoucher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, voucherId } = req.params;
      const user = (req as any).user;

      if (!companyId || !voucherId) {
        throw createError('Company ID and Voucher ID are required', 400);
      }

      await this.voucherService.cancelVoucher(companyId, voucherId, user.userId);

      res.status(200).json({
        success: true,
        message: 'Voucher cancelled successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}
