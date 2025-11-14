import { Request, Response, NextFunction } from 'express'
import { ParametersPrismaService } from '../services/parameters-prisma.service'
import { createError } from '../middleware/errorHandler'

const service = new ParametersPrismaService()

export async function getParameters(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { companyId } = req.params
    const params = await service.getParameters(companyId)
    res.status(200).json({ success: true, data: params })
  } catch (err) { next(err) }
}

export async function updateParameters(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { companyId } = req.params
    const user = (req as any).user
    await service.updateParameters(companyId, user.userId, req.body)
    res.status(200).json({ success: true })
  } catch (err) { next(err) }
}

export async function performBod(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { companyId } = req.params
    const user = (req as any).user
    // Execute BOD record and update parameter flags for visibility
    const dateStr = (req.body?.date as string | undefined) || new Date().toISOString()
    const date = new Date(dateStr)
    // TODO: Implement BOD execution logic
    await service.updateBodStatus(companyId, user.userId, true)
    res.status(200).json({ success: true })
  } catch (err) { next(err) }
}

export async function performEod(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { companyId } = req.params
    const user = (req as any).user
    const { newDate } = req.body
    const eodDate = newDate ? new Date(newDate) : new Date()
    // TODO: Implement EOD execution logic
    await service.updateEodStatus(companyId, user.userId, true, eodDate)
    res.status(200).json({ success: true })
  } catch (err) { next(err) }
}



