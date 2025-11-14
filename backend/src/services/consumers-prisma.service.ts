import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class ConsumersPrismaService {
  private audit = new AuditPrismaService()

  async createConsumer(companyId: string, userId: string, data: any): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const numericCompanyId = Number.parseInt(companyId, 10)
      const branchCode = 1

      const currentMax = await tx.aPP_MAST_Consumers.aggregate({
        where: {
          CompanyCode: numericCompanyId,
          BranchCode: branchCode
        },
        _max: {
          ConsumerID: true
        }
      })

      const nextConsumerId = (currentMax._max.ConsumerID ?? 0) + 1

      const consumer = await tx.aPP_MAST_Consumers.create({
        data: {
          CompanyCode: numericCompanyId,
          BranchCode: branchCode,
          ConsumerID: nextConsumerId,
          ConsumerName: data.name,
          ProductParentID: data.productParentId || 1,
          StatusCode: data.statusCode || 'ACTIVE',
          AreaID: data.areaId ? BigInt(data.areaId) : null,

          // Address fields
          AddressLine1: data.addressLine1 || null,
          AddressLine2: data.addressLine2 || null,
          AddressLine3: data.addressLine3 || null,
          PinCode: data.pinCode ? Number(data.pinCode) : null,
          Taluka: data.taluka || null,

          // Contact fields
          MobileNo: data.mobileNo || null,
          ResidencePhoneNo: data.residencePhoneNo || null,
          OfficePhoneNo: data.officePhoneNo || null,
          Email: data.email || null,

          // Agent
          AgentID: data.agentId ? Number(data.agentId) : null,

          // Cylinder & Package info
          PackageCode: data.packageCode || null,
          PackageCodeDescription: data.packageCodeDescription || null,
          CylinderHoldingQuantity: data.cylinderQuantity ? Number(data.cylinderQuantity) : null,
          CylinderDepositAmount: data.cylinderDepositAmount ? Number(data.cylinderDepositAmount) : null,
          AdditionalCylinderQty: data.additionalCylinderQty ? Number(data.additionalCylinderQty) : null,

          // Regulator info
          RegulatorCode: data.regulatorCode || null,
          RegulatorCodeDescription: data.regulatorCodeDescription || null,
          RegulatorHoldingQuantity: data.regulatorQuantity ? Number(data.regulatorQuantity) : null,
          RegulatorDepositAmount: data.regulatorDepositAmount ? Number(data.regulatorDepositAmount) : null,

          // Connection info
          TypeCode: data.typeOfConnection || null,
          NatureCode: data.natureOfConnection || null,

          // Financial
          DepositAmount: data.depositAmount ? Number(data.depositAmount) : null,
          AvgMonthlyConsumption: data.avgMonthlyConsumption ? Number(data.avgMonthlyConsumption) : null,

          // EKYC
          EKYCFlag: data.ekycFlag || null,
          EKYCDate: data.ekycDate ? new Date(data.ekycDate) : null,

          // Discount
          DiscPer: data.discountPercentage ? Number(data.discountPercentage) : null,
          Disc: data.discountAmount ? Number(data.discountAmount) : null,

          // Tax fields
          GSTNumber: data.gstNumber || null,
          VATTIN: data.vattin || null,
          CSTNo: data.cstNo || null,
          LicenceNo: data.licenceNo || null,

          ConsumerGroup: data.consumerGroup || null,
          ConsType: data.consType || null,

          ActiveFlag: 'Y',
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logCreatePrisma(tx, companyId, userId, 'consumers', consumer.ConsumerID.toString(), consumer)
      return consumer.ConsumerID
    })
  }

  async getConsumers(companyCode: number, branchCode: number): Promise<any[]> {
    const consumers = await prisma.aPP_MAST_Consumers.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        ConsumerName: 'asc'
      }
    })

    return consumers.map(c => this.mapConsumerToResponse(c))
  }

  async getConsumerById(companyId: string, id: string): Promise<any> {
    const consumer = await prisma.aPP_MAST_Consumers.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        ConsumerID: parseInt(id)
      }
    })

    if (!consumer) {
      throw createError('Consumer not found', 404)
    }

    return this.mapConsumerToResponse(consumer)
  }

  async updateConsumer(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingConsumer = await tx.aPP_MAST_Consumers.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          ConsumerID: parseInt(id)
        }
      })

      if (!existingConsumer) {
        throw createError('Consumer not found', 404)
      }

      const updatedConsumer = await tx.aPP_MAST_Consumers.update({
        where: {
          CompanyCode_BranchCode_ConsumerID: {
            CompanyCode: parseInt(companyId),
            BranchCode: existingConsumer.BranchCode,
            ConsumerID: parseInt(id)
          }
        },
        data: {
          ConsumerName: updates.name,
          ProductParentID: updates.productParentId,
          StatusCode: updates.statusCode,
          AreaID: updates.areaId ? BigInt(updates.areaId) : null,

          // Address fields
          AddressLine1: updates.addressLine1,
          AddressLine2: updates.addressLine2,
          AddressLine3: updates.addressLine3,
          PinCode: updates.pinCode ? Number(updates.pinCode) : null,
          Taluka: updates.taluka,

          // Contact fields
          MobileNo: updates.mobileNo,
          ResidencePhoneNo: updates.residencePhoneNo,
          OfficePhoneNo: updates.officePhoneNo,
          Email: updates.email,

          // Agent
          AgentID: updates.agentId ? Number(updates.agentId) : null,

          // Cylinder & Package info
          PackageCode: updates.packageCode,
          PackageCodeDescription: updates.packageCodeDescription,
          CylinderHoldingQuantity: updates.cylinderQuantity ? Number(updates.cylinderQuantity) : null,
          CylinderDepositAmount: updates.cylinderDepositAmount ? Number(updates.cylinderDepositAmount) : null,
          AdditionalCylinderQty: updates.additionalCylinderQty ? Number(updates.additionalCylinderQty) : null,

          // Regulator info
          RegulatorCode: updates.regulatorCode,
          RegulatorCodeDescription: updates.regulatorCodeDescription,
          RegulatorHoldingQuantity: updates.regulatorQuantity ? Number(updates.regulatorQuantity) : null,
          RegulatorDepositAmount: updates.regulatorDepositAmount ? Number(updates.regulatorDepositAmount) : null,

          // Connection info
          TypeCode: updates.typeOfConnection,
          NatureCode: updates.natureOfConnection,

          // Financial
          DepositAmount: updates.depositAmount ? Number(updates.depositAmount) : null,
          AvgMonthlyConsumption: updates.avgMonthlyConsumption ? Number(updates.avgMonthlyConsumption) : null,

          // EKYC
          EKYCFlag: updates.ekycFlag,
          EKYCDate: updates.ekycDate ? new Date(updates.ekycDate) : null,

          // Discount
          DiscPer: updates.discountPercentage ? Number(updates.discountPercentage) : null,
          Disc: updates.discountAmount ? Number(updates.discountAmount) : null,

          // Tax fields
          GSTNumber: updates.gstNumber,
          VATTIN: updates.vattin,
          CSTNo: updates.cstNo,
          LicenceNo: updates.licenceNo,

          ConsumerGroup: updates.consumerGroup,
          ConsType: updates.consType,

          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'consumers', id, existingConsumer, updatedConsumer)
    })
  }

  async deleteConsumer(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingConsumer = await tx.aPP_MAST_Consumers.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          ConsumerID: parseInt(id)
        }
      })

      if (!existingConsumer) {
        throw createError('Consumer not found', 404)
      }

      await tx.aPP_MAST_Consumers.delete({
        where: {
          CompanyCode_BranchCode_ConsumerID: {
            CompanyCode: parseInt(companyId),
            BranchCode: existingConsumer.BranchCode,
            ConsumerID: parseInt(id)
          }
        }
      })

      await this.audit.logDeletePrisma(tx, companyId, userId, 'consumers', id, existingConsumer)
    })
  }

  async deleteAllConsumers(companyId: string, userId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.aPP_MAST_Consumers.deleteMany({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })
    })
  }

  private mapConsumerToResponse(consumer: any): any {
    return {
      id: consumer.ConsumerID,
      name: consumer.ConsumerName,
      consumerCode: consumer.ConsumerID,
      areaId: consumer.AreaID ? consumer.AreaID.toString() : null,
      agentId: consumer.AgentID,

      // Address
      addressLine1: consumer.AddressLine1,
      addressLine2: consumer.AddressLine2,
      addressLine3: consumer.AddressLine3,
      pinCode: consumer.PinCode,
      taluka: consumer.Taluka,

      // Contact
      mobileNo: consumer.MobileNo,
      residencePhoneNo: consumer.ResidencePhoneNo,
      officePhoneNo: consumer.OfficePhoneNo,
      email: consumer.Email,

      // Cylinder & Package
      packageCode: consumer.PackageCode,
      packageCodeDescription: consumer.PackageCodeDescription,
      cylinderQuantity: consumer.CylinderHoldingQuantity,
      cylinderDepositAmount: consumer.CylinderDepositAmount ? Number(consumer.CylinderDepositAmount) : null,
      additionalCylinderQty: consumer.AdditionalCylinderQty,

      // Regulator
      regulatorCode: consumer.RegulatorCode,
      regulatorCodeDescription: consumer.RegulatorCodeDescription,
      regulatorQuantity: consumer.RegulatorHoldingQuantity,
      regulatorDepositAmount: consumer.RegulatorDepositAmount ? Number(consumer.RegulatorDepositAmount) : null,

      // Connection
      typeOfConnection: consumer.TypeCode,
      natureOfConnection: consumer.NatureCode,

      // Financial
      depositAmount: consumer.DepositAmount ? Number(consumer.DepositAmount) : null,
      avgMonthlyConsumption: consumer.AvgMonthlyConsumption,
      discountPercentage: consumer.DiscPer ? Number(consumer.DiscPer) : null,
      discountAmount: consumer.Disc ? Number(consumer.Disc) : null,

      // EKYC
      ekycFlag: consumer.EKYCFlag,
      ekycDate: consumer.EKYCDate,

      // Tax
      gstNumber: consumer.GSTNumber,
      vattin: consumer.VATTIN,
      cstNo: consumer.CSTNo,
      licenceNo: consumer.LicenceNo,

      consumerGroup: consumer.ConsumerGroup,
      consType: consumer.ConsType,
      statusCode: consumer.StatusCode,
      isActive: consumer.ActiveFlag === 'Y',

      createdAt: consumer.createddate,
      createdBy: consumer.createdid,
      lastModifiedAt: consumer.updateddate,
      lastModifiedBy: consumer.updatedid
    }
  }
}
