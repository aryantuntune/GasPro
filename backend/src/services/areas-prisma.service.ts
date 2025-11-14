import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class AreasPrismaService {
  private audit = new AuditPrismaService()

  async createArea(companyId: string, userId: string, data: any): Promise<string> {
    return await prisma.$transaction(async (tx) => {
      const numericCompanyId = parseInt(companyId)
      const branchCode = 1

      // Get the next AreaID using queryRaw (same pattern as manufacturers)
      const maxIdResult = await tx.$queryRaw<Array<{ maxId: bigint | null }>>`
        SELECT MAX("AreaID") as "maxId"
        FROM "APP_MAST_Areas"
        WHERE "CompanyCode" = ${numericCompanyId}
        AND "BranchCode" = ${branchCode}
      `
      const nextId = maxIdResult[0]?.maxId ? Number(maxIdResult[0].maxId) + 1 : 1

      const area = await tx.aPP_MAST_Areas.create({
        data: {
          CompanyCode: numericCompanyId,
          BranchCode: branchCode,
          AreaID: BigInt(nextId),
          AreaName: data.areaName,
          CoolieCharge: data.coolieCharge ?? null,
          DeliveryCharge: data.deliveryCharge ?? null,
          ActiveFlag: data.activeFlag || 'Y',
          createdid: userId.substring(0, 10),
          createddate: new Date(),
          updatedid: userId.substring(0, 10),
          updateddate: new Date()
        }
      })

      // TODO: Enable audit logging when audit table is created
      // await this.audit.logCreatePrisma(tx, companyId, userId, 'areas', area.AreaID.toString(), area)
      return area.AreaID.toString()
    })
  }

  async getAreas(companyCode: number, branchCode: number): Promise<any[]> {
    const areas = await prisma.aPP_MAST_Areas.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        AreaName: 'asc'
      }
    })

    return areas.map(area => ({
      // For API response
      id: area.AreaID.toString(),
      areaName: area.AreaName,
      coolieCharge: area.CoolieCharge ? parseFloat(area.CoolieCharge.toString()) : null,
      deliveryCharge: area.DeliveryCharge ? parseFloat(area.DeliveryCharge.toString()) : null,
      activeFlag: area.ActiveFlag,
      isActive: area.ActiveFlag === 'Y',
      createdAt: area.createddate,
      createdBy: area.createdid,
      lastModifiedAt: area.updateddate,
      lastModifiedBy: area.updatedid
    }))
  }

  async updateArea(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const numericCompanyId = parseInt(companyId)

      const existingArea = await tx.aPP_MAST_Areas.findFirst({
        where: {
          CompanyCode: numericCompanyId,
          AreaID: BigInt(id)
        }
      })

      if (!existingArea) {
        throw createError('Area not found', 404)
      }

      const updatedArea = await tx.aPP_MAST_Areas.update({
        where: {
          CompanyCode_BranchCode_AreaID: {
            CompanyCode: numericCompanyId,
            BranchCode: existingArea.BranchCode,
            AreaID: BigInt(id)
          }
        },
        data: {
          AreaName: updates.areaName !== undefined ? updates.areaName : existingArea.AreaName,
          CoolieCharge: updates.coolieCharge !== undefined ? updates.coolieCharge : existingArea.CoolieCharge,
          DeliveryCharge: updates.deliveryCharge !== undefined ? updates.deliveryCharge : existingArea.DeliveryCharge,
          ActiveFlag: updates.activeFlag !== undefined ? updates.activeFlag : existingArea.ActiveFlag,
          updatedid: userId.substring(0, 10),
          updateddate: new Date()
        }
      })

      // TODO: Enable audit logging when audit table is created
      // await this.audit.logUpdatePrisma(tx, companyId, userId, 'areas', id, existingArea, updatedArea)
    })
  }

  async deleteArea(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const numericCompanyId = parseInt(companyId)

      const existingArea = await tx.aPP_MAST_Areas.findFirst({
        where: {
          CompanyCode: numericCompanyId,
          AreaID: BigInt(id)
        }
      })

      if (!existingArea) {
        throw createError('Area not found', 404)
      }

      await tx.aPP_MAST_Areas.delete({
        where: {
          CompanyCode_BranchCode_AreaID: {
            CompanyCode: numericCompanyId,
            BranchCode: existingArea.BranchCode,
            AreaID: BigInt(id)
          }
        }
      })

      // TODO: Enable audit logging when audit table is created
      // await this.audit.logDeletePrisma(tx, companyId, userId, 'areas', id, existingArea)
    })
  }

  async getAreaById(companyId: string, id: string): Promise<any> {
    const area = await prisma.aPP_MAST_Areas.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        AreaID: BigInt(id)
      }
    })

    if (!area) {
      throw createError('Area not found', 404)
    }

    return {
      id: area.AreaID.toString(),
      areaName: area.AreaName,
      coolieCharge: area.CoolieCharge ? parseFloat(area.CoolieCharge.toString()) : null,
      deliveryCharge: area.DeliveryCharge ? parseFloat(area.DeliveryCharge.toString()) : null,
      activeFlag: area.ActiveFlag,
      isActive: area.ActiveFlag === 'Y',
      createdAt: area.createddate,
      createdBy: area.createdid,
      lastModifiedAt: area.updateddate,
      lastModifiedBy: area.updatedid
    }
  }
}
