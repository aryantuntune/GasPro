import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class LedgersPrismaService {
  private audit = new AuditPrismaService()

  // Default ledger accounts that the legacy database expects (hardcoded AccCodes)
  private readonly DEFAULT_LEDGERS = [
    { code: 4, name: 'Cash In Hand', groupCode: 107 },
    { code: 9, name: 'Opening Stock', groupCode: 110 },
    { code: 10, name: 'Closing Stock', groupCode: 111 },
    { code: 21, name: 'Cash Sale', groupCode: 301 },
    { code: 22, name: 'Credit Sale', groupCode: 301 },
    { code: 23, name: 'Sales Return', groupCode: 301 },
    { code: 26, name: 'Discount Received', groupCode: 303 },
    { code: 29, name: 'Cash Purchase', groupCode: 401 },
    { code: 30, name: 'Credit Purchase', groupCode: 401 },
    { code: 31, name: 'Purchase Return', groupCode: 401 },
    { code: 38, name: 'Wages', groupCode: 402 },
    { code: 47, name: 'Discount Allowed', groupCode: 403 }
  ]

  /**
   * Ensures default ledgers exist for a company/branch
   * These are hardcoded accounts that legacy stored procedures expect
   */
  async ensureDefaultLedgers(companyCode: number, branchCode: number = 1): Promise<void> {
    for (const ledger of this.DEFAULT_LEDGERS) {
      try {
        // Check if ledger already exists with this AccCode
        const existing = await prisma.account_MAST_Accounts.findFirst({
          where: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            AccCode: BigInt(ledger.code)
          }
        })

        if (!existing) {
          // Create the default ledger with specific AccCode
          await prisma.account_MAST_Accounts.create({
            data: {
              CompanyCode: companyCode,
              BranchCode: branchCode,
              AccCode: BigInt(ledger.code),
              AccName: ledger.name,
              AcGrCode: ledger.groupCode,
              OpeningBal: 0,
              ClosingBal: 0,
              SystemFlag: 1, // System-created ledger
              ActiveFlag: 'Y',
              TallyCode: ledger.name.replace(/\s+/g, '').toUpperCase(),
              createdid: 'SYSTEM',
              createddate: new Date(),
              updatedid: 'SYSTEM',
              updateddate: new Date()
            }
          })
          console.log(`Created default ledger: ${ledger.name} (AccCode=${ledger.code})`)
        }
      } catch (error) {
        console.error(`Error creating default ledger ${ledger.name}:`, error)
        // Continue with other ledgers even if one fails
      }
    }
  }

  async createLedger(
    companyId: string,
    userId: string,
    data: {
      ledgerName: string
      groupId: string
      openingBalance?: number
      isDr?: boolean
      maintainsBillwise?: boolean
      tallyCode?: string
      gstTax?: number
      hsnSac?: string
      taxType?: string
      bbRef?: string
      mailingDetails?: any
    }
  ): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      // Find the next available account code
      // Reserve codes 1-100 for system accounts, user ledgers start from 101
      const maxLedger = await tx.account_MAST_Accounts.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          AccCode: {
            gte: BigInt(101) // Only look at user-created ledgers (>= 101)
          }
        },
        orderBy: {
          AccCode: 'desc'
        }
      })

      // Start from 101 for user ledgers, or increment from the highest user ledger
      const newAccCode = maxLedger ? maxLedger.AccCode + BigInt(1) : BigInt(101)

      const ledger = await tx.account_MAST_Accounts.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          AccCode: newAccCode,
          AccName: data.ledgerName,
          AcGrCode: parseInt(data.groupId),
          OpeningBal: data.openingBalance ?? 0,
          ClosingBal: data.openingBalance ?? 0,
          SystemFlag: 0, // User-created ledger
          ActiveFlag: 'Y',
          TallyCode: data.tallyCode || data.ledgerName.replace(/\s+/g, '').toUpperCase(),
          GSTTax: data.gstTax,
          HSNSAC: data.hsnSac,
          TaxType: data.taxType || null,
          BBRef: data.bbRef || null,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // Create account details if mailing details provided
      if (data.mailingDetails) {
        await tx.account_MAST_AccountsDetails.create({
          data: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            AccCode: ledger.AccCode,
            Name: data.mailingDetails.name || data.ledgerName,
            LastName: data.mailingDetails.lastName,
            FirstName: data.mailingDetails.firstName,
            MiddleName: data.mailingDetails.middleName,
            ContactPerson: data.mailingDetails.contactPerson,
            Address1: data.mailingDetails.address1,
            Address2: data.mailingDetails.address2,
            City: data.mailingDetails.city,
            Pin: data.mailingDetails.pin,
            Dist: data.mailingDetails.district,
            State: data.mailingDetails.state,
            Country: data.mailingDetails.country,
            DateOfBirth: data.mailingDetails.dateOfBirth ? new Date(data.mailingDetails.dateOfBirth) : null,
            ResiPhone: data.mailingDetails.resiPhone,
            OffPhone: data.mailingDetails.offPhone,
            Mobile1: data.mailingDetails.mobile1,
            Mobile2: data.mailingDetails.mobile2,
            Fax: data.mailingDetails.fax,
            EmailAddress: data.mailingDetails.emailAddress,
            PAN: data.mailingDetails.pan,
            AadharNo: data.mailingDetails.aadharNo,
            GSTNumber: data.mailingDetails.gstNumber,
            LicenseNo: data.mailingDetails.licenseNo,
            DiscoutPer: data.mailingDetails.discoutPer,
            CreditdDays: data.mailingDetails.creditdDays,
            CreditAmountLimit: data.mailingDetails.creditAmountLimit
          }
        })
      }

      // await this.audit.logCreatePrisma(tx, companyId, userId, 'ledgers', ledger.AccCode.toString(), ledger)
      return Number(ledger.AccCode)
    })
  }

  async getLedgers(companyCode: number, branchCode: number): Promise<any[]> {
    // Ensure default ledgers exist
    await this.ensureDefaultLedgers(companyCode, branchCode)

    const ledgers = await prisma.account_MAST_Accounts.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        AccName: 'asc'
      }
    })

    return ledgers.map(ledger => ({
      id: ledger.AccCode.toString(),
      ledgerName: ledger.AccName,
      groupId: ledger.AcGrCode.toString(),
      openingBalance: ledger.OpeningBal ? parseFloat(ledger.OpeningBal.toString()) : 0,
      currentBalance: ledger.ClosingBal ? parseFloat(ledger.ClosingBal.toString()) : 0,
      isDr: (ledger.OpeningBal ? parseFloat(ledger.OpeningBal.toString()) : 0) >= 0,
      maintainsBillwise: false, // This would need to be tracked separately
      taxRate: ledger.GSTTax ? parseFloat(ledger.GSTTax.toString()) : undefined,
      isActive: ledger.ActiveFlag === 'Y',
      tallyCode: ledger.TallyCode,
      hsnSac: ledger.HSNSAC,
      taxType: ledger.TaxType,
      bbRef: ledger.BBRef,
      createdAt: ledger.createddate,
      createdBy: ledger.createdid,
      lastModifiedAt: ledger.updateddate,
      lastModifiedBy: ledger.updatedid
    }))
  }

  async updateLedger(
    companyId: string,
    userId: string,
    ledgerId: string,
    updates: Partial<{
      ledgerName: string
      groupId: string
      maintainsBillwise: boolean
      tallyCode: string
      gstTax: number
      hsnSac: string
      taxType: string
      bbRef: string
      mailingDetails: any
    }>
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingLedger = await tx.account_MAST_Accounts.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          AccCode: BigInt(ledgerId)
        }
      })

      if (!existingLedger) {
        throw createError('Ledger not found', 404)
      }

      const updatedLedger = await tx.account_MAST_Accounts.update({
        where: {
          CompanyCode_BranchCode_AccCode: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            AccCode: BigInt(ledgerId)
          }
        },
        data: {
          AccName: updates.ledgerName,
          AcGrCode: updates.groupId ? parseInt(updates.groupId) : undefined,
          TallyCode: updates.tallyCode,
          GSTTax: updates.gstTax,
          HSNSAC: updates.hsnSac,
          TaxType: updates.taxType,
          BBRef: updates.bbRef,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // Update account details if provided
      if (updates.mailingDetails) {
        await tx.account_MAST_AccountsDetails.upsert({
          where: {
            CompanyCode_BranchCode_AccCode: {
              CompanyCode: parseInt(companyId),
              BranchCode: 1,
              AccCode: BigInt(ledgerId)
            }
          },
          update: {
            Name: updates.mailingDetails.name || updates.ledgerName,
            LastName: updates.mailingDetails.lastName,
            FirstName: updates.mailingDetails.firstName,
            MiddleName: updates.mailingDetails.middleName,
            ContactPerson: updates.mailingDetails.contactPerson,
            Address1: updates.mailingDetails.address1,
            Address2: updates.mailingDetails.address2,
            City: updates.mailingDetails.city,
            Pin: updates.mailingDetails.pin,
            Dist: updates.mailingDetails.district,
            State: updates.mailingDetails.state,
            Country: updates.mailingDetails.country,
            DateOfBirth: updates.mailingDetails.dateOfBirth ? new Date(updates.mailingDetails.dateOfBirth) : null,
            ResiPhone: updates.mailingDetails.resiPhone,
            OffPhone: updates.mailingDetails.offPhone,
            Mobile1: updates.mailingDetails.mobile1,
            Mobile2: updates.mailingDetails.mobile2
          },
          create: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            AccCode: BigInt(ledgerId),
            Name: updates.mailingDetails.name || updates.ledgerName,
            LastName: updates.mailingDetails.lastName,
            FirstName: updates.mailingDetails.firstName,
            MiddleName: updates.mailingDetails.middleName,
            ContactPerson: updates.mailingDetails.contactPerson,
            Address1: updates.mailingDetails.address1,
            Address2: updates.mailingDetails.address2,
            City: updates.mailingDetails.city,
            Pin: updates.mailingDetails.pin,
            Dist: updates.mailingDetails.district,
            State: updates.mailingDetails.state,
            Country: updates.mailingDetails.country,
            DateOfBirth: updates.mailingDetails.dateOfBirth ? new Date(updates.mailingDetails.dateOfBirth) : null,
            ResiPhone: updates.mailingDetails.resiPhone,
            OffPhone: updates.mailingDetails.offPhone,
            Mobile1: updates.mailingDetails.mobile1,
            Mobile2: updates.mailingDetails.mobile2
          }
        })
      }

      // await this.audit.logUpdatePrisma(tx, companyId, userId, 'ledgers', ledgerId, existingLedger, updatedLedger)
    })
  }

  async deleteLedger(companyId: string, userId: string, ledgerId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingLedger = await tx.account_MAST_Accounts.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          AccCode: BigInt(ledgerId)
        }
      })

      if (!existingLedger) {
        throw createError('Ledger not found', 404)
      }

      // Check if ledger has transactions
      const transactionCount = await tx.account_TRANS_AccTransDetails.count({
        where: {
          CompanyCode: parseInt(companyId),
          AccCode: BigInt(ledgerId)
        }
      })

      if (transactionCount > 0) {
        throw createError('Cannot delete ledger with existing transactions', 400)
      }

      // Delete account details first
      await tx.account_MAST_AccountsDetails.deleteMany({
        where: {
          CompanyCode: parseInt(companyId),
          AccCode: BigInt(ledgerId)
        }
      })

      // Delete ledger
      await tx.account_MAST_Accounts.delete({
        where: {
          CompanyCode_BranchCode_AccCode: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            AccCode: BigInt(ledgerId)
          }
        }
      })

      // await this.audit.logDeletePrisma(tx, companyId, userId, 'ledgers', ledgerId, existingLedger)
    })
  }

  async getLedgerById(companyId: string, ledgerId: string): Promise<any> {
    const ledger = await prisma.account_MAST_Accounts.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        AccCode: BigInt(ledgerId)
      }
    })

    if (!ledger) {
      throw createError('Ledger not found', 404)
    }

    // Get account details if they exist
    const accountDetails = await prisma.account_MAST_AccountsDetails.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        AccCode: BigInt(ledgerId)
      }
    })

    return {
      id: ledger.AccCode.toString(),
      ledgerName: ledger.AccName,
      groupId: ledger.AcGrCode.toString(),
      openingBalance: ledger.OpeningBal ? parseFloat(ledger.OpeningBal.toString()) : 0,
      currentBalance: ledger.ClosingBal ? parseFloat(ledger.ClosingBal.toString()) : 0,
      isDr: (ledger.OpeningBal ? parseFloat(ledger.OpeningBal.toString()) : 0) >= 0,
      maintainsBillwise: false, // This would need to be tracked separately
      taxRate: ledger.GSTTax ? parseFloat(ledger.GSTTax.toString()) : undefined,
      hsnSac: ledger.HSNSAC,
      taxType: ledger.TaxType,
      bbRef: ledger.BBRef,
      isActive: ledger.ActiveFlag === 'Y',
      tallyCode: ledger.TallyCode,
      mailingDetails: accountDetails ? {
        name: accountDetails.Name,
        lastName: accountDetails.LastName,
        firstName: accountDetails.FirstName,
        middleName: accountDetails.MiddleName,
        contactPerson: accountDetails.ContactPerson,
        address1: accountDetails.Address1,
        address2: accountDetails.Address2,
        city: accountDetails.City,
        pin: accountDetails.Pin,
        district: accountDetails.Dist,
        state: accountDetails.State,
        country: accountDetails.Country,
        dateOfBirth: accountDetails.DateOfBirth,
        resiPhone: accountDetails.ResiPhone,
        offPhone: accountDetails.OffPhone,
        mobile1: accountDetails.Mobile1,
        mobile2: accountDetails.Mobile2
      } : null,
      createdAt: ledger.createddate,
      createdBy: ledger.createdid,
      lastModifiedAt: ledger.updateddate,
      lastModifiedBy: ledger.updatedid
    }
  }

  async getLedgerBalance(companyId: string, ledgerId: string): Promise<{
    openingBalance: number
    currentBalance: number
    debitTotal: number
    creditTotal: number
  }> {
    const ledger = await prisma.account_MAST_Accounts.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        BranchCode: 1,
        AccCode: BigInt(ledgerId)
      }
    })

    if (!ledger) {
      throw createError('Ledger not found', 404)
    }

    // Return ledger balance information
    return {
      openingBalance: ledger.OpeningBal ? parseFloat(ledger.OpeningBal.toString()) : 0,
      currentBalance: ledger.ClosingBal ? parseFloat(ledger.ClosingBal.toString()) : 0,
      debitTotal: 0, // Transaction totals can be calculated separately if needed
      creditTotal: 0
    }
  }
}



