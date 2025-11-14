import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'
import { Voucher, VoucherEntry, VoucherTypeEnum } from '../types'

/**
 * Voucher Prisma Service
 * Handles all voucher operations with Prisma and PostgreSQL
 * This is the heart of the accounting system
 */
export class VoucherPrismaService {
  private audit = new AuditPrismaService()

  private normalizeToDate(input: any): Date {
    if (!input) return new Date()
    if (input instanceof Date) return input
    if (typeof input.toDate === 'function') return input.toDate()
    if (typeof input === 'string') {
      const d = new Date(input)
      if (!isNaN(d.getTime())) return d
    }
    if (typeof input === 'number') return new Date(input)
    if (typeof input === 'object' && input.seconds !== undefined) return new Date(input.seconds * 1000)
    const d = new Date(input)
    return isNaN(d.getTime()) ? new Date() : d
  }

  /**
   * Create a new voucher with double-entry posting
   * This is the most critical function in the system
   */
  async createVoucher(
    companyId: string,
    userId: string,
    voucherData: {
      voucherType: VoucherTypeEnum;
      date: Date;
      narration?: string;
      entries: VoucherEntry[];
      inventoryItems?: any[];
      partyLedgerId?: string;
      billAllocations?: Array<{ type: 'NewRef' | 'AgstRef'; refName?: string; billId?: string; amount: number }>;
    }
  ): Promise<number> {
    try {
      return await prisma.$transaction(async (tx) => {
        // Validate voucher entries
        this.validateVoucherEntries(voucherData.entries);

        // Generate voucher number (simplified for now)
        const voucherNumber = await this.generateNextVoucherNumber(
          tx,
          companyId,
          voucherData.voucherType,
          voucherData.date
        );

        // Calculate total amount
        const totalAmount = voucherData.entries.reduce((sum, entry) => sum + entry.amount, 0);

        // Create voucher
        const voucher = await tx.app_TRANS_Vouchers.create({
          data: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            VoucherNumber: voucherNumber,
            VoucherType: voucherData.voucherType,
            VoucherDate: voucherData.date,
            Narration: voucherData.narration || '',
            TotalAmount: totalAmount,
            PartyLedgerId: voucherData.partyLedgerId ? parseInt(voucherData.partyLedgerId) : null,
            IsPosted: false,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          }
        });

        // Create voucher entries
        for (let i = 0; i < voucherData.entries.length; i++) {
          const entry = voucherData.entries[i];
          await tx.app_TRANS_VoucherEntries.create({
            data: {
              CompanyCode: parseInt(companyId),
              BranchCode: 1,
              VoucherId: voucher.VoucherID,
              EntryNumber: i + 1,
              LedgerId: parseInt(entry.ledgerId),
              DebitAmount: entry.type === 'debit' ? entry.amount : 0,
              CreditAmount: entry.type === 'credit' ? entry.amount : 0,
              Narration: entry.narration || '',
              createdid: userId,
              createddate: new Date()
            }
          });
        }

        // Create inventory items if provided
        if (voucherData.inventoryItems && voucherData.inventoryItems.length > 0) {
          for (let i = 0; i < voucherData.inventoryItems.length; i++) {
            const item = voucherData.inventoryItems[i];
            await tx.app_TRANS_VoucherInventoryItems.create({
              data: {
                CompanyCode: parseInt(companyId),
                BranchCode: 1,
                VoucherId: voucher.VoucherID,
                ItemNumber: i + 1,
                ProductId: parseInt(item.productId),
                Quantity: item.quantity,
                Rate: item.rate,
                Amount: item.amount,
                createdid: userId,
                createddate: new Date()
              }
            });
          }
        }

        // Create bill allocations if provided
        if (voucherData.billAllocations && voucherData.billAllocations.length > 0) {
          for (let i = 0; i < voucherData.billAllocations.length; i++) {
            const allocation = voucherData.billAllocations[i];
            await tx.app_TRANS_VoucherBillAllocations.create({
              data: {
                CompanyCode: parseInt(companyId),
                BranchCode: 1,
                VoucherId: voucher.VoucherID,
                AllocationNumber: i + 1,
                Type: allocation.type,
                RefName: allocation.refName,
                BillId: allocation.billId ? parseInt(allocation.billId) : null,
                Amount: allocation.amount,
                createdid: userId,
                createddate: new Date()
              }
            });
          }
        }

        // Log audit
        await this.audit.logCreatePrisma(tx, companyId, userId, 'vouchers', voucher.VoucherID.toString(), voucher);

        return voucher.VoucherID;
      });
    } catch (error) {
      console.error('Voucher creation failed:', error);
      throw createError('Failed to create voucher', 500);
    }
  }

  /**
   * Post a voucher (mark as posted and update ledger balances)
   */
  async postVoucher(companyId: string, userId: string, voucherId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const voucher = await tx.app_TRANS_Vouchers.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          VoucherID: parseInt(voucherId)
        }
      });

      if (!voucher) {
        throw createError('Voucher not found', 404);
      }

      if (voucher.IsPosted) {
        throw createError('Voucher already posted', 400);
      }

      // Get voucher entries
      const entries = await tx.app_TRANS_VoucherEntries.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          VoucherID: parseInt(voucherId)
        }
      });

      // Update ledger balances
      for (const entry of entries) {
        await tx.Account_MAST_Accounts.updateMany({
          where: {
            CompanyCode: parseInt(companyId),
            AccCode: entry.LedgerId
          },
          data: {
            ClosingBal: {
              increment: entry.DebitAmount - entry.CreditAmount
            }
          }
        });
      }

      // Mark voucher as posted
      await tx.app_TRANS_Vouchers.update({
        where: {
          CompanyCode_VoucherID: {
            CompanyCode: parseInt(companyId),
            VoucherID: parseInt(voucherId)
          }
        },
        data: {
          IsPosted: true,
          PostedDate: new Date(),
          PostedBy: userId,
          updatedid: userId,
          updateddate: new Date()
        }
      });

      // Log audit
      await this.audit.logUpdatePrisma(tx, companyId, userId, 'vouchers', voucherId, voucher, {
        ...voucher,
        IsPosted: true,
        PostedDate: new Date(),
        PostedBy: userId
      });
    });
  }

  /**
   * Get vouchers with filtering
   */
  async getVouchers(
    companyId: string,
    filters: {
      voucherType?: VoucherTypeEnum;
      fromDate?: Date;
      toDate?: Date;
      isPosted?: boolean;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<any[]> {
    const where: any = {
      CompanyCode: parseInt(companyId)
    };

    if (filters.voucherType) {
      where.VoucherType = filters.voucherType;
    }

    if (filters.fromDate || filters.toDate) {
      where.VoucherDate = {};
      if (filters.fromDate) {
        where.VoucherDate.gte = filters.fromDate;
      }
      if (filters.toDate) {
        where.VoucherDate.lte = filters.toDate;
      }
    }

    if (filters.isPosted !== undefined) {
      where.IsPosted = filters.isPosted;
    }

    const vouchers = await prisma.aPP_TRANS_Vouchers.findMany({
      where,
      orderBy: {
        VoucherDate: 'desc'
      },
      take: filters.limit || 100,
      skip: filters.offset || 0
    });

    return vouchers.map(voucher => ({
      id: voucher.VoucherID,
      voucherNumber: voucher.VoucherNumber,
      voucherType: voucher.VoucherType,
      date: voucher.VoucherDate,
      narration: voucher.Narration,
      totalAmount: voucher.TotalAmount,
      isPosted: voucher.IsPosted,
      partyLedgerId: voucher.PartyLedgerId,
      createdAt: voucher.createddate,
      createdBy: voucher.createdid,
      lastModifiedAt: voucher.updateddate,
      lastModifiedBy: voucher.updatedid
    }));
  }

  /**
   * Get voucher by ID with entries
   */
  async getVoucherById(companyId: string, voucherId: string): Promise<any> {
    const voucher = await prisma.aPP_TRANS_Vouchers.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        VoucherID: parseInt(voucherId)
      }
    });

    if (!voucher) {
      throw createError('Voucher not found', 404);
    }

    const entries = await prisma.aPP_TRANS_VoucherEntries.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        VoucherID: parseInt(voucherId)
      },
      orderBy: {
        EntryNumber: 'asc'
      }
    });

    return {
      id: voucher.VoucherID,
      voucherNumber: voucher.VoucherNumber,
      voucherType: voucher.VoucherType,
      date: voucher.VoucherDate,
      narration: voucher.Narration,
      totalAmount: voucher.TotalAmount,
      isPosted: voucher.IsPosted,
      partyLedgerId: voucher.PartyLedgerId,
      entries: entries.map(entry => ({
        id: entry.EntryID,
        entryNumber: entry.EntryNumber,
        ledgerId: entry.LedgerId,
        debitAmount: entry.DebitAmount,
        creditAmount: entry.CreditAmount,
        narration: entry.Narration
      })),
      createdAt: voucher.createddate,
      createdBy: voucher.createdid,
      lastModifiedAt: voucher.updateddate,
      lastModifiedBy: voucher.updatedid
    };
  }

  /**
   * Delete voucher (only if not posted)
   */
  async deleteVoucher(companyId: string, userId: string, voucherId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const voucher = await tx.app_TRANS_Vouchers.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          VoucherID: parseInt(voucherId)
        }
      });

      if (!voucher) {
        throw createError('Voucher not found', 404);
      }

      if (voucher.IsPosted) {
        throw createError('Cannot delete posted voucher', 400);
      }

      // Delete related entries
      await tx.app_TRANS_VoucherEntries.deleteMany({
        where: {
          CompanyCode: parseInt(companyId),
          VoucherID: parseInt(voucherId)
        }
      });

      // Delete voucher
      await tx.app_TRANS_Vouchers.delete({
        where: {
          CompanyCode_VoucherID: {
            CompanyCode: parseInt(companyId),
            VoucherID: parseInt(voucherId)
          }
        }
      });

      // Log audit
      await this.audit.logDeletePrisma(tx, companyId, userId, 'vouchers', voucherId, voucher);
    });
  }

  /**
   * Validate voucher entries for double-entry compliance
   */
  private validateVoucherEntries(entries: VoucherEntry[]): void {
    if (!entries || entries.length === 0) {
      throw createError('Voucher must have at least one entry', 400);
    }

    const totalDebits = entries
      .filter(e => e.type === 'debit')
      .reduce((sum, e) => sum + e.amount, 0);

    const totalCredits = entries
      .filter(e => e.type === 'credit')
      .reduce((sum, e) => sum + e.amount, 0);

    if (Math.abs(totalDebits - totalCredits) > 0.01) {
      throw createError('Voucher entries must balance (total debits = total credits)', 400);
    }
  }

  /**
   * Generate next voucher number
   */
  private async generateNextVoucherNumber(
    tx: any,
    companyId: string,
    voucherType: VoucherTypeEnum,
    date: Date
  ): Promise<string> {
    // Simplified voucher numbering - in production, this would be more complex
    const year = date.getFullYear();
    const prefix = voucherType.toUpperCase().substring(0, 3);
    
    // Get the last voucher number for this type and year
    const lastVoucher = await tx.app_TRANS_Vouchers.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        VoucherType: voucherType,
        VoucherDate: {
          gte: new Date(year, 0, 1),
          lt: new Date(year + 1, 0, 1)
        }
      },
      orderBy: {
        VoucherNumber: 'desc'
      }
    });

    let nextNumber = 1;
    if (lastVoucher) {
      const lastNumber = parseInt(lastVoucher.VoucherNumber.split('/').pop() || '0');
      nextNumber = lastNumber + 1;
    }

    return `${prefix}/${year}/${nextNumber.toString().padStart(4, '0')}`;
  }
}



