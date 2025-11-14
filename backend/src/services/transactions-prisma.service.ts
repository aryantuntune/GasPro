import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export interface DailyTransaction {
  id: number
  companyId: string
  userId: string
  date: Date
  type: 'Income' | 'Expense' | 'Transfer' | 'Other'
  description: string
  amount: number
  category: string
  paymentMethod: 'Cash' | 'Bank' | 'Card' | 'Other'
  reference?: string
  notes?: string
  stockItemId?: number
  quantity?: number
  createdAt: Date
  updatedAt: Date
}

/**
 * Transactions Prisma Service
 * Handles daily business transactions with Prisma and PostgreSQL
 */
export class TransactionsPrismaService {
  private audit = new AuditPrismaService()

  async createTransaction(
    companyId: string, 
    userId: string, 
    transactionData: Omit<DailyTransaction, 'id' | 'companyId' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<number> {
    try {
      return await prisma.$transaction(async (tx) => {
        const transaction = await tx.app_TRANS_DailyTransactions.create({
          data: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            TransactionDate: transactionData.date,
            TransactionType: transactionData.type,
            Description: transactionData.description,
            Amount: transactionData.amount,
            Category: transactionData.category,
            PaymentMethod: transactionData.paymentMethod,
            Reference: transactionData.reference,
            Notes: transactionData.notes,
            StockItemId: transactionData.stockItemId,
            Quantity: transactionData.quantity,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          }
        })

        // Update stock if stock item is involved
        if (transactionData.stockItemId && transactionData.quantity) {
          await this.updateStockItem(tx, companyId, transactionData.stockItemId, transactionData.quantity, transactionData.type)
        }

        // Log audit
        await this.audit.logCreatePrisma(tx, companyId, userId, 'dailyTransactions', transaction.TransactionID.toString(), transaction)

        return transaction.TransactionID
      })
    } catch (error) {
      console.error('Transaction creation failed:', error)
      throw createError('Failed to create transaction', 500)
    }
  }

  async getTransactions(
    companyId: string,
    filters: {
      fromDate?: Date
      toDate?: Date
      type?: string
      category?: string
      limit?: number
      offset?: number
    } = {}
  ): Promise<DailyTransaction[]> {
    const where: any = {
      CompanyCode: parseInt(companyId)
    }

    if (filters.fromDate || filters.toDate) {
      where.TransactionDate = {}
      if (filters.fromDate) {
        where.TransactionDate.gte = filters.fromDate
      }
      if (filters.toDate) {
        where.TransactionDate.lte = filters.toDate
      }
    }

    if (filters.type) {
      where.TransactionType = filters.type
    }

    if (filters.category) {
      where.Category = filters.category
    }

    const transactions = await prisma.aPP_TRANS_DailyTransactions.findMany({
      where,
      orderBy: {
        TransactionDate: 'desc'
      },
      take: filters.limit || 100,
      skip: filters.offset || 0
    })

    return transactions.map(transaction => ({
      id: transaction.TransactionID,
      companyId: companyId,
      userId: transaction.createdid,
      date: transaction.TransactionDate,
      type: transaction.TransactionType as any,
      description: transaction.Description,
      amount: transaction.Amount,
      category: transaction.Category,
      paymentMethod: transaction.PaymentMethod as any,
      reference: transaction.Reference,
      notes: transaction.Notes,
      stockItemId: transaction.StockItemId,
      quantity: transaction.Quantity,
      createdAt: transaction.createddate,
      updatedAt: transaction.updateddate
    }))
  }

  async getTransactionById(companyId: string, transactionId: string): Promise<DailyTransaction> {
    const transaction = await prisma.aPP_TRANS_DailyTransactions.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        TransactionID: parseInt(transactionId)
      }
    })

    if (!transaction) {
      throw createError('Transaction not found', 404)
    }

    return {
      id: transaction.TransactionID,
      companyId: companyId,
      userId: transaction.createdid,
      date: transaction.TransactionDate,
      type: transaction.TransactionType as any,
      description: transaction.Description,
      amount: transaction.Amount,
      category: transaction.Category,
      paymentMethod: transaction.PaymentMethod as any,
      reference: transaction.Reference,
      notes: transaction.Notes,
      stockItemId: transaction.StockItemId,
      quantity: transaction.Quantity,
      createdAt: transaction.createddate,
      updatedAt: transaction.updateddate
    }
  }

  async updateTransaction(
    companyId: string,
    userId: string,
    transactionId: string,
    updates: Partial<Omit<DailyTransaction, 'id' | 'companyId' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingTransaction = await tx.app_TRANS_DailyTransactions.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          TransactionID: parseInt(transactionId)
        }
      })

      if (!existingTransaction) {
        throw createError('Transaction not found', 404)
      }

      const updatedTransaction = await tx.app_TRANS_DailyTransactions.update({
        where: {
          CompanyCode_TransactionID: {
            CompanyCode: parseInt(companyId),
            TransactionID: parseInt(transactionId)
          }
        },
        data: {
          TransactionDate: updates.date,
          TransactionType: updates.type,
          Description: updates.description,
          Amount: updates.amount,
          Category: updates.category,
          PaymentMethod: updates.paymentMethod,
          Reference: updates.reference,
          Notes: updates.notes,
          StockItemId: updates.stockItemId,
          Quantity: updates.quantity,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // Update stock if stock item changed
      if (updates.stockItemId && updates.quantity) {
        await this.updateStockItem(tx, companyId, updates.stockItemId, updates.quantity, updates.type || existingTransaction.TransactionType)
      }

      // Log audit
      await this.audit.logUpdatePrisma(tx, companyId, userId, 'dailyTransactions', transactionId, existingTransaction, updatedTransaction)
    })
  }

  async deleteTransaction(companyId: string, userId: string, transactionId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingTransaction = await tx.app_TRANS_DailyTransactions.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          TransactionID: parseInt(transactionId)
        }
      })

      if (!existingTransaction) {
        throw createError('Transaction not found', 404)
      }

      // Reverse stock update if stock item was involved
      if (existingTransaction.StockItemId && existingTransaction.Quantity) {
        const reverseQuantity = -existingTransaction.Quantity
        await this.updateStockItem(tx, companyId, existingTransaction.StockItemId, reverseQuantity, existingTransaction.TransactionType)
      }

      await tx.app_TRANS_DailyTransactions.delete({
        where: {
          CompanyCode_TransactionID: {
            CompanyCode: parseInt(companyId),
            TransactionID: parseInt(transactionId)
          }
        }
      })

      // Log audit
      await this.audit.logDeletePrisma(tx, companyId, userId, 'dailyTransactions', transactionId, existingTransaction)
    })
  }

  async getTransactionSummary(
    companyId: string,
    fromDate: Date,
    toDate: Date
  ): Promise<{
    totalIncome: number
    totalExpense: number
    netAmount: number
    transactionCount: number
    categoryBreakdown: Array<{ category: string; amount: number; count: number }>
  }> {
    const transactions = await prisma.aPP_TRANS_DailyTransactions.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        TransactionDate: {
          gte: fromDate,
          lte: toDate
        }
      }
    })

    const totalIncome = transactions
      .filter(t => t.TransactionType === 'Income')
      .reduce((sum, t) => sum + t.Amount, 0)

    const totalExpense = transactions
      .filter(t => t.TransactionType === 'Expense')
      .reduce((sum, t) => sum + t.Amount, 0)

    const categoryBreakdown = transactions.reduce((acc, transaction) => {
      const category = transaction.Category
      if (!acc[category]) {
        acc[category] = { category, amount: 0, count: 0 }
      }
      acc[category].amount += transaction.Amount
      acc[category].count += 1
      return acc
    }, {} as Record<string, { category: string; amount: number; count: number }>)

    return {
      totalIncome,
      totalExpense,
      netAmount: totalIncome - totalExpense,
      transactionCount: transactions.length,
      categoryBreakdown: Object.values(categoryBreakdown)
    }
  }

  private async updateStockItem(
    tx: any,
    companyId: string,
    stockItemId: number,
    quantity: number,
    transactionType: string
  ): Promise<void> {
    // Determine if this is an increase or decrease in stock
    const isIncrease = transactionType === 'Income' || transactionType === 'Transfer'
    const stockChange = isIncrease ? Math.abs(quantity) : -Math.abs(quantity)

    // Update stock quantity
    await tx.app_MAST_Products.updateMany({
      where: {
        CompanyCode: parseInt(companyId),
        ProductID: stockItemId
      },
      data: {
        CurrentStock: {
          increment: stockChange
        },
        updateddate: new Date()
      }
    })

    // Log stock movement
    await tx.app_TRANS_StockMovements.create({
      data: {
        CompanyCode: parseInt(companyId),
        BranchCode: 1,
        ProductID: stockItemId,
        MovementType: isIncrease ? 'IN' : 'OUT',
        Quantity: Math.abs(quantity),
        TransactionType: 'DAILY_TRANSACTION',
        TransactionDate: new Date(),
        createdid: 'system',
        createddate: new Date()
      }
    })
  }
}



