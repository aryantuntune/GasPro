import { Request, Response, NextFunction } from 'express'
import { DeliveryMenPrismaService } from '../services/deliveryMen-prisma.service'
import { createDeliveryManSchema, updateDeliveryManSchema } from '../schemas/validation'

const service = new DeliveryMenPrismaService()

export class DeliveryMenController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const data = createDeliveryManSchema.parse(req.body)
      const id = await service.createDeliveryMan(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getDeliveryMen(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, deliveryManId } = req.params
      const user = (req as any).user
      const updates = updateDeliveryManSchema.parse(req.body)
      await service.updateDeliveryMan(companyId, user.userId, deliveryManId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, deliveryManId } = req.params
      const user = (req as any).user
      await service.deleteDeliveryMan(companyId, user.userId, deliveryManId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
