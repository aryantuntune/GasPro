import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

interface SVParameter {
  id: string
  parameterType: string
  parameterCode: string
  parameterName: string
  parentParameterId?: string
  productId?: number
  basePrice?: number
  quantity?: number
  isActive: boolean
  displayOrder?: number
  config?: any
  children?: SVParameter[]
}

export class SVParametersPrismaService {
  private audit = new AuditPrismaService()

  /**
   * Get all SV parameters for a company, optionally filtered by type
   */
  async getParameters(
    companyCode: number,
    branchCode: number,
    parameterType?: string
  ): Promise<SVParameter[]> {
    const params = await prisma.aPP_MAST_SVParameters.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode,
        IsActive: true,
        ...(parameterType && { ParameterType: parameterType })
      },
      orderBy: {
        DisplayOrder: 'asc'
      }
    })

    return params.map(p => ({
      id: p.ParameterID.toString(),
      parameterType: p.ParameterType,
      parameterCode: p.ParameterCode,
      parameterName: p.ParameterName,
      parentParameterId: p.ParentParameterID?.toString(),
      productId: p.ProductID || undefined,
      basePrice: p.BasePrice ? parseFloat(p.BasePrice.toString()) : undefined,
      quantity: p.Quantity || undefined,
      isActive: p.IsActive,
      displayOrder: p.DisplayOrder || undefined,
      config: p.ConfigJSON ? JSON.parse(p.ConfigJSON) : undefined
    }))
  }

  /**
   * Get hierarchical parameter tree for cylinder types
   */
  async getCylinderTypeHierarchy(
    companyCode: number,
    branchCode: number
  ): Promise<SVParameter[]> {
    const allParams = await this.getParameters(companyCode, branchCode)

    // Build hierarchy
    const paramMap = new Map<string, SVParameter>()
    allParams.forEach(p => paramMap.set(p.id, { ...p, children: [] }))

    const roots: SVParameter[] = []
    allParams.forEach(p => {
      const param = paramMap.get(p.id)!
      if (p.parentParameterId) {
        const parent = paramMap.get(p.parentParameterId)
        if (parent) {
          parent.children = parent.children || []
          parent.children.push(param)
        }
      } else if (p.parameterType === 'CYLINDER_TYPE') {
        roots.push(param)
      }
    })

    return roots
  }

  /**
   * Get connection options for a specific cylinder type
   */
  async getConnectionOptions(
    companyCode: number,
    branchCode: number,
    cylinderTypeId: string
  ): Promise<SVParameter[]> {
    const params = await prisma.aPP_MAST_SVParameters.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode,
        ParentParameterID: BigInt(cylinderTypeId),
        ParameterType: 'CONNECTION_OPTION',
        IsActive: true
      },
      orderBy: {
        DisplayOrder: 'asc'
      }
    })

    return params.map(p => ({
      id: p.ParameterID.toString(),
      parameterType: p.ParameterType,
      parameterCode: p.ParameterCode,
      parameterName: p.ParameterName,
      parentParameterId: p.ParentParameterID?.toString(),
      productId: p.ProductID || undefined,
      basePrice: p.BasePrice ? parseFloat(p.BasePrice.toString()) : undefined,
      quantity: p.Quantity || undefined,
      isActive: p.IsActive,
      displayOrder: p.DisplayOrder || undefined,
      config: p.ConfigJSON ? JSON.parse(p.ConfigJSON) : undefined
    }))
  }

  /**
   * Get bill items configuration for a connection option
   */
  async getBillItemsConfig(
    companyCode: number,
    branchCode: number,
    connectionOptionId: string
  ): Promise<SVParameter[]> {
    const params = await prisma.aPP_MAST_SVParameters.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode,
        ParentParameterID: BigInt(connectionOptionId),
        IsActive: true
      },
      orderBy: {
        DisplayOrder: 'asc'
      }
    })

    return params.map(p => ({
      id: p.ParameterID.toString(),
      parameterType: p.ParameterType,
      parameterCode: p.ParameterCode,
      parameterName: p.ParameterName,
      parentParameterId: p.ParentParameterID?.toString(),
      productId: p.ProductID || undefined,
      basePrice: p.BasePrice ? parseFloat(p.BasePrice.toString()) : undefined,
      quantity: p.Quantity || undefined,
      isActive: p.IsActive,
      displayOrder: p.DisplayOrder || undefined,
      config: p.ConfigJSON ? JSON.parse(p.ConfigJSON) : undefined
    }))
  }

  /**
   * Create a new SV parameter
   */
  async createParameter(
    companyId: string,
    userId: string,
    data: {
      parameterType: string
      parameterCode: string
      parameterName: string
      parentParameterId?: string
      productId?: number
      basePrice?: number
      quantity?: number
      displayOrder?: number
      config?: any
    }
  ): Promise<string> {
    return await prisma.$transaction(async (tx) => {
      const companyCode = parseInt(companyId)
      const branchCode = 1

      const param = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: data.parameterType,
          ParameterCode: data.parameterCode,
          ParameterName: data.parameterName,
          ParentParameterID: data.parentParameterId ? BigInt(data.parentParameterId) : null,
          ProductID: data.productId,
          BasePrice: data.basePrice,
          Quantity: data.quantity,
          IsActive: true,
          DisplayOrder: data.displayOrder,
          ConfigJSON: data.config ? JSON.stringify(data.config) : null,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logCreatePrisma(
        tx,
        companyId,
        userId,
        'sv_parameters',
        param.ParameterID.toString(),
        param
      )

      return param.ParameterID.toString()
    })
  }

  /**
   * Update an SV parameter
   */
  async updateParameter(
    companyId: string,
    userId: string,
    parameterId: string,
    updates: Partial<{
      parameterName: string
      basePrice: number
      quantity: number
      displayOrder: number
      isActive: boolean
      config: any
    }>
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const companyCode = parseInt(companyId)
      const branchCode = 1

      const existing = await tx.aPP_MAST_SVParameters.findUnique({
        where: {
          CompanyCode_BranchCode_ParameterID: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterID: BigInt(parameterId)
          }
        }
      })

      if (!existing) {
        throw createError('Parameter not found', 404)
      }

      const updated = await tx.aPP_MAST_SVParameters.update({
        where: {
          CompanyCode_BranchCode_ParameterID: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterID: BigInt(parameterId)
          }
        },
        data: {
          ParameterName: updates.parameterName,
          BasePrice: updates.basePrice,
          Quantity: updates.quantity,
          DisplayOrder: updates.displayOrder,
          IsActive: updates.isActive,
          ConfigJSON: updates.config ? JSON.stringify(updates.config) : undefined,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(
        tx,
        companyId,
        userId,
        'sv_parameters',
        parameterId,
        existing,
        updated
      )
    })
  }

  /**
   * Initialize default SV parameters for a company
   */
  async initializeDefaultParameters(companyId: string, userId: string): Promise<void> {
    const companyCode = parseInt(companyId)
    const branchCode = 1

    // Check if parameters already exist
    const existingCount = await prisma.aPP_MAST_SVParameters.count({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      }
    })

    if (existingCount > 0) {
      return // Already initialized
    }

    await prisma.$transaction(async (tx) => {
      // Create cylinder types
      const kg5 = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: 'CYLINDER_TYPE',
          ParameterCode: '5KG',
          ParameterName: '5 Kg Cylinder',
          IsActive: true,
          DisplayOrder: 1,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      const kg142 = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: 'CYLINDER_TYPE',
          ParameterCode: '14.2KG',
          ParameterName: '14.2 Kg Cylinder',
          IsActive: true,
          DisplayOrder: 2,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      const kg19 = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: 'CYLINDER_TYPE',
          ParameterCode: '19KG',
          ParameterName: '19 Kg Cylinder',
          IsActive: true,
          DisplayOrder: 3,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // Create connection options for 14.2 KG
      const withStoveSingle = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: 'CONNECTION_OPTION',
          ParameterCode: 'WITH_STOVE_SINGLE',
          ParameterName: 'New Connection With Stove, Single Cylinder',
          ParentParameterID: kg142.ParameterID,
          Quantity: 1,
          IsActive: true,
          DisplayOrder: 1,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      const withoutStoveSingle = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: 'CONNECTION_OPTION',
          ParameterCode: 'WITHOUT_STOVE_SINGLE',
          ParameterName: 'New Connection Without Stove, Single Cylinder',
          ParentParameterID: kg142.ParameterID,
          Quantity: 1,
          IsActive: true,
          DisplayOrder: 2,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      const withStoveDBC = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: 'CONNECTION_OPTION',
          ParameterCode: 'WITH_STOVE_DBC',
          ParameterName: 'New Connection With Stove, DBC',
          ParentParameterID: kg142.ParameterID,
          Quantity: 2,
          IsActive: true,
          DisplayOrder: 3,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      const withoutStoveDBC = await tx.aPP_MAST_SVParameters.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ParameterType: 'CONNECTION_OPTION',
          ParameterCode: 'WITHOUT_STOVE_DBC',
          ParameterName: 'New Connection Without Stove, DBC',
          ParentParameterID: kg142.ParameterID,
          Quantity: 2,
          IsActive: true,
          DisplayOrder: 4,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // Create bill items for "With Stove DBC"
      await tx.aPP_MAST_SVParameters.createMany({
        data: [
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'STOVE',
            ParameterName: 'Stove',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 2350,
            Quantity: 1,
            IsActive: true,
            DisplayOrder: 1,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'CYLINDER_DEPOSIT',
            ParameterName: 'Cylinder Deposit',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 1500,
            Quantity: 2,
            IsActive: true,
            DisplayOrder: 2,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'CYLINDER_REFILL',
            ParameterName: 'Cylinder Refill',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 1103,
            Quantity: 2,
            IsActive: true,
            DisplayOrder: 3,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'REGULATOR_DEPOSIT',
            ParameterName: 'Regulator Deposit',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 150,
            Quantity: 1,
            IsActive: true,
            DisplayOrder: 4,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'STAMP_DUTY',
            ParameterName: 'Stamp Duty',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 10,
            Quantity: 1,
            IsActive: true,
            DisplayOrder: 5,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'RUBBER_TUBE',
            ParameterName: 'Rubber Tube',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 50,
            Quantity: 1,
            IsActive: true,
            DisplayOrder: 6,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'INSTALLATION_CHARGES',
            ParameterName: 'Installation Charges',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 200,
            Quantity: 1,
            IsActive: true,
            DisplayOrder: 7,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'LIGHTER',
            ParameterName: 'Lighter',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 15,
            Quantity: 1,
            IsActive: true,
            DisplayOrder: 8,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          },
          {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            ParameterType: 'BILL_ITEM',
            ParameterCode: 'DGCC_BOOK',
            ParameterName: 'DGCC Book',
            ParentParameterID: withStoveDBC.ParameterID,
            BasePrice: 25,
            Quantity: 1,
            IsActive: true,
            DisplayOrder: 9,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          }
        ]
      })
    })
  }
}
