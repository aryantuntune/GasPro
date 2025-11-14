import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { checkBodStatus } from '../middleware/checkBodStatus'
import { createDelivery } from '../controllers/deliveries.controller'

const router = Router()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/deliveries', requirePermission('canCreateDeliveries'), checkBodStatus, createDelivery)

export default router


