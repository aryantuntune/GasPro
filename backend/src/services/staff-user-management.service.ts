import prisma from '../config/prisma'
import bcrypt from 'bcrypt'
import { createError } from '../middleware/errorHandler'
import { StaffActionLogService } from './staff-action-log.service'

interface CreateStaffUserData {
  // User account fields
  email: string
  password: string
  phone: string
  groupId: string // GRP001-GRP005

  // Staff profile fields
  staffName: string
  staffCode?: string
  designation?: string
  department?: string
  joiningDate?: Date
  salary?: number
  emergencyContact?: string
  notes?: string

  // Contact info
  addressLine1?: string
  addressLine2?: string
  city?: string
  state?: string
  pinCode?: string
}

interface UpdateStaffRoleData {
  groupId: string
}

export class StaffUserManagementService {
  private actionLog = new StaffActionLogService()

  /**
   * Generate unique UserID for a new user
   */
  private async generateUserId(companyCode: number, branchCode: number): Promise<string> {
    const maxUser = await prisma.sCTK_MAST_Users.findFirst({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        UserID: 'desc'
      }
    })

    if (!maxUser) {
      return 'USR001'
    }

    // Extract number from UserID (e.g., USR001 -> 001)
    const match = maxUser.UserID.match(/\d+$/)
    if (match) {
      const num = parseInt(match[0]) + 1
      return `USR${num.toString().padStart(3, '0')}`
    }

    return 'USR001'
  }

  /**
   * Generate unique StaffCode for a new staff member
   */
  private async generateStaffCode(companyCode: number, branchCode: number): Promise<string> {
    const maxStaff = await prisma.aPP_MAST_Staff.findFirst({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        StaffCode: 'desc'
      }
    })

    if (!maxStaff || !maxStaff.StaffCode) {
      return 'STF001'
    }

    // Extract number from StaffCode (e.g., STF001 -> 001)
    const match = maxStaff.StaffCode.match(/\d+$/)
    if (match) {
      const num = parseInt(match[0]) + 1
      return `STF${num.toString().padStart(3, '0')}`
    }

    return 'STF001'
  }

  /**
   * Validate that Owner role is not already taken
   */
  private async validateOwnerRole(companyCode: number, branchCode: number, groupId: string): Promise<void> {
    if (groupId === 'GRP002') { // Owner role
      const existingOwner = await prisma.sCTK_MAST_Users.findFirst({
        where: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          GroupID: 'GRP002'
        }
      })

      if (existingOwner) {
        throw createError('Only one Owner per company is allowed', 400)
      }
    }
  }

  /**
   * Create a new staff member WITH user account
   */
  async createStaffWithUser(
    companyCode: number,
    branchCode: number,
    performedByUserId: string,
    data: CreateStaffUserData,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<{ userId: string; staffId: number }> {
    const startTime = Date.now()

    return await prisma.$transaction(async (tx) => {
      try {
        // Validate owner role restriction
        await this.validateOwnerRole(companyCode, branchCode, data.groupId)

        // Check if email already exists
        const existingUser = await tx.sCTK_MAST_Users.findFirst({
          where: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            Email: data.email
          }
        })

        if (existingUser) {
          throw createError('Email already registered', 400)
        }

        // Generate UserID and StaffCode
        const userId = await this.generateUserId(companyCode, branchCode)
        const staffCode = data.staffCode || await this.generateStaffCode(companyCode, branchCode)

        // Hash password
        const hashedPassword = await bcrypt.hash(data.password, 10)

        // Create user account
        const user = await tx.sCTK_MAST_Users.create({
          data: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            UserID: userId,
            GroupID: data.groupId,
            Password: hashedPassword,
            Email: data.email,
            MobileNumber: data.phone,
            IsActive: 'Y',
            createdid: performedByUserId,
            createddatetime: new Date(),
            updatedid: performedByUserId,
            updateddatetime: new Date()
          }
        })

        // Create staff profile
        const staff = await tx.aPP_MAST_Staff.create({
          data: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            UserID: userId, // Link to user account
            StaffName: data.staffName,
            StaffCode: staffCode,
            Designation: data.designation,
            Department: data.department,
            Email: data.email,
            MobileNumber: data.phone,
            AddressLine1: data.addressLine1,
            AddressLine2: data.addressLine2,
            City: data.city,
            State: data.state,
            PinCode: data.pinCode,
            JoiningDate: data.joiningDate || new Date(),
            Salary: data.salary ? parseFloat(data.salary.toString()) : null,
            EmergencyContact: data.emergencyContact,
            Notes: data.notes,
            IsActive: true,
            createdid: performedByUserId,
            createddate: new Date(),
            updatedid: performedByUserId,
            updateddate: new Date()
          }
        })

        // Log action
        await this.actionLog.logAction(tx, {
          companyCode,
          branchCode,
          staffId: staff.StaffID,
          actionType: 'CREATE_USER',
          actionDescription: `Staff member "${staff.StaffName}" created with user account ${userId}`,
          actionModule: 'Staff Master - User Management',
          actionData: {
            userId,
            staffId: staff.StaffID,
            groupId: data.groupId,
            email: data.email
          },
          performedByUserId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
          isSuccessful: true,
          duration: Date.now() - startTime
        })

        return {
          userId: user.UserID,
          staffId: staff.StaffID
        }
      } catch (error) {
        await this.actionLog.logAction(tx, {
          companyCode,
          branchCode,
          staffId: 0,
          actionType: 'CREATE_USER',
          actionDescription: 'Failed to create staff member with user account',
          actionModule: 'Staff Master - User Management',
          performedByUserId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
          isSuccessful: false,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime
        })
        throw error
      }
    })
  }

  /**
   * Update staff member's role/group
   */
  async updateStaffRole(
    companyCode: number,
    branchCode: number,
    staffId: number,
    performedByUserId: string,
    roleData: UpdateStaffRoleData,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<void> {
    const startTime = Date.now()

    await prisma.$transaction(async (tx) => {
      try {
        // Get staff with user info
        const staff = await tx.aPP_MAST_Staff.findFirst({
          where: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            StaffID: staffId
          }
        })

        if (!staff) {
          throw createError('Staff member not found', 404)
        }

        if (!staff.UserID) {
          throw createError('Staff member has no associated user account', 400)
        }

        // Validate owner role restriction
        await this.validateOwnerRole(companyCode, branchCode, roleData.groupId)

        // Get old group info
        const oldUser = await tx.sCTK_MAST_Users.findFirst({
          where: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            UserID: staff.UserID
          },
          include: {
            userGroup: true
          }
        })

        // Update user's group
        await tx.sCTK_MAST_Users.update({
          where: {
            CompanyCode_BranchCode_UserID: {
              CompanyCode: companyCode,
              BranchCode: branchCode,
              UserID: staff.UserID
            }
          },
          data: {
            GroupID: roleData.groupId,
            updatedid: performedByUserId,
            updateddatetime: new Date()
          }
        })

        // Get new group info
        const newGroup = await tx.sCTK_MAST_UserGroups.findUnique({
          where: {
            GroupID: roleData.groupId
          }
        })

        // Log action
        await this.actionLog.logAction(tx, {
          companyCode,
          branchCode,
          staffId,
          actionType: 'UPDATE_ROLE',
          actionDescription: `Staff member "${staff.StaffName}" role changed from ${oldUser?.userGroup?.GroupName || 'Unknown'} to ${newGroup?.GroupName || 'Unknown'}`,
          actionModule: 'Staff Master - User Management',
          actionData: {
            staffId,
            userId: staff.UserID,
            oldGroupId: oldUser?.GroupID,
            newGroupId: roleData.groupId,
            oldGroupName: oldUser?.userGroup?.GroupName,
            newGroupName: newGroup?.GroupName
          },
          performedByUserId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
          isSuccessful: true,
          duration: Date.now() - startTime
        })
      } catch (error) {
        await this.actionLog.logAction(tx, {
          companyCode,
          branchCode,
          staffId,
          actionType: 'UPDATE_ROLE',
          actionDescription: 'Failed to update staff role',
          actionModule: 'Staff Master - User Management',
          performedByUserId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
          isSuccessful: false,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime
        })
        throw error
      }
    })
  }

  /**
   * Get all user groups available for assignment
   */
  async getUserGroups(): Promise<any[]> {
    const groups = await prisma.sCTK_MAST_UserGroups.findMany({
      where: {
        ActiveFlag: 'Y',
        GroupID: {
          in: ['GRP002', 'GRP003', 'GRP004', 'GRP005'] // Owner, Manager, Office Staff, Delivery Man
        }
      },
      orderBy: {
        UserMode: 'asc'
      }
    })

    return groups.map(g => ({
      id: g.GroupID,
      name: g.GroupName,
      userMode: g.UserMode
    }))
  }

  /**
   * Get staff with user account details
   */
  async getStaffWithUsers(companyCode: number, branchCode: number): Promise<any[]> {
    const staff = await prisma.aPP_MAST_Staff.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      include: {
        user: {
          include: {
            userGroup: true
          }
        }
      },
      orderBy: {
        StaffName: 'asc'
      }
    })

    return staff.map(s => ({
      id: s.StaffID,
      staffName: s.StaffName,
      staffCode: s.StaffCode,
      designation: s.Designation,
      department: s.Department,
      email: s.Email,
      phone: s.MobileNumber,
      joiningDate: s.JoiningDate,
      salary: s.Salary ? parseFloat(s.Salary.toString()) : null,
      isActive: s.IsActive,
      userId: s.UserID,
      hasUserAccount: !!s.UserID,
      role: s.user?.[0]?.userGroup?.GroupName || null,
      groupId: s.user?.[0]?.GroupID || null,
      userActive: s.user?.[0]?.IsActive === 'Y'
    }))
  }
}
