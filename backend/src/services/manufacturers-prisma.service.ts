import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class ManufacturersPrismaService {
  private audit = new AuditPrismaService()

  async createManufacturer(companyId: string, userId: string, data: any): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      // Get the next ManufacturerID
      const maxIdResult = await tx.$queryRaw<Array<{ maxId: number | null }>>`
        SELECT MAX("ManufacturerID") as "maxId" FROM "APP_MAST_Manufacturers"
      `
      const nextId = (maxIdResult[0]?.maxId || 0) + 1

      const manufacturer = await tx.aPP_MAST_Manufacturers.create({
        data: {
          ManufacturerID: nextId,
          ManufacturerName: data.manufacturerName,
          Address1: data.address1 || null,
          Address2: data.address2 || null,
          Address3: data.address3 || null,
          PinCode: data.pinCode || null,
          PhoneNo: data.phoneNo || null,
          FAXNo: data.faxNo || null,
          EmailID: data.emailID || null,
          ActiveFlag: data.activeFlag || 'Y',
          createdid: userId.substring(0, 10),
          createddate: new Date(),
          updatedid: userId.substring(0, 10),
          updateddate: new Date()
        }
      })

      // TODO: Enable audit logging when audit table is created
      // await this.audit.logCreatePrisma(tx, companyId, userId, 'manufacturers', manufacturer.ManufacturerID.toString(), manufacturer)
      return manufacturer.ManufacturerID
    })
  }

  async getManufacturers(companyCode: number, branchCode: number): Promise<any[]> {
    const manufacturers = await prisma.aPP_MAST_Manufacturers.findMany({
      orderBy: {
        ManufacturerName: 'asc'
      }
    })

    return manufacturers.map(manufacturer => ({
      // Legacy format for compatibility with frontend
      ManufacturerID: manufacturer.ManufacturerID,
      ManufacturerName: manufacturer.ManufacturerName,
      Address1: manufacturer.Address1,
      Address2: manufacturer.Address2,
      Address3: manufacturer.Address3,
      PinCode: manufacturer.PinCode,
      PhoneNo: manufacturer.PhoneNo,
      FAXNo: manufacturer.FAXNo,
      EmailID: manufacturer.EmailID,
      ActiveFlag: manufacturer.ActiveFlag,
      // Also include camelCase for new forms
      id: manufacturer.ManufacturerID,
      manufacturerName: manufacturer.ManufacturerName,
      address1: manufacturer.Address1,
      address2: manufacturer.Address2,
      address3: manufacturer.Address3,
      pinCode: manufacturer.PinCode,
      phoneNo: manufacturer.PhoneNo,
      faxNo: manufacturer.FAXNo,
      emailID: manufacturer.EmailID,
      activeFlag: manufacturer.ActiveFlag,
      createdAt: manufacturer.createddate,
      createdBy: manufacturer.createdid,
      lastModifiedAt: manufacturer.updateddate,
      lastModifiedBy: manufacturer.updatedid
    }))
  }

  async updateManufacturer(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingManufacturer = await tx.aPP_MAST_Manufacturers.findUnique({
        where: {
          ManufacturerID: parseInt(id)
        }
      })

      if (!existingManufacturer) {
        throw createError('Manufacturer not found', 404)
      }

      const updatedManufacturer = await tx.aPP_MAST_Manufacturers.update({
        where: {
          ManufacturerID: parseInt(id)
        },
        data: {
          ManufacturerName: updates.manufacturerName !== undefined ? updates.manufacturerName : existingManufacturer.ManufacturerName,
          Address1: updates.address1 !== undefined ? updates.address1 : existingManufacturer.Address1,
          Address2: updates.address2 !== undefined ? updates.address2 : existingManufacturer.Address2,
          Address3: updates.address3 !== undefined ? updates.address3 : existingManufacturer.Address3,
          PinCode: updates.pinCode !== undefined ? updates.pinCode : existingManufacturer.PinCode,
          PhoneNo: updates.phoneNo !== undefined ? updates.phoneNo : existingManufacturer.PhoneNo,
          FAXNo: updates.faxNo !== undefined ? updates.faxNo : existingManufacturer.FAXNo,
          EmailID: updates.emailID !== undefined ? updates.emailID : existingManufacturer.EmailID,
          ActiveFlag: updates.activeFlag !== undefined ? updates.activeFlag : existingManufacturer.ActiveFlag,
          updatedid: userId.substring(0, 10),
          updateddate: new Date()
        }
      })

      // TODO: Enable audit logging when audit table is created
      // await this.audit.logUpdatePrisma(tx, companyId, userId, 'manufacturers', id, existingManufacturer, updatedManufacturer)
    })
  }

  async deleteManufacturer(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingManufacturer = await tx.aPP_MAST_Manufacturers.findUnique({
        where: {
          ManufacturerID: parseInt(id)
        }
      })

      if (!existingManufacturer) {
        throw createError('Manufacturer not found', 404)
      }

      await tx.aPP_MAST_Manufacturers.delete({
        where: {
          ManufacturerID: parseInt(id)
        }
      })

      // TODO: Enable audit logging when audit table is created
      // await this.audit.logDeletePrisma(tx, companyId, userId, 'manufacturers', id, existingManufacturer)
    })
  }

  async getManufacturerById(companyId: string, id: string): Promise<any> {
    const manufacturer = await prisma.aPP_MAST_Manufacturers.findUnique({
      where: {
        ManufacturerID: parseInt(id)
      }
    })

    if (!manufacturer) {
      throw createError('Manufacturer not found', 404)
    }

    return {
      // Legacy format for compatibility
      ManufacturerID: manufacturer.ManufacturerID,
      ManufacturerName: manufacturer.ManufacturerName,
      Address1: manufacturer.Address1,
      Address2: manufacturer.Address2,
      Address3: manufacturer.Address3,
      PinCode: manufacturer.PinCode,
      PhoneNo: manufacturer.PhoneNo,
      FAXNo: manufacturer.FAXNo,
      EmailID: manufacturer.EmailID,
      ActiveFlag: manufacturer.ActiveFlag,
      // Also include camelCase
      id: manufacturer.ManufacturerID,
      manufacturerName: manufacturer.ManufacturerName,
      address1: manufacturer.Address1,
      address2: manufacturer.Address2,
      address3: manufacturer.Address3,
      pinCode: manufacturer.PinCode,
      phoneNo: manufacturer.PhoneNo,
      faxNo: manufacturer.FAXNo,
      emailID: manufacturer.EmailID,
      activeFlag: manufacturer.ActiveFlag,
      createdAt: manufacturer.createddate,
      createdBy: manufacturer.createdid,
      lastModifiedAt: manufacturer.updateddate,
      lastModifiedBy: manufacturer.updatedid
    }
  }
}



