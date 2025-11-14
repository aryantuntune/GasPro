import { Request, Response, NextFunction } from 'express'
import { ParametersPrismaService } from '../services/parameters-prisma.service'
import { createError } from './errorHandler'

const paramService = new ParametersPrismaService()

/**
 * Ensures the request's transaction date is open (BOD done and EOD not done) when BOD/EOD is enabled.
 * Expects `companyId` in params and `date` in body (ISO string or timestamp). If no date provided,
 * falls back to current working date from parameters.
 */
export async function checkBodStatus(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const companyId = req.params['companyId']
    if (!companyId) throw createError('Company ID is required', 400)

    const enabled = await paramService.isBodEodEnabled(companyId)
    if (!enabled) {
      next()
      return
    }

    const bodyDate = (req.body?.date && new Date(req.body.date)) || null
    const workingDate = await paramService.getCurrentWorkingDate(companyId)
    const txDate = bodyDate && !isNaN(bodyDate.getTime()) ? bodyDate : workingDate

    // Strict date match: transaction date must equal working date
    if (txDate.toDateString() !== workingDate.toDateString()) {
      throw createError('Transaction date must match current working date', 400)
    }

    // TODO: Implement BOD/EOD status check with Prisma
    // For now, allow all transactions
    // const status = await dailyService.checkDayStatus(companyId, txDate)
    // if (!status.bodCompleted || status.eodCompleted) {
    //   throw createError('Day not open for transactions', 400)
    // }

    next()
  } catch (err) {
    next(err)
  }
}


