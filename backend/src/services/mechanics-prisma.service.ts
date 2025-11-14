import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class MechanicsPrismaService {
  private audit = new AuditPrismaService()

  async createMechanic(companyId: string, userId: string, data: any): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const mechanic = await tx.app_MAST_Mechanics.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1, // Default branch
          MechanicID: data.mechanicId || undefined, // Let database auto-generate if not provided
          MechanicName: data.name,
          ShortName: data.shortName,
          ContactPerson: data.contactInfo?.contactPerson,
          Phone: data.contactInfo?.phone,
          Mobile: data.contactInfo?.mobile,
          Email: data.contactInfo?.email,
          AddressLine1: data.contactInfo?.addressLine1,
          AddressLine2: data.contactInfo?.addressLine2,
          City: data.contactInfo?.city,
          State: data.contactInfo?.state,
          PinCode: data.contactInfo?.pinCode,
          Specialization: data.specialization,
          ChargeRate: data.chargeRate || 0,
          IsActive: data.isActive ?? true,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logCreatePrisma(tx, companyId, userId, 'mechanics', mechanic.MechanicID.toString(), mechanic)
      return mechanic.MechanicID
    })
  }

  async getMechanics(companyCode: number, branchCode: number): Promise<any[]> {
    const mechanics = await prisma.aPP_MAST_Mechanics.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        MechanicName: 'asc'
      }
    })

    return mechanics.map(mechanic => ({
      id: mechanic.MechanicID,
      name: mechanic.MechanicName,
      shortName: mechanic.ShortName,
      contactInfo: {
        contactPerson: mechanic.ContactPerson,
        phone: mechanic.Phone,
        mobile: mechanic.Mobile,
        email: mechanic.Email,
        addressLine1: mechanic.AddressLine1,
        addressLine2: mechanic.AddressLine2,
        city: mechanic.City,
        state: mechanic.State,
        pinCode: mechanic.PinCode
      },
      specialization: mechanic.Specialization,
      chargeRate: mechanic.ChargeRate,
      isActive: mechanic.IsActive,
      createdAt: mechanic.createddate,
      createdBy: mechanic.createdid,
      lastModifiedAt: mechanic.updateddate,
      lastModifiedBy: mechanic.updatedid
    }))
  }

  async updateMechanic(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingMechanic = await tx.app_MAST_Mechanics.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          MechanicID: parseInt(id)
        }
      })

      if (!existingMechanic) {
        throw createError('Mechanic not found', 404)
      }

      const updatedMechanic = await tx.app_MAST_Mechanics.update({
        where: {
          CompanyCode_MechanicID: {
            CompanyCode: parseInt(companyId),
            MechanicID: parseInt(id)
          }
        },
        data: {
          MechanicName: updates.name,
          ShortName: updates.shortName,
          ContactPerson: updates.contactInfo?.contactPerson,
          Phone: updates.contactInfo?.phone,
          Mobile: updates.contactInfo?.mobile,
          Email: updates.contactInfo?.email,
          AddressLine1: updates.contactInfo?.addressLine1,
          AddressLine2: updates.contactInfo?.addressLine2,
          City: updates.contactInfo?.city,
          State: updates.contactInfo?.state,
          PinCode: updates.contactInfo?.pinCode,
          Specialization: updates.specialization,
          ChargeRate: updates.chargeRate,
          IsActive: updates.isActive,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'mechanics', id, existingMechanic, updatedMechanic)
    })
  }

  async deleteMechanic(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingMechanic = await tx.app_MAST_Mechanics.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          MechanicID: parseInt(id)
        }
      })

      if (!existingMechanic) {
        throw createError('Mechanic not found', 404)
      }

      // Check if mechanic has associated service calls
      const serviceCallCount = await tx.app_TRANS_ServiceCalls.count({
        where: {
          CompanyCode: parseInt(companyId),
          MechanicID: parseInt(id)
        }
      })

      if (serviceCallCount > 0) {
        throw createError('Cannot delete mechanic with associated service calls', 400)
      }

      await tx.app_MAST_Mechanics.delete({
        where: {
          CompanyCode_MechanicID: {
            CompanyCode: parseInt(companyId),
            MechanicID: parseInt(id)
          }
        }
      })

      await this.audit.logDeletePrisma(tx, companyId, userId, 'mechanics', id, existingMechanic)
    })
  }

  async getMechanicById(companyId: string, id: string): Promise<any> {
    const mechanic = await prisma.aPP_MAST_Mechanics.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        MechanicID: parseInt(id)
      }
    })

    if (!mechanic) {
      throw createError('Mechanic not found', 404)
    }

    return {
      id: mechanic.MechanicID,
      name: mechanic.MechanicName,
      shortName: mechanic.ShortName,
      contactInfo: {
        contactPerson: mechanic.ContactPerson,
        phone: mechanic.Phone,
        mobile: mechanic.Mobile,
        email: mechanic.Email,
        addressLine1: mechanic.AddressLine1,
        addressLine2: mechanic.AddressLine2,
        city: mechanic.City,
        state: mechanic.State,
        pinCode: mechanic.PinCode
      },
      specialization: mechanic.Specialization,
      chargeRate: mechanic.ChargeRate,
      isActive: mechanic.IsActive,
      createdAt: mechanic.createddate,
      createdBy: mechanic.createdid,
      lastModifiedAt: mechanic.updateddate,
      lastModifiedBy: mechanic.updatedid
    }
  }

  async getMechanicPerformance(companyId: string, mechanicId: string, fromDate: Date, toDate: Date): Promise<{
    totalServiceCalls: number
    totalCharges: number
    averageChargePerCall: number
    completedCalls: number
    pendingCalls: number
  }> {
    const serviceCalls = await prisma.aPP_TRANS_ServiceCalls.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        MechanicID: parseInt(mechanicId),
        ServiceDate: {
          gte: fromDate,
          lte: toDate
        }
      }
    })

    const totalServiceCalls = serviceCalls.length
    const totalCharges = serviceCalls.reduce((sum, call) => sum + call.ServiceCharges, 0)
    const completedCalls = serviceCalls.filter(call => call.ServiceStatus === 'COMPLETED').length
    const pendingCalls = serviceCalls.filter(call => call.ServiceStatus === 'PENDING').length

    return {
      totalServiceCalls,
      totalCharges,
      averageChargePerCall: totalServiceCalls > 0 ? totalCharges / totalServiceCalls : 0,
      completedCalls,
      pendingCalls
    }
  }
}



