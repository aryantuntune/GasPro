import prisma from '../config/prisma';
import { createError } from '../middleware/errorHandler';

/**
 * Company Service
 * Handles company-related business logic
 */
export class CompanyService {
  /**
   * Get all companies (for the current user)
   * In this system, users are tied to specific companies, but we'll return available companies
   */
  async getAllCompanies(userId?: string, companyCode?: number) {
    try {
      const companies = await prisma.account_MAST_Companies.findMany({
        where: {
          CompanyActiveFlag: 'Y',
          ...(companyCode ? { CompanyCode: companyCode } : {})
        },
        orderBy: {
          CompanyName: 'asc'
        }
      });

      return companies.map(company => ({
        id: company.CompanyCode,
        companyCode: company.CompanyCode,
        companyName: company.CompanyName,
        shortName: company.CompanyShortName,
        address1: company.CompanyAddress1,
        address2: company.CompanyAddress2,
        city: company.CompanyTal,
        district: company.CompanyDist,
        state: company.CompanyState,
        country: company.CompanyCountry,
        pinCode: company.CompanyPinCode,
        phone: company.CompanyPhone,
        email: company.CompanyEmail,
        gstNo: company.CompanyGSTNo,
        panNo: company.CompanyPAN,
        isActive: company.CompanyActiveFlag === 'Y'
      }));
    } catch (error) {
      console.error('Failed to get companies:', error);
      throw createError('Failed to retrieve companies', 500);
    }
  }

  /**
   * Get company by ID
   */
  async getCompanyById(companyCode: number) {
    try {
      const company = await prisma.account_MAST_Companies.findUnique({
        where: {
          CompanyCode: companyCode
        }
      });

      if (!company) {
        throw createError('Company not found', 404);
      }

      return {
        id: company.CompanyCode,
        companyCode: company.CompanyCode,
        companyName: company.CompanyName,
        shortName: company.CompanyShortName,
        address1: company.CompanyAddress1,
        address2: company.CompanyAddress2,
        city: company.CompanyTal,
        district: company.CompanyDist,
        state: company.CompanyState,
        country: company.CompanyCountry,
        pinCode: company.CompanyPinCode,
        phone: company.CompanyPhone,
        email: company.CompanyEmail,
        gstNo: company.CompanyGSTNo,
        panNo: company.CompanyPAN,
        isActive: company.CompanyActiveFlag === 'Y'
      };
    } catch (error) {
      console.error('Failed to get company:', error);
      throw error;
    }
  }

  /**
   * Create new company
   */
  async createCompany(companyData: any, userId: string) {
    try {
      // Generate next company code
      const lastCompany = await prisma.account_MAST_Companies.findFirst({
        orderBy: { CompanyCode: 'desc' }
      });

      const nextCompanyCode = lastCompany ? lastCompany.CompanyCode + 1 : 1;

      // Create company
      const company = await prisma.account_MAST_Companies.create({
        data: {
          CompanyCode: nextCompanyCode,
          CompanyName: companyData.companyName,
          CompanyShortName: companyData.companyName.substring(0, 50), // Use first 50 chars
          CompanyAddress1: companyData.address || null,
          CompanyAddress2: companyData.address2 || null,
          CompanyState: companyData.state || null,
          CompanyCountry: companyData.country || 'India',
          CompanyGSTNo: companyData.gstin || null,
          CompanyPAN: companyData.panNo || null,
          CompanyPhone: companyData.phone || null,
          CompanyEmail: companyData.email || null,
          CompanyPinCode: companyData.pinCode || null,
          CompanyActiveFlag: 'Y',
          createdid: userId,
          createddate: new Date()
        }
      });

      return {
        id: company.CompanyCode,
        companyCode: company.CompanyCode,
        companyName: company.CompanyName,
        shortName: company.CompanyShortName,
        address1: company.CompanyAddress1,
        address2: company.CompanyAddress2,
        state: company.CompanyState,
        country: company.CompanyCountry,
        gstNo: company.CompanyGSTNo,
        panNo: company.CompanyPAN,
        phone: company.CompanyPhone,
        email: company.CompanyEmail,
        pinCode: company.CompanyPinCode,
        isActive: true
      };
    } catch (error) {
      console.error('Failed to create company:', error);
      throw createError('Failed to create company', 500);
    }
  }

  /**
   * Update company
   */
  async updateCompany(companyCode: number, updates: any, userId: string) {
    try {
      // Check if company exists
      const existing = await prisma.account_MAST_Companies.findUnique({
        where: { CompanyCode: companyCode }
      });

      if (!existing) {
        throw createError('Company not found', 404);
      }

      // Update company
      const company = await prisma.account_MAST_Companies.update({
        where: { CompanyCode: companyCode },
        data: {
          ...(updates.companyName && { CompanyName: updates.companyName }),
          ...(updates.address && { CompanyAddress1: updates.address }),
          ...(updates.address2 && { CompanyAddress2: updates.address2 }),
          ...(updates.state && { CompanyState: updates.state }),
          ...(updates.country && { CompanyCountry: updates.country }),
          ...(updates.gstin && { CompanyGSTNo: updates.gstin }),
          ...(updates.panNo && { CompanyPAN: updates.panNo }),
          ...(updates.phone && { CompanyPhone: updates.phone }),
          ...(updates.email && { CompanyEmail: updates.email }),
          ...(updates.pinCode && { CompanyPinCode: updates.pinCode }),
          updatedid: userId,
          updateddate: new Date()
        }
      });

      return {
        id: company.CompanyCode,
        companyCode: company.CompanyCode,
        companyName: company.CompanyName,
        shortName: company.CompanyShortName,
        address1: company.CompanyAddress1,
        address2: company.CompanyAddress2,
        state: company.CompanyState,
        country: company.CompanyCountry,
        gstNo: company.CompanyGSTNo,
        panNo: company.CompanyPAN,
        phone: company.CompanyPhone,
        email: company.CompanyEmail,
        pinCode: company.CompanyPinCode,
        isActive: company.CompanyActiveFlag === 'Y'
      };
    } catch (error) {
      console.error('Failed to update company:', error);
      throw error;
    }
  }

  /**
   * Get dashboard statistics for a company
   */
  async getDashboardStats(companyCode: number, branchCode?: number) {
    try {
      // Get total vouchers
      const totalVouchers = await prisma.account_TRANS_Vouchers.count({
        where: {
          CompanyCode: companyCode,
          ...(branchCode ? { BranchCode: branchCode } : {})
        }
      });

      // Get total ledgers
      const totalLedgers = await prisma.account_MAST_Ledgers.count({
        where: {
          CompanyCode: companyCode,
          ...(branchCode ? { BranchCode: branchCode } : {}),
          ActiveFlag: 'Y'
        }
      });

      // Get total transactions/voucher items
      const totalTransactions = await prisma.account_TRANS_VoucherItems.count({
        where: {
          CompanyCode: companyCode,
          ...(branchCode ? { BranchCode: branchCode } : {})
        }
      });

      // Calculate monthly income and expense
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      // Get vouchers for current month
      const monthlyVouchers = await prisma.account_TRANS_Vouchers.findMany({
        where: {
          CompanyCode: companyCode,
          ...(branchCode ? { BranchCode: branchCode } : {}),
          VoucherDate: {
            gte: startOfMonth
          }
        },
        include: {
          Account_TRANS_VoucherItems: true
        }
      });

      let monthlyIncome = 0;
      let monthlyExpense = 0;

      // Calculate income and expense from voucher items
      for (const voucher of monthlyVouchers) {
        for (const item of voucher.Account_TRANS_VoucherItems) {
          if (item.Amount > 0) {
            // Credit entries are typically income (for sales, receipts)
            if (voucher.VoucherType === 'Sales' || voucher.VoucherType === 'Receipt') {
              monthlyIncome += Number(item.Amount);
            } else if (voucher.VoucherType === 'Purchase' || voucher.VoucherType === 'Payment') {
              monthlyExpense += Number(item.Amount);
            }
          }
        }
      }

      const netProfit = monthlyIncome - monthlyExpense;

      return {
        totalVouchers,
        totalLedgers,
        totalTransactions,
        monthlyIncome: Math.round(monthlyIncome * 100) / 100,
        monthlyExpense: Math.round(monthlyExpense * 100) / 100,
        netProfit: Math.round(netProfit * 100) / 100,
        currentMonth: startOfMonth.toISOString()
      };
    } catch (error) {
      console.error('Failed to get dashboard stats:', error);
      throw createError('Failed to retrieve dashboard statistics', 500);
    }
  }
}