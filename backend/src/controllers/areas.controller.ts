import { Request, Response, NextFunction } from 'express'
import { AreasPrismaService } from '../services/areas-prisma.service'
import { createAreaSchema, updateAreaSchema } from '../schemas/validation'

const service = new AreasPrismaService()

export class AreasController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('=== CREATE AREA REQUEST ===')
      console.log('Params:', req.params)
      console.log('Body:', req.body)
      console.log('User:', (req as any).user)

      const { companyId } = req.params
      const user = (req as any).user

      console.log('Parsing request body...')
      const data = createAreaSchema.parse(req.body)
      console.log('Parsed data:', data)

      console.log('Creating area in database...')
      const id = await service.createArea(companyId, user.userId, data as any)
      console.log('Area created successfully with ID:', id)

      res.status(201).json({ success: true, data: { id } })
    } catch (err) {
      console.error('=== ERROR IN CREATE AREA ===')
      console.error('Error:', err)
      console.error('Stack:', (err as any).stack)
      next(err)
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getAreas(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, areaId } = req.params
      const user = (req as any).user
      const updates = updateAreaSchema.parse(req.body)
      await service.updateArea(companyId, user.userId, areaId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, areaId } = req.params
      const user = (req as any).user
      await service.deleteArea(companyId, user.userId, areaId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
