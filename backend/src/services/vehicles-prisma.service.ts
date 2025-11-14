import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class VehiclesPrismaService {
  private audit = new AuditPrismaService()

  async createVehicle(companyId: string, userId: string, data: any): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const vehicle = await tx.app_MAST_Vehicles.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1, // Default branch
          VehicleID: data.vehicleId || undefined, // Let database auto-generate if not provided
          VehicleNumber: data.vehicleNumber,
          VehicleType: data.vehicleType,
          Capacity: data.capacity,
          OwnershipType: data.ownershipType,
          InsuranceDetails: data.insuranceDetails,
          RegistrationDate: data.registrationDate ? new Date(data.registrationDate) : null,
          IsActive: data.isActive ?? true,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logCreatePrisma(tx, companyId, userId, 'vehicles', vehicle.VehicleID.toString(), vehicle)
      return vehicle.VehicleID
    })
  }

  async getVehicles(companyCode: number, branchCode: number): Promise<any[]> {
    const vehicles = await prisma.aPP_MAST_Vehicles.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        VehicleNumber: 'asc'
      }
    })

    return vehicles.map(vehicle => ({
      id: vehicle.VehicleID,
      vehicleNumber: vehicle.VehicleNumber,
      vehicleType: vehicle.VehicleType,
      capacity: vehicle.Capacity,
      ownershipType: vehicle.OwnershipType,
      insuranceDetails: vehicle.InsuranceDetails,
      registrationDate: vehicle.RegistrationDate,
      isActive: vehicle.IsActive,
      createdAt: vehicle.createddate,
      createdBy: vehicle.createdid,
      lastModifiedAt: vehicle.updateddate,
      lastModifiedBy: vehicle.updatedid
    }))
  }

  async updateVehicle(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingVehicle = await tx.app_MAST_Vehicles.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          VehicleID: parseInt(id)
        }
      })

      if (!existingVehicle) {
        throw createError('Vehicle not found', 404)
      }

      const updatedVehicle = await tx.app_MAST_Vehicles.update({
        where: {
          CompanyCode_VehicleID: {
            CompanyCode: parseInt(companyId),
            VehicleID: parseInt(id)
          }
        },
        data: {
          VehicleNumber: updates.vehicleNumber,
          VehicleType: updates.vehicleType,
          Capacity: updates.capacity,
          OwnershipType: updates.ownershipType,
          InsuranceDetails: updates.insuranceDetails,
          RegistrationDate: updates.registrationDate ? new Date(updates.registrationDate) : null,
          IsActive: updates.isActive,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'vehicles', id, existingVehicle, updatedVehicle)
    })
  }

  async deleteVehicle(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingVehicle = await tx.app_MAST_Vehicles.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          VehicleID: parseInt(id)
        }
      })

      if (!existingVehicle) {
        throw createError('Vehicle not found', 404)
      }

      await tx.app_MAST_Vehicles.delete({
        where: {
          CompanyCode_VehicleID: {
            CompanyCode: parseInt(companyId),
            VehicleID: parseInt(id)
          }
        }
      })

      await this.audit.logDeletePrisma(tx, companyId, userId, 'vehicles', id, existingVehicle)
    })
  }

  async getVehicleById(companyId: string, id: string): Promise<any> {
    const vehicle = await prisma.aPP_MAST_Vehicles.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        VehicleID: parseInt(id)
      }
    })

    if (!vehicle) {
      throw createError('Vehicle not found', 404)
    }

    return {
      id: vehicle.VehicleID,
      vehicleNumber: vehicle.VehicleNumber,
      vehicleType: vehicle.VehicleType,
      capacity: vehicle.Capacity,
      ownershipType: vehicle.OwnershipType,
      insuranceDetails: vehicle.InsuranceDetails,
      registrationDate: vehicle.RegistrationDate,
      isActive: vehicle.IsActive,
      createdAt: vehicle.createddate,
      createdBy: vehicle.createdid,
      lastModifiedAt: vehicle.updateddate,
      lastModifiedBy: vehicle.updatedid
    }
  }
}



