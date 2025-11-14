import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { StaffActionLogService } from './staff-action-log.service'
import { createError } from '../middleware/errorHandler'

export class StaffPrismaService {
  private audit = new AuditPrismaService()
  private actionLog = new StaffActionLogService()

  async createStaff(
    companyId: string,
    userId: string,
    data: any,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<number> {
    const startTime = Date.now()

    return await prisma.$transaction(async (tx) => {
      try {
        const staff = await tx.aPP_MAST_Staff.create({
          data: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1, // Default branch
            StaffName: data.staffName,
            StaffCode: data.staffCode,
            Designation: data.designation,
            Department: data.department,
            ContactPerson: data.contactInfo?.contactPerson,
            Phone: data.contactInfo?.phone,
            MobileNumber: data.contactInfo?.mobile,
            Email: data.email || data.contactInfo?.email,
            AddressLine1: data.contactInfo?.addressLine1,
            AddressLine2: data.contactInfo?.addressLine2,
            City: data.contactInfo?.city,
            State: data.contactInfo?.state,
            PinCode: data.contactInfo?.pinCode,
            JoiningDate: data.joiningDate ? new Date(data.joiningDate) : null,
            Salary: data.salary ? parseFloat(data.salary.toString()) : null,
            EmergencyContact: data.emergencyContact,
            Notes: data.notes,
            AccCode: data.accCode ? BigInt(data.accCode) : null,
            AccName: data.accName,
            IsActive: data.isActive ?? true,
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          }
        })

        // Log audit
        await this.audit.logCreatePrisma(tx, companyId, userId, 'staff', staff.StaffID.toString(), staff)

        // Log staff action
        await this.actionLog.logAction(tx, {
          companyCode: parseInt(companyId),
          branchCode: 1,
          staffId: staff.StaffID,
          actionType: 'CREATE',
          actionDescription: `Staff member "${staff.StaffName}" created`,
          actionModule: 'Staff Master',
          actionData: { staffData: data },
          performedByUserId: userId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
          isSuccessful: true,
          duration: Date.now() - startTime
        })

        return staff.StaffID
      } catch (error) {
        // Log failed action
        await this.actionLog.logAction(tx, {
          companyCode: parseInt(companyId),
          branchCode: 1,
          staffId: 0,
          actionType: 'CREATE',
          actionDescription: `Failed to create staff member`,
          actionModule: 'Staff Master',
          performedByUserId: userId,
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

  async getStaff(companyCode: number, branchCode: number): Promise<any[]> {
    const staff = await prisma.aPP_MAST_Staff.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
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
      contactInfo: {
        contactPerson: s.ContactPerson,
        phone: s.Phone,
        mobile: s.MobileNumber,
        email: s.Email,
        addressLine1: s.AddressLine1,
        addressLine2: s.AddressLine2,
        city: s.City,
        state: s.State,
        pinCode: s.PinCode
      },
      joiningDate: s.JoiningDate,
      salary: s.Salary ? parseFloat(s.Salary.toString()) : null,
      emergencyContact: s.EmergencyContact,
      notes: s.Notes,
      accCode: s.AccCode ? s.AccCode.toString() : null,
      accName: s.AccName,
      isActive: s.IsActive,
      createdAt: s.createddate,
      createdBy: s.createdid,
      lastModifiedAt: s.updateddate,
      lastModifiedBy: s.updatedid
    }))
  }

  async updateStaff(
    companyId: string,
    userId: string,
    id: string,
    updates: any,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<void> {
    const startTime = Date.now()

    await prisma.$transaction(async (tx) => {
      try {
        const existingStaff = await tx.aPP_MAST_Staff.findFirst({
          where: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            StaffID: parseInt(id)
          }
        })

        if (!existingStaff) {
          throw createError('Staff member not found', 404)
        }

        const updatedStaff = await tx.aPP_MAST_Staff.update({
          where: {
            CompanyCode_BranchCode_StaffID: {
              CompanyCode: parseInt(companyId),
              BranchCode: 1,
              StaffID: parseInt(id)
            }
          },
          data: {
            StaffName: updates.staffName,
            StaffCode: updates.staffCode,
            Designation: updates.designation,
            Department: updates.department,
            ContactPerson: updates.contactInfo?.contactPerson,
            Phone: updates.contactInfo?.phone,
            MobileNumber: updates.contactInfo?.mobile,
            Email: updates.email || updates.contactInfo?.email,
            AddressLine1: updates.contactInfo?.addressLine1,
            AddressLine2: updates.contactInfo?.addressLine2,
            City: updates.contactInfo?.city,
            State: updates.contactInfo?.state,
            PinCode: updates.contactInfo?.pinCode,
            JoiningDate: updates.joiningDate ? new Date(updates.joiningDate) : null,
            Salary: updates.salary ? parseFloat(updates.salary.toString()) : null,
            EmergencyContact: updates.emergencyContact,
            Notes: updates.notes,
            AccCode: updates.accCode ? BigInt(updates.accCode) : null,
            AccName: updates.accName,
            IsActive: updates.isActive,
            updatedid: userId,
            updateddate: new Date()
          }
        })

        // Log audit
        await this.audit.logUpdatePrisma(tx, companyId, userId, 'staff', id, existingStaff, updatedStaff)

        // Log staff action
        await this.actionLog.logAction(tx, {
          companyCode: parseInt(companyId),
          branchCode: 1,
          staffId: parseInt(id),
          actionType: 'UPDATE',
          actionDescription: `Staff member "${updatedStaff.StaffName}" updated`,
          actionModule: 'Staff Master',
          actionData: {
            before: this.sanitizeStaffForLog(existingStaff),
            after: this.sanitizeStaffForLog(updatedStaff)
          },
          performedByUserId: userId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
          isSuccessful: true,
          duration: Date.now() - startTime
        })
      } catch (error) {
        await this.actionLog.logAction(tx, {
          companyCode: parseInt(companyId),
          branchCode: 1,
          staffId: parseInt(id),
          actionType: 'UPDATE',
          actionDescription: `Failed to update staff member`,
          actionModule: 'Staff Master',
          performedByUserId: userId,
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

  async deleteStaff(
    companyId: string,
    userId: string,
    id: string,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<void> {
    const startTime = Date.now()

    await prisma.$transaction(async (tx) => {
      try {
        const existingStaff = await tx.aPP_MAST_Staff.findFirst({
          where: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            StaffID: parseInt(id)
          }
        })

        if (!existingStaff) {
          throw createError('Staff member not found', 404)
        }

        await tx.aPP_MAST_Staff.delete({
          where: {
            CompanyCode_BranchCode_StaffID: {
              CompanyCode: parseInt(companyId),
              BranchCode: 1,
              StaffID: parseInt(id)
            }
          }
        })

        // Log audit
        await this.audit.logDeletePrisma(tx, companyId, userId, 'staff', id, existingStaff)

        // Log staff action
        await this.actionLog.logAction(tx, {
          companyCode: parseInt(companyId),
          branchCode: 1,
          staffId: parseInt(id),
          actionType: 'DELETE',
          actionDescription: `Staff member "${existingStaff.StaffName}" deleted`,
          actionModule: 'Staff Master',
          actionData: { deletedStaff: this.sanitizeStaffForLog(existingStaff) },
          performedByUserId: userId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
          isSuccessful: true,
          duration: Date.now() - startTime
        })
      } catch (error) {
        await this.actionLog.logAction(tx, {
          companyCode: parseInt(companyId),
          branchCode: 1,
          staffId: parseInt(id),
          actionType: 'DELETE',
          actionDescription: `Failed to delete staff member`,
          actionModule: 'Staff Master',
          performedByUserId: userId,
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

  async getStaffById(companyId: string, id: string): Promise<any> {
    const staff = await prisma.aPP_MAST_Staff.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        BranchCode: 1,
        StaffID: parseInt(id)
      }
    })

    if (!staff) {
      throw createError('Staff member not found', 404)
    }

    return {
      id: staff.StaffID,
      staffName: staff.StaffName,
      staffCode: staff.StaffCode,
      designation: staff.Designation,
      department: staff.Department,
      email: staff.Email,
      contactInfo: {
        contactPerson: staff.ContactPerson,
        phone: staff.Phone,
        mobile: staff.MobileNumber,
        email: staff.Email,
        addressLine1: staff.AddressLine1,
        addressLine2: staff.AddressLine2,
        city: staff.City,
        state: staff.State,
        pinCode: staff.PinCode
      },
      joiningDate: staff.JoiningDate,
      salary: staff.Salary ? parseFloat(staff.Salary.toString()) : null,
      emergencyContact: staff.EmergencyContact,
      notes: staff.Notes,
      accCode: staff.AccCode ? staff.AccCode.toString() : null,
      accName: staff.AccName,
      isActive: staff.IsActive,
      createdAt: staff.createddate,
      createdBy: staff.createdid,
      lastModifiedAt: staff.updateddate,
      lastModifiedBy: staff.updatedid
    }
  }

  private sanitizeStaffForLog(staff: any): any {
    return {
      staffId: staff.StaffID,
      staffName: staff.StaffName,
      staffCode: staff.StaffCode,
      designation: staff.Designation,
      department: staff.Department,
      email: staff.Email,
      phone: staff.Phone,
      mobile: staff.MobileNumber,
      isActive: staff.IsActive
    }
  }
}
