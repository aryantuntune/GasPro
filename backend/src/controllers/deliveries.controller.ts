import { Request, Response, NextFunction } from 'express'
import { DeliveriesPrismaService } from '../services/deliveries-prisma.service'

const service = new DeliveriesPrismaService()

export async function createDelivery(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { companyId } = req.params
    const user = (req as any).user as { userId?: string }
    const id = await service.createDelivery(companyId, user.userId || 'api-user', {
      date: new Date(req.body.date ?? new Date().toISOString()),
      deliveryManId: req.body.deliveryManId,
      vehicleId: req.body.vehicleId,
      consumerId: req.body.consumerId,
      items: req.body.items || [],
      charges: req.body.charges || {},
      cashCollected: req.body.cashCollected || 0,
      paymentMode: req.body.paymentMode || 'Cash'
    })
    res.status(201).json({ success: true, data: { id } })
  } catch (err) { next(err) }
}


