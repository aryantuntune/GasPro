import { Request, Response, NextFunction } from 'express'
import { MechanicsPrismaService } from '../services/mechanics-prisma.service'
import { createMechanicSchema, updateMechanicSchema } from '../schemas/validation'

const service = new MechanicsPrismaService()

export class MechanicsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const data = createMechanicSchema.parse(req.body)
      const id = await service.createMechanic(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getMechanics(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, mechanicId } = req.params
      const user = (req as any).user
      const updates = updateMechanicSchema.parse(req.body)
      await service.updateMechanic(companyId, user.userId, mechanicId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, mechanicId } = req.params
      const user = (req as any).user
      await service.deleteMechanic(companyId, user.userId, mechanicId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
