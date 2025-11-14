import { Request, Response, NextFunction } from 'express'
import { StockItemsPrismaService } from '../services/stockItems-prisma.service'
import { createStockItemSchema, updateStockItemSchema } from '../schemas/validation'

const service = new StockItemsPrismaService()

export class StockItemsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user

      // Validate companyId is numeric only
      if (!/^\d+$/.test(companyId)) {
        throw new Error('Company ID must be numeric')
      }

      const data = createStockItemSchema.parse(req.body)
      const id = await service.createStockItem(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      console.log('📦 LIST PRODUCTS - User object:', user)
      const { companyCode, branchCode } = user
      console.log(`📦 Fetching products for Company: ${companyCode}, Branch: ${branchCode}`)
      const items = await service.getStockItems(companyCode, branchCode)
      console.log(`📦 Found ${items.length} products`)
      res.status(200).json({ success: true, data: items })
    } catch (err) {
      console.error('❌ Error listing products:', err)
      next(err)
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, stockItemId } = req.params
      const user = (req as any).user
      const updates = updateStockItemSchema.parse(req.body)
      await service.updateStockItem(companyId, user.userId, stockItemId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, stockItemId } = req.params
      const user = (req as any).user
      await service.deleteStockItem(companyId, user.userId, stockItemId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
