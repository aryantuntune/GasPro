import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class GroupsPrismaService {
  private audit = new AuditPrismaService()

  // Default root groups
  private readonly DEFAULT_GROUPS = [
    { code: 1, name: 'Asset', nature: 'Asset' },
    { code: 2, name: 'Liability', nature: 'Liability' },
    { code: 3, name: 'Income', nature: 'Income' },
    { code: 4, name: 'Expense', nature: 'Expense' }
  ]

  // Default subgroups with legacy-compatible codes (100s, 200s, 300s, 400s range)
  // These codes are expected by the system features (Product Master, Reports, etc.)
  private readonly DEFAULT_SUBGROUPS = [
    // Asset subgroups (Parent: 1) - Codes in 100s range
    { code: 101, name: 'Fixed Assets', parentCode: 1, nature: 'Asset' },
    { code: 102, name: 'Current Assets', parentCode: 1, nature: 'Asset' },
    { code: 103, name: 'Investments', parentCode: 1, nature: 'Asset' },
    { code: 104, name: 'Loans & Advances (Assets)', parentCode: 1, nature: 'Asset' },
    { code: 105, name: 'Sundry Debtors', parentCode: 1, nature: 'Asset' },
    { code: 106, name: 'Bank Accounts', parentCode: 1, nature: 'Asset' },
    { code: 107, name: 'Cash-in-Hand', parentCode: 1, nature: 'Asset' },
    { code: 110, name: 'Opening Stock', parentCode: 1, nature: 'Asset' },
    { code: 111, name: 'Closing Stock', parentCode: 1, nature: 'Asset' },

    // Liability subgroups (Parent: 2) - Codes in 200s range
    { code: 202, name: 'Reserves & Surplus', parentCode: 2, nature: 'Liability' },
    { code: 203, name: 'Capital Account', parentCode: 2, nature: 'Liability' },
    { code: 204, name: 'Loans (Liabilities)', parentCode: 2, nature: 'Liability' },
    { code: 205, name: 'Sundry Creditors', parentCode: 2, nature: 'Liability' },
    { code: 206, name: 'Duties & Taxes', parentCode: 2, nature: 'Liability' },
    { code: 207, name: 'Provisions', parentCode: 2, nature: 'Liability' },

    // Income subgroups (Parent: 3) - Codes in 300s range
    { code: 301, name: 'Sales Accounts', parentCode: 3, nature: 'Income' },
    { code: 302, name: 'Direct Income', parentCode: 3, nature: 'Income' },
    { code: 303, name: 'Indirect Income', parentCode: 3, nature: 'Income' },
    { code: 304, name: 'Other Income', parentCode: 3, nature: 'Income' },

    // Expense subgroups (Parent: 4) - Codes in 400s range
    { code: 401, name: 'Purchase Accounts', parentCode: 4, nature: 'Expense' },
    { code: 402, name: 'Direct Expenses', parentCode: 4, nature: 'Expense' },
    { code: 403, name: 'Indirect Expenses', parentCode: 4, nature: 'Expense' },
    { code: 404, name: 'Administrative Expenses', parentCode: 4, nature: 'Expense' },
    { code: 405, name: 'Selling & Distribution', parentCode: 4, nature: 'Expense' }
  ]

  /**
   * Ensure default root groups and subgroups exist
   */
  async ensureDefaultGroups(): Promise<void> {
    // First, clean up old sequential code groups (11-18, 21-26, 31-34, 41-45)
    // These were temporary groups that should not exist
    const oldGroupCodes = [
      11, 12, 13, 14, 15, 16, 17, 18,  // Old Asset codes
      21, 22, 23, 24, 25, 26,          // Old Liability codes
      31, 32, 33, 34,                  // Old Income codes
      41, 42, 43, 44, 45               // Old Expense codes
    ]

    for (const code of oldGroupCodes) {
      try {
        await prisma.Account_MAST_AccountGroups.deleteMany({
          where: {
            AcGrCode: code,
            createdid: 'SYSTEM'  // Only delete system-created groups
          }
        })
      } catch (err) {
        // Ignore errors if group doesn't exist or has dependencies
      }
    }

    // Create root groups first
    for (const defaultGroup of this.DEFAULT_GROUPS) {
      const exists = await prisma.Account_MAST_AccountGroups.findUnique({
        where: { AcGrCode: defaultGroup.code }
      })

      if (!exists) {
        await prisma.Account_MAST_AccountGroups.create({
          data: {
            AcGrCode: defaultGroup.code,
            AcGrName: defaultGroup.name,
            ParAcGrCode: null, // Root level
            OpeningBal: 0,
            ClosingBal: 0,
            SrNo: defaultGroup.code,
            ActiveFlag: 'Y',
            PassBalance: 'Y',
            createdid: 'SYSTEM',
            createddate: new Date(),
            updatedid: 'SYSTEM',
            updateddate: new Date()
          }
        })
      }
    }

    // Create subgroups under root groups
    for (const subgroup of this.DEFAULT_SUBGROUPS) {
      const exists = await prisma.Account_MAST_AccountGroups.findUnique({
        where: { AcGrCode: subgroup.code }
      })

      if (!exists) {
        await prisma.Account_MAST_AccountGroups.create({
          data: {
            AcGrCode: subgroup.code,
            AcGrName: subgroup.name,
            ParAcGrCode: subgroup.parentCode,
            OpeningBal: 0,
            ClosingBal: 0,
            SrNo: subgroup.code,
            ActiveFlag: 'Y',
            PassBalance: 'Y',
            createdid: 'SYSTEM',
            createddate: new Date(),
            updatedid: 'SYSTEM',
            updateddate: new Date()
          }
        })
      }
    }
  }

  async createGroup(
    companyId: string,
    userId: string,
    data: {
      groupName: string
      parentId?: string
      nature?: string
      openingBal?: number
      srNo?: number
      grSrNo?: number
      finalAccCode?: boolean
      passBalance?: boolean
    }
  ): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      // Validate parent group if provided
      if (data.parentId) {
        const parentGroup = await tx.Account_MAST_AccountGroups.findUnique({
          where: { AcGrCode: parseInt(data.parentId) }
        })

        if (!parentGroup) {
          throw createError('Parent group not found', 404)
        }

        // Validate parent group has same nature
        const parentNature = this.inferNature(parentGroup)
        if (parentNature !== data.nature) {
          throw createError(`Parent group must have the same nature (${data.nature})`, 400)
        }
      }

      // Find the next available group code
      const maxGroup = await tx.Account_MAST_AccountGroups.findFirst({
        orderBy: {
          AcGrCode: 'desc'
        }
      })

      const newGroupCode = (maxGroup?.AcGrCode || 0) + 1

      // Auto-generate serial number
      const maxSrNo = await tx.Account_MAST_AccountGroups.findFirst({
        where: { ActiveFlag: 'Y' },
        orderBy: { SrNo: 'desc' }
      })
      const newSrNo = (maxSrNo?.SrNo || 0) + 1

      const group = await tx.Account_MAST_AccountGroups.create({
        data: {
          AcGrCode: newGroupCode,
          AcGrName: data.groupName,
          ParAcGrCode: data.parentId ? parseInt(data.parentId) : null,
          OpeningBal: 0, // Groups don't have opening balance
          ClosingBal: 0,
          SrNo: newSrNo, // Auto-generated serial number
          GrSrNo: null,
          FinalAccCode: null, // System manages this
          PassBalance: 'Y', // Default to yes
          ActiveFlag: 'Y',
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // await this.audit.logCreatePrisma(tx, companyId, userId, 'groups', group.AcGrCode.toString(), group)
      return group.AcGrCode
    })
  }

  async getGroups(): Promise<any[]> {
    // Ensure default groups exist
    await this.ensureDefaultGroups()

    const groups = await prisma.Account_MAST_AccountGroups.findMany({
      where: {
        ActiveFlag: 'Y'
      },
      orderBy: {
        SrNo: 'asc' // Order by serial number for better organization
      }
    })

    return groups.map(group => ({
      id: group.AcGrCode.toString(),
      groupName: group.AcGrName,
      parentId: group.ParAcGrCode?.toString() || null,
      nature: this.inferNature(group),
      openingBal: group.OpeningBal ? parseFloat(group.OpeningBal.toString()) : 0,
      closingBal: group.ClosingBal ? parseFloat(group.ClosingBal.toString()) : 0,
      srNo: group.SrNo,
      grSrNo: group.GrSrNo,
      finalAccCode: group.FinalAccCode === 'Y',
      passBalance: group.PassBalance === 'Y',
      isActive: group.ActiveFlag === 'Y',
      createdAt: group.createddate,
      createdBy: group.createdid,
      lastModifiedAt: group.updateddate,
      lastModifiedBy: group.updatedid
    }))
  }

  async updateGroup(
    companyId: string,
    userId: string,
    groupId: string,
    updates: Partial<{
      groupName: string
      parentId: string
    }>
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingGroup = await tx.Account_MAST_AccountGroups.findUnique({
        where: {
          AcGrCode: parseInt(groupId)
        }
      })

      if (!existingGroup) {
        throw createError('Group not found', 404)
      }

      // Check for circular reference if updating parent
      if (updates.parentId) {
        const parentId = parseInt(updates.parentId)
        const currentId = parseInt(groupId)

        // Check if we're trying to make a group its own parent
        if (parentId === currentId) {
          throw createError('A group cannot be its own parent', 400)
        }

        // Check if the parent is a descendant of this group
        let checkId: number | null = parentId
        while (checkId !== null) {
          if (checkId === currentId) {
            throw createError('Cannot create circular parent-child relationship', 400)
          }
          const parent = await tx.Account_MAST_AccountGroups.findUnique({
            where: { AcGrCode: checkId }
          })
          checkId = parent?.ParAcGrCode || null
        }
      }

      const updatedGroup = await tx.Account_MAST_AccountGroups.update({
        where: {
          AcGrCode: parseInt(groupId)
        },
        data: {
          AcGrName: updates.groupName,
          ParAcGrCode: updates.parentId ? parseInt(updates.parentId) : undefined,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // await this.audit.logUpdatePrisma(tx, companyId, userId, 'groups', groupId, existingGroup, updatedGroup)
    })
  }

  async deleteGroup(companyId: string, userId: string, groupId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingGroup = await tx.Account_MAST_AccountGroups.findUnique({
        where: {
          AcGrCode: parseInt(groupId)
        }
      })

      if (!existingGroup) {
        throw createError('Group not found', 404)
      }

      // Check if group has child groups
      const childGroupCount = await tx.Account_MAST_AccountGroups.count({
        where: {
          ParAcGrCode: parseInt(groupId),
          ActiveFlag: 'Y'
        }
      })

      if (childGroupCount > 0) {
        throw createError('Cannot delete group with child groups', 400)
      }

      // Check if group has ledgers
      const ledgerCount = await tx.Account_MAST_Accounts.count({
        where: {
          AcGrCode: parseInt(groupId)
        }
      })

      if (ledgerCount > 0) {
        throw createError('Cannot delete group with associated ledgers', 400)
      }

      // Soft delete by setting ActiveFlag to 'N'
      await tx.Account_MAST_AccountGroups.update({
        where: {
          AcGrCode: parseInt(groupId)
        },
        data: {
          ActiveFlag: 'N',
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // await this.audit.logDeletePrisma(tx, companyId, userId, 'groups', groupId, existingGroup)
    })
  }

  async getGroupById(groupId: string): Promise<any> {
    const group = await prisma.Account_MAST_AccountGroups.findUnique({
      where: {
        AcGrCode: parseInt(groupId)
      }
    })

    if (!group) {
      throw createError('Group not found', 404)
    }

    return {
      id: group.AcGrCode.toString(),
      groupName: group.AcGrName,
      parentId: group.ParAcGrCode?.toString() || null,
      nature: this.inferNature(group),
      openingBal: group.OpeningBal ? parseFloat(group.OpeningBal.toString()) : 0,
      closingBal: group.ClosingBal ? parseFloat(group.ClosingBal.toString()) : 0,
      srNo: group.SrNo,
      grSrNo: group.GrSrNo,
      finalAccCode: group.FinalAccCode === 'Y',
      passBalance: group.PassBalance === 'Y',
      isActive: group.ActiveFlag === 'Y',
      createdAt: group.createddate,
      createdBy: group.createdid,
      lastModifiedAt: group.updateddate,
      lastModifiedBy: group.updatedid
    }
  }

  private inferNature(group: any): string {
    // This is a placeholder - you may want to implement actual logic
    // based on group names or add a nature column to the database
    const name = (group.AcGrName || '').toLowerCase()
    if (name.includes('asset') || name.includes('cash') || name.includes('bank')) return 'Asset'
    if (name.includes('liability') || name.includes('loan') || name.includes('capital')) return 'Liability'
    if (name.includes('income') || name.includes('revenue') || name.includes('sales')) return 'Income'
    if (name.includes('expense') || name.includes('cost') || name.includes('purchase')) return 'Expense'
    return 'Asset' // default
  }
}
