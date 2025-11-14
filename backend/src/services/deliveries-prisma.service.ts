import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'
import { VoucherPrismaService } from './voucher-prisma.service'

export class DeliveriesPrismaService {
  private audit = new AuditPrismaService()
  private voucherService = new VoucherPrismaService()

  private getFinancialYear(date: Date): string {
    const year = date.getUTCFullYear()
    const month = date.getUTCMonth() + 1
    // FY starts in April (04)
    if (month >= 4) return `${year}-${year + 1}`
    return `${year - 1}-${year}`
  }

  private async getNextDeliveryNumber(companyId: string, date: Date): Promise<string> {
    const fy = this.getFinancialYear(date)
    
    // Get or create counter
    const counter = await prisma.aPP_MAST_Counters.upsert({
      where: {
        CompanyCode_Type_FinancialYear: {
          CompanyCode: parseInt(companyId),
          Type: 'delivery',
          FinancialYear: fy
        }
      },
      update: {
        LastNumber: {
          increment: 1
        }
      },
      create: {
        CompanyCode: parseInt(companyId),
        BranchCode: 1,
        Type: 'delivery',
        FinancialYear: fy,
        LastNumber: 1
      }
    })

    const shortFy = `${fy.slice(2,4)}-${fy.slice(7,9)}`
    const padded = String(counter.LastNumber).padStart(3, '0')
    return `DLV-${padded}/${shortFy}`
  }

  async createDelivery(
    companyId: string,
    userId: string,
    deliveryData: {
      consumerId: string
      deliveryDate: Date
      deliveryManId?: string
      vehicleId?: string
      items: Array<{
        productId: string
        quantity: number
        rate: number
        amount: number
      }>
      totalAmount: number
      notes?: string
    }
  ): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      // Generate delivery number
      const deliveryNumber = await this.getNextDeliveryNumber(companyId, deliveryData.deliveryDate)

      // Create delivery record
      const delivery = await tx.app_TRANS_Deliveries.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          DeliveryID: undefined, // Auto-generate
          DeliveryNumber: deliveryNumber,
          ConsumerID: parseInt(deliveryData.consumerId),
          DeliveryDate: deliveryData.deliveryDate,
          DeliveryManID: deliveryData.deliveryManId ? parseInt(deliveryData.deliveryManId) : null,
          VehicleID: deliveryData.vehicleId ? parseInt(deliveryData.vehicleId) : null,
          TotalAmount: deliveryData.totalAmount,
          DeliveryStatus: 'PENDING',
          Notes: deliveryData.notes,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // Create delivery items
      for (let i = 0; i < deliveryData.items.length; i++) {
        const item = deliveryData.items[i]
        await tx.app_TRANS_DeliveryItems.create({
          data: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            DeliveryID: delivery.DeliveryID,
            ItemNumber: i + 1,
            ProductID: parseInt(item.productId),
            Quantity: item.quantity,
            Rate: item.rate,
            Amount: item.amount,
            createdid: userId,
            createddate: new Date()
          }
        })
      }

      // Log audit
      await this.audit.logCreatePrisma(tx, companyId, userId, 'deliveries', delivery.DeliveryID.toString(), delivery)

      return delivery.DeliveryID
    })
  }

  async getDeliveries(
    companyId: string,
    filters: {
      fromDate?: Date
      toDate?: Date
      consumerId?: string
      deliveryManId?: string
      status?: string
      limit?: number
      offset?: number
    } = {}
  ): Promise<any[]> {
    const where: any = {
      CompanyCode: parseInt(companyId)
    }

    if (filters.fromDate || filters.toDate) {
      where.DeliveryDate = {}
      if (filters.fromDate) {
        where.DeliveryDate.gte = filters.fromDate
      }
      if (filters.toDate) {
        where.DeliveryDate.lte = filters.toDate
      }
    }

    if (filters.consumerId) {
      where.ConsumerID = parseInt(filters.consumerId)
    }

    if (filters.deliveryManId) {
      where.DeliveryManID = parseInt(filters.deliveryManId)
    }

    if (filters.status) {
      where.DeliveryStatus = filters.status
    }

    const deliveries = await prisma.aPP_TRANS_Deliveries.findMany({
      where,
      orderBy: {
        DeliveryDate: 'desc'
      },
      take: filters.limit || 100,
      skip: filters.offset || 0,
      include: {
        Consumer: true,
        DeliveryMan: true,
        Vehicle: true,
        DeliveryItems: {
          include: {
            Product: true
          }
        }
      }
    })

    return deliveries.map(delivery => ({
      id: delivery.DeliveryID,
      deliveryNumber: delivery.DeliveryNumber,
      consumerId: delivery.ConsumerID,
      consumerName: delivery.Consumer?.ConsumerName,
      deliveryDate: delivery.DeliveryDate,
      deliveryManId: delivery.DeliveryManID,
      deliveryManName: delivery.DeliveryMan?.DeliveryManName,
      vehicleId: delivery.VehicleID,
      vehicleNumber: delivery.Vehicle?.VehicleNumber,
      totalAmount: delivery.TotalAmount,
      status: delivery.DeliveryStatus,
      notes: delivery.Notes,
      items: delivery.DeliveryItems.map(item => ({
        id: item.ItemID,
        productId: item.ProductID,
        productName: item.Product?.ProductName,
        quantity: item.Quantity,
        rate: item.Rate,
        amount: item.Amount
      })),
      createdAt: delivery.createddate,
      createdBy: delivery.createdid,
      lastModifiedAt: delivery.updateddate,
      lastModifiedBy: delivery.updatedid
    }))
  }

  async updateDeliveryStatus(
    companyId: string,
    userId: string,
    deliveryId: string,
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
    notes?: string
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingDelivery = await tx.app_TRANS_Deliveries.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          DeliveryID: parseInt(deliveryId)
        }
      })

      if (!existingDelivery) {
        throw createError('Delivery not found', 404)
      }

      const updatedDelivery = await tx.app_TRANS_Deliveries.update({
        where: {
          CompanyCode_DeliveryID: {
            CompanyCode: parseInt(companyId),
            DeliveryID: parseInt(deliveryId)
          }
        },
        data: {
          DeliveryStatus: status,
          Notes: notes,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // If delivery is completed, create sales voucher
      if (status === 'COMPLETED') {
        await this.createSalesVoucher(tx, companyId, userId, existingDelivery)
      }

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'deliveries', deliveryId, existingDelivery, updatedDelivery)
    })
  }

  private async createSalesVoucher(
    tx: any,
    companyId: string,
    userId: string,
    delivery: any
  ): Promise<void> {
    // Get delivery items
    const items = await tx.app_TRANS_DeliveryItems.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        DeliveryID: delivery.DeliveryID
      }
    })

    // Create sales voucher entries
    const entries = []
    
    // Debit: Consumer account
    entries.push({
      ledgerId: delivery.ConsumerID.toString(),
      type: 'debit' as const,
      amount: delivery.TotalAmount,
      narration: `Sales to ${delivery.Consumer?.ConsumerName || 'Consumer'}`
    })

    // Credit: Sales account
    const salesAccount = await tx.Account_MAST_Accounts.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        AccName: 'Sales'
      }
    })

    if (salesAccount) {
      entries.push({
        ledgerId: salesAccount.AccCode.toString(),
        type: 'credit' as const,
        amount: delivery.TotalAmount,
        narration: 'Sales Revenue'
      })
    }

    // Create voucher
    await this.voucherService.createVoucher(
      companyId,
      userId,
      {
        voucherType: 'SALES' as any,
        date: delivery.DeliveryDate,
        narration: `Sales voucher for delivery ${delivery.DeliveryNumber}`,
        entries,
        inventoryItems: items.map(item => ({
          productId: item.ProductID.toString(),
          quantity: item.Quantity,
          rate: item.Rate,
          amount: item.Amount
        }))
      }
    )
  }

  async getDeliveryById(companyId: string, deliveryId: string): Promise<any> {
    const delivery = await prisma.aPP_TRANS_Deliveries.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        DeliveryID: parseInt(deliveryId)
      },
      include: {
        Consumer: true,
        DeliveryMan: true,
        Vehicle: true,
        DeliveryItems: {
          include: {
            Product: true
          }
        }
      }
    })

    if (!delivery) {
      throw createError('Delivery not found', 404)
    }

    return {
      id: delivery.DeliveryID,
      deliveryNumber: delivery.DeliveryNumber,
      consumerId: delivery.ConsumerID,
      consumerName: delivery.Consumer?.ConsumerName,
      deliveryDate: delivery.DeliveryDate,
      deliveryManId: delivery.DeliveryManID,
      deliveryManName: delivery.DeliveryMan?.DeliveryManName,
      vehicleId: delivery.VehicleID,
      vehicleNumber: delivery.Vehicle?.VehicleNumber,
      totalAmount: delivery.TotalAmount,
      status: delivery.DeliveryStatus,
      notes: delivery.Notes,
      items: delivery.DeliveryItems.map(item => ({
        id: item.ItemID,
        productId: item.ProductID,
        productName: item.Product?.ProductName,
        quantity: item.Quantity,
        rate: item.Rate,
        amount: item.Amount
      })),
      createdAt: delivery.createddate,
      createdBy: delivery.createdid,
      lastModifiedAt: delivery.updateddate,
      lastModifiedBy: delivery.updatedid
    }
  }

  async getDeliveryReport(
    companyId: string,
    fromDate: Date,
    toDate: Date
  ): Promise<{
    totalDeliveries: number
    totalAmount: number
    completedDeliveries: number
    pendingDeliveries: number
    averageDeliveryAmount: number
  }> {
    const deliveries = await prisma.aPP_TRANS_Deliveries.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        DeliveryDate: {
          gte: fromDate,
          lte: toDate
        }
      }
    })

    const totalDeliveries = deliveries.length
    const totalAmount = deliveries.reduce((sum, d) => sum + d.TotalAmount, 0)
    const completedDeliveries = deliveries.filter(d => d.DeliveryStatus === 'COMPLETED').length
    const pendingDeliveries = deliveries.filter(d => d.DeliveryStatus === 'PENDING').length

    return {
      totalDeliveries,
      totalAmount,
      completedDeliveries,
      pendingDeliveries,
      averageDeliveryAmount: totalDeliveries > 0 ? totalAmount / totalDeliveries : 0
    }
  }
}




