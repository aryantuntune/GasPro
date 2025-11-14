import { PrismaClient } from '../generated/prisma'
import prisma from '../config/prisma'

export interface StaffActionLogData {
  companyCode: number
  branchCode: number
  staffId: number
  actionType: 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'DELETE' | 'VIEW' | 'EXPORT' | 'CUSTOM'
  actionDescription?: string
  actionModule?: string
  actionData?: any
  ipAddress?: string
  userAgent?: string
  performedByUserId?: string
  performedByUserName?: string
  isSuccessful?: boolean
  errorMessage?: string
  duration?: number
}

export class StaffActionLogService {
  /**
   * Log a staff action (can be used within or outside a transaction)
   */
  async logAction(txOrPrisma: any, data: StaffActionLogData): Promise<void> {
    const client = txOrPrisma || prisma

    try {
      await client.aPP_MAST_StaffActionLog.create({
        data: {
          CompanyCode: data.companyCode,
          BranchCode: data.branchCode,
          StaffID: data.staffId,
          ActionType: data.actionType,
          ActionDescription: data.actionDescription,
          ActionModule: data.actionModule,
          ActionData: data.actionData ? JSON.parse(JSON.stringify(data.actionData)) : null,
          IPAddress: data.ipAddress,
          UserAgent: data.userAgent,
          PerformedByUserID: data.performedByUserId,
          PerformedByUserName: data.performedByUserName,
          ActionTimestamp: new Date(),
          IsSuccessful: data.isSuccessful ?? true,
          ErrorMessage: data.errorMessage,
          Duration: data.duration
        }
      })
    } catch (error) {
      // Log error but don't throw - we don't want action logging to break the main operation
      console.error('Failed to log staff action:', error)
    }
  }

  /**
   * Get action logs for a specific staff member
   */
  async getStaffActionLogs(
    companyCode: number,
    branchCode: number,
    staffId: number,
    options?: {
      actionType?: string
      fromDate?: Date
      toDate?: Date
      limit?: number
      offset?: number
    }
  ): Promise<any[]> {
    const where: any = {
      CompanyCode: companyCode,
      BranchCode: branchCode,
      StaffID: staffId
    }

    if (options?.actionType) {
      where.ActionType = options.actionType
    }

    if (options?.fromDate || options?.toDate) {
      where.ActionTimestamp = {}
      if (options.fromDate) {
        where.ActionTimestamp.gte = options.fromDate
      }
      if (options.toDate) {
        where.ActionTimestamp.lte = options.toDate
      }
    }

    const logs = await prisma.aPP_MAST_StaffActionLog.findMany({
      where,
      orderBy: {
        ActionTimestamp: 'desc'
      },
      take: options?.limit || 100,
      skip: options?.offset || 0
    })

    return logs.map(log => ({
      logId: log.LogID.toString(),
      staffId: log.StaffID,
      actionType: log.ActionType,
      actionDescription: log.ActionDescription,
      actionModule: log.ActionModule,
      actionData: log.ActionData,
      ipAddress: log.IPAddress,
      userAgent: log.UserAgent,
      performedBy: {
        userId: log.PerformedByUserID,
        userName: log.PerformedByUserName
      },
      timestamp: log.ActionTimestamp,
      isSuccessful: log.IsSuccessful,
      errorMessage: log.ErrorMessage,
      duration: log.Duration
    }))
  }

  /**
   * Get action logs for all staff members in a company
   */
  async getAllStaffActionLogs(
    companyCode: number,
    branchCode: number,
    options?: {
      actionType?: string
      fromDate?: Date
      toDate?: Date
      limit?: number
      offset?: number
    }
  ): Promise<any[]> {
    const where: any = {
      CompanyCode: companyCode,
      BranchCode: branchCode
    }

    if (options?.actionType) {
      where.ActionType = options.actionType
    }

    if (options?.fromDate || options?.toDate) {
      where.ActionTimestamp = {}
      if (options.fromDate) {
        where.ActionTimestamp.gte = options.fromDate
      }
      if (options.toDate) {
        where.ActionTimestamp.lte = options.toDate
      }
    }

    const logs = await prisma.aPP_MAST_StaffActionLog.findMany({
      where,
      include: {
        staff: {
          select: {
            StaffName: true,
            StaffCode: true,
            Department: true,
            Designation: true
          }
        }
      },
      orderBy: {
        ActionTimestamp: 'desc'
      },
      take: options?.limit || 100,
      skip: options?.offset || 0
    })

    return logs.map(log => ({
      logId: log.LogID.toString(),
      staffId: log.StaffID,
      staffName: log.staff.StaffName,
      staffCode: log.staff.StaffCode,
      department: log.staff.Department,
      designation: log.staff.Designation,
      actionType: log.ActionType,
      actionDescription: log.ActionDescription,
      actionModule: log.ActionModule,
      actionData: log.ActionData,
      ipAddress: log.IPAddress,
      userAgent: log.UserAgent,
      performedBy: {
        userId: log.PerformedByUserID,
        userName: log.PerformedByUserName
      },
      timestamp: log.ActionTimestamp,
      isSuccessful: log.IsSuccessful,
      errorMessage: log.ErrorMessage,
      duration: log.Duration
    }))
  }

  /**
   * Get action summary for a staff member
   */
  async getStaffActionSummary(
    companyCode: number,
    branchCode: number,
    staffId: number,
    fromDate?: Date,
    toDate?: Date
  ): Promise<{
    totalActions: number
    actionsByType: Record<string, number>
    lastAction: Date | null
    successRate: number
  }> {
    const where: any = {
      CompanyCode: companyCode,
      BranchCode: branchCode,
      StaffID: staffId
    }

    if (fromDate || toDate) {
      where.ActionTimestamp = {}
      if (fromDate) {
        where.ActionTimestamp.gte = fromDate
      }
      if (toDate) {
        where.ActionTimestamp.lte = toDate
      }
    }

    const logs = await prisma.aPP_MAST_StaffActionLog.findMany({
      where,
      select: {
        ActionType: true,
        ActionTimestamp: true,
        IsSuccessful: true
      }
    })

    const totalActions = logs.length
    const actionsByType: Record<string, number> = {}
    let lastAction: Date | null = null
    let successfulActions = 0

    logs.forEach(log => {
      // Count by type
      actionsByType[log.ActionType] = (actionsByType[log.ActionType] || 0) + 1

      // Track last action
      if (!lastAction || log.ActionTimestamp > lastAction) {
        lastAction = log.ActionTimestamp
      }

      // Count successful actions
      if (log.IsSuccessful) {
        successfulActions++
      }
    })

    return {
      totalActions,
      actionsByType,
      lastAction,
      successRate: totalActions > 0 ? (successfulActions / totalActions) * 100 : 0
    }
  }

  /**
   * Log a custom action (for flexibility)
   */
  async logCustomAction(
    companyCode: number,
    branchCode: number,
    staffId: number,
    description: string,
    module: string,
    data?: any,
    userId?: string,
    userName?: string,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<void> {
    await this.logAction(prisma, {
      companyCode,
      branchCode,
      staffId,
      actionType: 'CUSTOM',
      actionDescription: description,
      actionModule: module,
      actionData: data,
      performedByUserId: userId,
      performedByUserName: userName,
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
      isSuccessful: true
    })
  }
}
