import { Router, Request, Response, NextFunction } from 'express'
import { SubscriptionVoucherPrismaService } from '../services/subscription-voucher-prisma.service'
import { SVParametersPrismaService } from '../services/sv-parameters-prisma.service'
import { authenticateToken } from '../middleware/auth'
import { createError } from '../middleware/errorHandler'

const router = Router()
const svService = new SubscriptionVoucherPrismaService()
const paramService = new SVParametersPrismaService()

// ===== SV Parameters Routes =====

/**
 * GET /api/companies/:companyId/sv-parameters/cylinder-types
 * Get all cylinder types with their connection options
 */
router.get(
  '/companies/:companyId/sv-parameters/cylinder-types',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params
      const hierarchy = await paramService.getCylinderTypeHierarchy(
        parseInt(companyId),
        1 // branchCode
      )
      res.json({ success: true, data: hierarchy })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/companies/:companyId/sv-parameters/connection-options/:cylinderTypeId
 * Get connection options for a specific cylinder type
 */
router.get(
  '/companies/:companyId/sv-parameters/connection-options/:cylinderTypeId',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId, cylinderTypeId } = req.params
      const options = await paramService.getConnectionOptions(
        parseInt(companyId),
        1, // branchCode
        cylinderTypeId
      )
      res.json({ success: true, data: options })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/companies/:companyId/sv-parameters/bill-items/:connectionOptionId
 * Get bill items for a connection option
 */
router.get(
  '/companies/:companyId/sv-parameters/bill-items/:connectionOptionId',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId, connectionOptionId } = req.params
      const billItems = await paramService.getBillItemsConfig(
        parseInt(companyId),
        1, // branchCode
        connectionOptionId
      )
      res.json({ success: true, data: billItems })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/companies/:companyId/sv-parameters/initialize
 * Initialize default SV parameters for a company
 */
router.post(
  '/companies/:companyId/sv-parameters/initialize',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params
      const userId = (req as any).user?.userId || 'system'

      await paramService.initializeDefaultParameters(companyId, userId)
      res.json({ success: true, message: 'Default parameters initialized' })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/companies/:companyId/sv-parameters
 * Create a new SV parameter
 */
router.post(
  '/companies/:companyId/sv-parameters',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params
      const userId = (req as any).user?.userId || 'system'

      const parameterId = await paramService.createParameter(companyId, userId, req.body)
      res.status(201).json({ success: true, data: { id: parameterId } })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * PUT /api/companies/:companyId/sv-parameters/:parameterId
 * Update an SV parameter
 */
router.put(
  '/companies/:companyId/sv-parameters/:parameterId',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId, parameterId } = req.params
      const userId = (req as any).user?.userId || 'system'

      await paramService.updateParameter(companyId, userId, parameterId, req.body)
      res.json({ success: true, message: 'Parameter updated' })
    } catch (error) {
      next(error)
    }
  }
)

// ===== Subscription Voucher Routes =====

/**
 * POST /api/companies/:companyId/subscription-vouchers
 * Create a new subscription voucher
 */
router.post(
  '/companies/:companyId/subscription-vouchers',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params
      const userId = (req as any).user?.userId || 'system'

      const svId = await svService.createSV(companyId, userId, req.body)
      res.status(201).json({ success: true, data: { id: svId } })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/companies/:companyId/subscription-vouchers
 * Get all subscription vouchers for a company
 */
router.get(
  '/companies/:companyId/subscription-vouchers',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params
      const svs = await svService.getAllSVs(parseInt(companyId), 1)
      res.json({ success: true, data: svs })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/companies/:companyId/subscription-vouchers/:svId
 * Get a specific subscription voucher
 */
router.get(
  '/companies/:companyId/subscription-vouchers/:svId',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId, svId } = req.params
      const sv = await svService.getSV(companyId, svId)
      res.json({ success: true, data: sv })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/companies/:companyId/subscription-vouchers/:svId/calculate-bill
 * Calculate bill for a connection option
 */
router.post(
  '/companies/:companyId/subscription-vouchers/calculate-bill',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params
      const { connectionOptionId } = req.body

      if (!connectionOptionId) {
        throw createError('connectionOptionId is required', 400)
      }

      const bill = await svService.calculateBill(
        parseInt(companyId),
        1, // branchCode
        connectionOptionId
      )
      res.json({ success: true, data: bill })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/companies/:companyId/subscription-vouchers/:svId/payment
 * Process payment for SV
 */
router.post(
  '/companies/:companyId/subscription-vouchers/:svId/payment',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId, svId } = req.params
      const userId = (req as any).user?.userId || 'system'

      await svService.processPayment(companyId, userId, svId, req.body)
      res.json({ success: true, message: 'Payment processed' })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * POST /api/companies/:companyId/subscription-vouchers/:svId/complete
 * Complete SV and create consumer
 */
router.post(
  '/companies/:companyId/subscription-vouchers/:svId/complete',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId, svId } = req.params
      const userId = (req as any).user?.userId || 'system'
      const { consumerNumber, svNumber, svDate } = req.body

      const consumerId = await svService.completeSV(companyId, userId, svId, {
        consumerNumber,
        svNumber,
        svDate
      })
      res.json({ success: true, data: { consumerId } })
    } catch (error) {
      next(error)
    }
  }
)

export default router
