import prisma from '../config/prisma'

export interface TrialBalanceEntry {
  ledgerId: number
  ledgerName: string
  groupName: string
  debitBalance: number
  creditBalance: number
}

export interface BalanceSheetEntry {
  groupName: string
  ledgerName: string
  amount: number
  type: 'Asset' | 'Liability' | 'Capital'
}

export interface ProfitLossEntry {
  groupName: string
  ledgerName: string
  amount: number
  type: 'Income' | 'Expense'
}

export interface DayBookEntry {
  date: Date
  voucherType: string
  voucherNumber: string
  ledgerName: string
  debitAmount: number
  creditAmount: number
  narration: string
}

/**
 * Reports Prisma Service
 * Generates financial reports from company data using Prisma
 */
export class ReportsPrismaService {
  
  async getTrialBalance(companyId: string, asOnDate?: Date): Promise<TrialBalanceEntry[]> {
    try {
      const date = asOnDate || new Date()
      
      // Get all ledgers with their groups
      const ledgers = await prisma.Account_MAST_Accounts.findMany({
        where: {
          CompanyCode: parseInt(companyId)
        },
        include: {
          AccountGroup: true
        }
      })

      const trialBalance: TrialBalanceEntry[] = []

      for (const ledger of ledgers) {
        // Get transaction totals for this ledger up to the date
        const transactions = await prisma.account_TRANS_AccTransDetails.findMany({
          where: {
            CompanyCode: parseInt(companyId),
            AccCode: ledger.AccCode,
            TransactionDate: {
              lte: date
            }
          }
        })

        const debitTotal = transactions.reduce((sum, t) => sum + t.DebitAmount, 0)
        const creditTotal = transactions.reduce((sum, t) => sum + t.CreditAmount, 0)
        const openingBalance = ledger.OpeningBal

        // Calculate closing balance
        const closingBalance = openingBalance + debitTotal - creditTotal

        trialBalance.push({
          ledgerId: ledger.AccCode,
          ledgerName: ledger.AccName,
          groupName: ledger.AccountGroup?.GroupName || 'Unknown',
          debitBalance: closingBalance > 0 ? closingBalance : 0,
          creditBalance: closingBalance < 0 ? Math.abs(closingBalance) : 0
        })
      }

      return trialBalance
    } catch (error) {
      console.error('Error generating trial balance:', error)
      throw new Error('Failed to generate trial balance')
    }
  }

  async getBalanceSheet(companyId: string, asOnDate?: Date): Promise<BalanceSheetEntry[]> {
    try {
      const date = asOnDate || new Date()
      
      const balanceSheet: BalanceSheetEntry[] = []
      
      // Get all account groups
      const groups = await prisma.Account_MAST_AccountGroups.findMany({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      for (const group of groups) {
        // Get ledgers in this group
        const ledgers = await prisma.Account_MAST_Accounts.findMany({
          where: {
            CompanyCode: parseInt(companyId),
            AcGrCode: group.GroupID
          }
        })

        for (const ledger of ledgers) {
          // Calculate balance for this ledger
          const transactions = await prisma.account_TRANS_AccTransDetails.findMany({
            where: {
              CompanyCode: parseInt(companyId),
              AccCode: ledger.AccCode,
              TransactionDate: {
                lte: date
              }
            }
          })

          const debitTotal = transactions.reduce((sum, t) => sum + t.DebitAmount, 0)
          const creditTotal = transactions.reduce((sum, t) => sum + t.CreditAmount, 0)
          const openingBalance = ledger.OpeningBal
          const closingBalance = openingBalance + debitTotal - creditTotal

          if (Math.abs(closingBalance) > 0.01) { // Only include non-zero balances
            balanceSheet.push({
              groupName: group.GroupName,
              ledgerName: ledger.AccName,
              amount: Math.abs(closingBalance),
              type: this.getBalanceSheetType(group.GroupName)
            })
          }
        }
      }

      return balanceSheet
    } catch (error) {
      console.error('Error generating balance sheet:', error)
      throw new Error('Failed to generate balance sheet')
    }
  }

  async getProfitLoss(companyId: string, fromDate: Date, toDate: Date): Promise<ProfitLossEntry[]> {
    try {
      const profitLoss: ProfitLossEntry[] = []
      
      // Get income and expense groups
      const groups = await prisma.Account_MAST_AccountGroups.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          GroupName: {
            in: ['Income', 'Expense', 'Direct Income', 'Indirect Income', 'Direct Expense', 'Indirect Expense']
          }
        }
      })

      for (const group of groups) {
        const ledgers = await prisma.Account_MAST_Accounts.findMany({
          where: {
            CompanyCode: parseInt(companyId),
            AcGrCode: group.GroupID
          }
        })

        for (const ledger of ledgers) {
          // Get transactions for the period
          const transactions = await prisma.account_TRANS_AccTransDetails.findMany({
            where: {
              CompanyCode: parseInt(companyId),
              AccCode: ledger.AccCode,
              TransactionDate: {
                gte: fromDate,
                lte: toDate
              }
            }
          })

          const debitTotal = transactions.reduce((sum, t) => sum + t.DebitAmount, 0)
          const creditTotal = transactions.reduce((sum, t) => sum + t.CreditAmount, 0)
          const netAmount = creditTotal - debitTotal

          if (Math.abs(netAmount) > 0.01) {
            profitLoss.push({
              groupName: group.GroupName,
              ledgerName: ledger.AccName,
              amount: Math.abs(netAmount),
              type: this.getProfitLossType(group.GroupName)
            })
          }
        }
      }

      return profitLoss
    } catch (error) {
      console.error('Error generating profit & loss:', error)
      throw new Error('Failed to generate profit & loss')
    }
  }

  async getDayBook(companyId: string, fromDate: Date, toDate: Date): Promise<DayBookEntry[]> {
    try {
      const dayBook: DayBookEntry[] = []
      
      // Get all voucher entries for the period
      const voucherEntries = await prisma.aPP_TRANS_VoucherEntries.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          Voucher: {
            VoucherDate: {
              gte: fromDate,
              lte: toDate
            }
          }
        },
        include: {
          Voucher: true,
          Account: true
        },
        orderBy: {
          Voucher: {
            VoucherDate: 'asc'
          }
        }
      })

      for (const entry of voucherEntries) {
        dayBook.push({
          date: entry.Voucher.VoucherDate,
          voucherType: entry.Voucher.VoucherType,
          voucherNumber: entry.Voucher.VoucherNumber,
          ledgerName: entry.Account.AccName,
          debitAmount: entry.DebitAmount,
          creditAmount: entry.CreditAmount,
          narration: entry.Narration
        })
      }

      return dayBook
    } catch (error) {
      console.error('Error generating day book:', error)
      throw new Error('Failed to generate day book')
    }
  }

  async getStockReport(companyId: string, asOnDate?: Date): Promise<any[]> {
    try {
      const date = asOnDate || new Date()
      
      const stockItems = await prisma.aPP_MAST_Products.findMany({
        where: {
          CompanyCode: parseInt(companyId)
        },
        include: {
          ProductGroup: true,
          Manufacturer: true
        }
      })

      const stockReport = []

      for (const item of stockItems) {
        // Get stock movements up to the date
        const movements = await prisma.aPP_TRANS_StockBook.findMany({
          where: {
            CompanyCode: parseInt(companyId),
            ProductID: item.ProductID,
            TransactionDate: {
              lte: date
            }
          }
        })

        const openingStock = item.OpeningStock
        const openingValue = item.OpeningValue
        const currentStock = item.CurrentStock
        const currentValue = item.CurrentValue

        stockReport.push({
          productId: item.ProductID,
          productName: item.ProductName,
          productCode: item.ProductCode,
          groupName: item.ProductGroup?.GroupName || 'Unknown',
          manufacturerName: item.Manufacturer?.ManufacturerName || 'Unknown',
          openingStock,
          currentStock,
          openingValue,
          currentValue,
          averageRate: currentStock > 0 ? currentValue / currentStock : 0,
          isActive: item.IsActive
        })
      }

      return stockReport
    } catch (error) {
      console.error('Error generating stock report:', error)
      throw new Error('Failed to generate stock report')
    }
  }

  async getConsumerReport(companyId: string, asOnDate?: Date): Promise<any[]> {
    try {
      const date = asOnDate || new Date()
      
      const consumers = await prisma.aPP_MAST_Consumers.findMany({
        where: {
          CompanyCode: parseInt(companyId)
        },
        include: {
          Area: true,
          Agent: true
        }
      })

      const consumerReport = []

      for (const consumer of consumers) {
        // Get consumer's outstanding balance
        const transactions = await prisma.account_TRANS_AccTransDetails.findMany({
          where: {
            CompanyCode: parseInt(companyId),
            AccCode: consumer.AccCode,
            TransactionDate: {
              lte: date
            }
          }
        })

        const debitTotal = transactions.reduce((sum, t) => sum + t.DebitAmount, 0)
        const creditTotal = transactions.reduce((sum, t) => sum + t.CreditAmount, 0)
        const openingBalance = consumer.OpeningBal
        const outstandingBalance = openingBalance + debitTotal - creditTotal

        consumerReport.push({
          consumerId: consumer.ConsumerID,
          consumerName: consumer.ConsumerName,
          consumerCode: consumer.ConsumerCode,
          areaName: consumer.Area?.AreaName || 'Unknown',
          agentName: consumer.Agent?.AgentName || 'Unknown',
          outstandingBalance,
          isActive: consumer.IsActive,
          lastTransactionDate: transactions.length > 0 ? 
            transactions[transactions.length - 1].TransactionDate : null
        })
      }

      return consumerReport
    } catch (error) {
      console.error('Error generating consumer report:', error)
      throw new Error('Failed to generate consumer report')
    }
  }

  private getBalanceSheetType(groupName: string): 'Asset' | 'Liability' | 'Capital' {
    const assetGroups = ['Assets', 'Fixed Assets', 'Current Assets', 'Bank Accounts', 'Cash-in-Hand']
    const liabilityGroups = ['Liabilities', 'Current Liabilities', 'Sundry Creditors']
    const capitalGroups = ['Capital', 'Reserves & Surplus']

    if (assetGroups.some(g => groupName.includes(g))) return 'Asset'
    if (liabilityGroups.some(g => groupName.includes(g))) return 'Liability'
    if (capitalGroups.some(g => groupName.includes(g))) return 'Capital'
    
    return 'Asset' // Default
  }

  private getProfitLossType(groupName: string): 'Income' | 'Expense' {
    const incomeGroups = ['Income', 'Direct Income', 'Indirect Income', 'Sales']
    const expenseGroups = ['Expense', 'Direct Expense', 'Indirect Expense', 'Purchase']

    if (incomeGroups.some(g => groupName.includes(g))) return 'Income'
    if (expenseGroups.some(g => groupName.includes(g))) return 'Expense'
    
    return 'Income' // Default
  }
}




