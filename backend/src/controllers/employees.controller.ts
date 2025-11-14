import { Request, Response, NextFunction } from 'express'
import { EmployeesPrismaService } from '../services/employees-prisma.service'
import { createEmployeeSchema, updateEmployeeSchema } from '../schemas/validation'

const service = new EmployeesPrismaService()

export class EmployeesController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const data = createEmployeeSchema.parse(req.body)
      const id = await service.createEmployee(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getEmployees(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, employeeId } = req.params
      const user = (req as any).user
      const updates = updateEmployeeSchema.parse(req.body)
      await service.updateEmployee(companyId, user.userId, employeeId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, employeeId } = req.params
      const user = (req as any).user
      await service.deleteEmployee(companyId, user.userId, employeeId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
