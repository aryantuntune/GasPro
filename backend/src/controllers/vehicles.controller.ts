import { Request, Response, NextFunction } from 'express'
import { VehiclesPrismaService } from '../services/vehicles-prisma.service'
import { createVehicleSchema, updateVehicleSchema } from '../schemas/validation'

const service = new VehiclesPrismaService()

export class VehiclesController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const data = createVehicleSchema.parse(req.body)
      const id = await service.createVehicle(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getVehicles(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, vehicleId } = req.params
      const user = (req as any).user
      const updates = updateVehicleSchema.parse(req.body)
      await service.updateVehicle(companyId, user.userId, vehicleId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, vehicleId } = req.params
      const user = (req as any).user
      await service.deleteVehicle(companyId, user.userId, vehicleId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
