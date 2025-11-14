import { Request, Response, NextFunction } from 'express'
import { LedgersPrismaService } from '../services/ledgers-prisma.service'
import { createLedgerSchema, updateLedgerSchema } from '../schemas/validation'

const service = new LedgersPrismaService()

export class LedgersController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const data = createLedgerSchema.parse(req.body)
      const id = await service.createLedger(user.companyCode.toString(), user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const ledgers = await service.getLedgers(companyCode, branchCode)
      res.status(200).json({ success: true, data: ledgers })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ledgerId } = req.params
      const user = (req as any).user
      const updates = updateLedgerSchema.parse(req.body)
      await service.updateLedger(user.companyCode.toString(), user.userId, ledgerId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ledgerId } = req.params
      const user = (req as any).user
      await service.deleteLedger(user.companyCode.toString(), user.userId, ledgerId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
