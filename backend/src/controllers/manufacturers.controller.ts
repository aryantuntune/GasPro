import { Request, Response, NextFunction } from 'express'
import { ManufacturersPrismaService } from '../services/manufacturers-prisma.service'
import { createManufacturerSchema, updateManufacturerSchema } from '../schemas/validation'

const service = new ManufacturersPrismaService()

export class ManufacturersController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const data = createManufacturerSchema.parse(req.body)
      const id = await service.createManufacturer(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getManufacturers(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, manufacturerId } = req.params
      const user = (req as any).user
      const updates = updateManufacturerSchema.parse(req.body)
      await service.updateManufacturer(companyId, user.userId, manufacturerId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, manufacturerId } = req.params
      const user = (req as any).user
      await service.deleteManufacturer(companyId, user.userId, manufacturerId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
