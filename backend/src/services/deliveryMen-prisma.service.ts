import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class DeliveryMenPrismaService {
  private audit = new AuditPrismaService()

  async createDeliveryMan(companyId: string, userId: string, data: any): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const deliveryMan = await tx.app_MAST_DeliveryMen.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1, // Default branch
          DeliveryManID: data.deliveryManId || undefined, // Let database auto-generate if not provided
          DeliveryManName: data.name,
          ShortName: data.shortName,
          EmployeeCode: data.employeeCode,
          ContactPerson: data.contactInfo?.contactPerson,
          Phone: data.contactInfo?.phone,
          Mobile: data.contactInfo?.mobile,
          Email: data.contactInfo?.email,
          AddressLine1: data.addressInfo?.addressLine1,
          AddressLine2: data.addressInfo?.addressLine2,
          City: data.addressInfo?.city,
          State: data.addressInfo?.state,
          PinCode: data.addressInfo?.pinCode,
          IsActive: data.isActive ?? true,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logCreatePrisma(tx, companyId, userId, 'deliveryMen', deliveryMan.DeliveryManID.toString(), deliveryMan)
      return deliveryMan.DeliveryManID
    })
  }

  async getDeliveryMen(companyCode: number, branchCode: number): Promise<any[]> {
    const deliveryMen = await prisma.aPP_MAST_DeliveryMen.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        DeliveryManName: 'asc'
      }
    })

    return deliveryMen.map(deliveryMan => ({
      id: deliveryMan.DeliveryManID,
      name: deliveryMan.DeliveryManName,
      shortName: deliveryMan.ShortName,
      employeeCode: deliveryMan.EmployeeCode,
      contactInfo: {
        contactPerson: deliveryMan.ContactPerson,
        phone: deliveryMan.Phone,
        mobile: deliveryMan.Mobile,
        email: deliveryMan.Email
      },
      addressInfo: {
        addressLine1: deliveryMan.AddressLine1,
        addressLine2: deliveryMan.AddressLine2,
        city: deliveryMan.City,
        state: deliveryMan.State,
        pinCode: deliveryMan.PinCode
      },
      isActive: deliveryMan.IsActive,
      createdAt: deliveryMan.createddate,
      createdBy: deliveryMan.createdid,
      lastModifiedAt: deliveryMan.updateddate,
      lastModifiedBy: deliveryMan.updatedid
    }))
  }

  async updateDeliveryMan(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingDeliveryMan = await tx.app_MAST_DeliveryMen.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          DeliveryManID: parseInt(id)
        }
      })

      if (!existingDeliveryMan) {
        throw createError('Delivery man not found', 404)
      }

      const updatedDeliveryMan = await tx.app_MAST_DeliveryMen.update({
        where: {
          CompanyCode_DeliveryManID: {
            CompanyCode: parseInt(companyId),
            DeliveryManID: parseInt(id)
          }
        },
        data: {
          DeliveryManName: updates.name,
          ShortName: updates.shortName,
          EmployeeCode: updates.employeeCode,
          ContactPerson: updates.contactInfo?.contactPerson,
          Phone: updates.contactInfo?.phone,
          Mobile: updates.contactInfo?.mobile,
          Email: updates.contactInfo?.email,
          AddressLine1: updates.addressInfo?.addressLine1,
          AddressLine2: updates.addressInfo?.addressLine2,
          City: updates.addressInfo?.city,
          State: updates.addressInfo?.state,
          PinCode: updates.addressInfo?.pinCode,
          IsActive: updates.isActive,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'deliveryMen', id, existingDeliveryMan, updatedDeliveryMan)
    })
  }

  async deleteDeliveryMan(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingDeliveryMan = await tx.app_MAST_DeliveryMen.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          DeliveryManID: parseInt(id)
        }
      })

      if (!existingDeliveryMan) {
        throw createError('Delivery man not found', 404)
      }

      // Check if delivery man has associated deliveries
      const deliveryCount = await tx.app_TRANS_Deliveries.count({
        where: {
          CompanyCode: parseInt(companyId),
          DeliveryManID: parseInt(id)
        }
      })

      if (deliveryCount > 0) {
        throw createError('Cannot delete delivery man with associated deliveries', 400)
      }

      await tx.app_MAST_DeliveryMen.delete({
        where: {
          CompanyCode_DeliveryManID: {
            CompanyCode: parseInt(companyId),
            DeliveryManID: parseInt(id)
          }
        }
      })

      await this.audit.logDeletePrisma(tx, companyId, userId, 'deliveryMen', id, existingDeliveryMan)
    })
  }

  async getDeliveryManById(companyId: string, id: string): Promise<any> {
    const deliveryMan = await prisma.aPP_MAST_DeliveryMen.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        DeliveryManID: parseInt(id)
      }
    })

    if (!deliveryMan) {
      throw createError('Delivery man not found', 404)
    }

    return {
      id: deliveryMan.DeliveryManID,
      name: deliveryMan.DeliveryManName,
      shortName: deliveryMan.ShortName,
      employeeCode: deliveryMan.EmployeeCode,
      contactInfo: {
        contactPerson: deliveryMan.ContactPerson,
        phone: deliveryMan.Phone,
        mobile: deliveryMan.Mobile,
        email: deliveryMan.Email
      },
      addressInfo: {
        addressLine1: deliveryMan.AddressLine1,
        addressLine2: deliveryMan.AddressLine2,
        city: deliveryMan.City,
        state: deliveryMan.State,
        pinCode: deliveryMan.PinCode
      },
      isActive: deliveryMan.IsActive,
      createdAt: deliveryMan.createddate,
      createdBy: deliveryMan.createdid,
      lastModifiedAt: deliveryMan.updateddate,
      lastModifiedBy: deliveryMan.updatedid
    }
  }

  async getDeliveryManPerformance(companyId: string, deliveryManId: string, fromDate: Date, toDate: Date): Promise<{
    totalDeliveries: number
    totalAmount: number
    averageDeliveryAmount: number
    onTimeDeliveries: number
    lateDeliveries: number
  }> {
    const deliveries = await prisma.aPP_TRANS_Deliveries.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        DeliveryManID: parseInt(deliveryManId),
        DeliveryDate: {
          gte: fromDate,
          lte: toDate
        }
      }
    })

    const totalDeliveries = deliveries.length
    const totalAmount = deliveries.reduce((sum, delivery) => sum + delivery.TotalAmount, 0)
    const onTimeDeliveries = deliveries.filter(d => d.DeliveryStatus === 'COMPLETED' && d.DeliveryDate <= d.ExpectedDeliveryDate).length
    const lateDeliveries = deliveries.filter(d => d.DeliveryStatus === 'COMPLETED' && d.DeliveryDate > d.ExpectedDeliveryDate).length

    return {
      totalDeliveries,
      totalAmount,
      averageDeliveryAmount: totalDeliveries > 0 ? totalAmount / totalDeliveries : 0,
      onTimeDeliveries,
      lateDeliveries
    }
  }
}



