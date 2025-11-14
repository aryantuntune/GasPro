import { Request, Response, NextFunction } from 'express'
import { StaffPrismaService } from '../services/staff-prisma.service'
import { StaffActionLogService } from '../services/staff-action-log.service'
import { StaffUserManagementService } from '../services/staff-user-management.service'
import { createStaffSchema, updateStaffSchema, createStaffWithUserSchema, updateStaffRoleSchema } from '../schemas/validation'
import { z } from 'zod'

const service = new StaffPrismaService()
const actionLogService = new StaffActionLogService()
const userManagementService = new StaffUserManagementService()

export class StaffController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user

      const data = createStaffSchema.parse(req.body)

      const metadata = {
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent')
      }

      const id = await service.createStaff(companyId, user.userId, data, metadata)

      res.status(201).json({
        success: true,
        data: { id }
      })
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.errors
        })
      } else {
        next(error)
      }
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const companyCode = parseInt(companyId)

      const staff = await service.getStaff(companyCode, 1)

      res.json({
        success: true,
        data: staff
      })
    } catch (error) {
      next(error)
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, staffId } = req.params
      const user = (req as any).user

      const updates = updateStaffSchema.parse(req.body)

      const metadata = {
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent')
      }

      await service.updateStaff(companyId, user.userId, staffId, updates, metadata)

      res.json({
        success: true,
        message: 'Staff member updated successfully'
      })
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.errors
        })
      } else {
        next(error)
      }
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, staffId } = req.params
      const user = (req as any).user

      const metadata = {
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent')
      }

      await service.deleteStaff(companyId, user.userId, staffId, metadata)

      res.json({
        success: true,
        message: 'Staff member deleted successfully'
      })
    } catch (error) {
      next(error)
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, staffId } = req.params

      const staff = await service.getStaffById(companyId, staffId)

      res.json({
        success: true,
        data: staff
      })
    } catch (error) {
      next(error)
    }
  }

  // Action Log Endpoints

  async getActionLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, staffId } = req.params
      const { actionType, fromDate, toDate, limit, offset } = req.query

      const options: any = {}

      if (actionType) options.actionType = actionType as string
      if (fromDate) options.fromDate = new Date(fromDate as string)
      if (toDate) options.toDate = new Date(toDate as string)
      if (limit) options.limit = parseInt(limit as string)
      if (offset) options.offset = parseInt(offset as string)

      const logs = await actionLogService.getStaffActionLogs(
        parseInt(companyId),
        1,
        parseInt(staffId),
        options
      )

      res.json({
        success: true,
        data: logs
      })
    } catch (error) {
      next(error)
    }
  }

  async getAllActionLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const { actionType, fromDate, toDate, limit, offset } = req.query

      const options: any = {}

      if (actionType) options.actionType = actionType as string
      if (fromDate) options.fromDate = new Date(fromDate as string)
      if (toDate) options.toDate = new Date(toDate as string)
      if (limit) options.limit = parseInt(limit as string)
      if (offset) options.offset = parseInt(offset as string)

      const logs = await actionLogService.getAllStaffActionLogs(
        parseInt(companyId),
        1,
        options
      )

      res.json({
        success: true,
        data: logs
      })
    } catch (error) {
      next(error)
    }
  }

  async getActionSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, staffId } = req.params
      const { fromDate, toDate } = req.query

      const summary = await actionLogService.getStaffActionSummary(
        parseInt(companyId),
        1,
        parseInt(staffId),
        fromDate ? new Date(fromDate as string) : undefined,
        toDate ? new Date(toDate as string) : undefined
      )

      res.json({
        success: true,
        data: summary
      })
    } catch (error) {
      next(error)
    }
  }

  async logCustomAction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, staffId } = req.params
      const user = (req as any).user
      const { description, module, data } = req.body

      const metadata = {
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent')
      }

      await actionLogService.logCustomAction(
        parseInt(companyId),
        1,
        parseInt(staffId),
        description,
        module,
        data,
        user.userId,
        user.userName,
        metadata
      )

      res.json({
        success: true,
        message: 'Action logged successfully'
      })
    } catch (error) {
      next(error)
    }
  }

  // User Management Endpoints

  async createStaffWithUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user

      const validatedData = createStaffWithUserSchema.parse(req.body)

      const metadata = {
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent')
      }

      const result = await userManagementService.createStaffWithUser(
        parseInt(companyId),
        1,
        user.userId,
        validatedData as any,
        metadata
      )

      res.status(201).json({
        success: true,
        data: result,
        message: 'Staff member and user account created successfully'
      })
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.errors
        })
      } else {
        next(error)
      }
    }
  }

  async listStaffWithUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params

      const staff = await userManagementService.getStaffWithUsers(
        parseInt(companyId),
        1
      )

      res.json({
        success: true,
        data: staff
      })
    } catch (error) {
      next(error)
    }
  }

  async updateStaffRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, staffId } = req.params
      const user = (req as any).user

      const validatedRoleData = updateStaffRoleSchema.parse(req.body)

      const metadata = {
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent')
      }

      await userManagementService.updateStaffRole(
        parseInt(companyId),
        1,
        parseInt(staffId),
        user.userId,
        validatedRoleData as any,
        metadata
      )

      res.json({
        success: true,
        message: 'Staff role updated successfully'
      })
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.errors
        })
      } else {
        next(error)
      }
    }
  }

  async getUserGroups(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const groups = await userManagementService.getUserGroups()

      res.json({
        success: true,
        data: groups
      })
    } catch (error) {
      next(error)
    }
  }
}
