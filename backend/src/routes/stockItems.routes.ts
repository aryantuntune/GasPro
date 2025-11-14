import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { StockItemsController } from '../controllers/stockItems.controller'

const router = Router()
const controller = new StockItemsController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

// Multi-tenant routes - companyId must be numeric
router.post('/:companyId/products', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/products', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/products/:stockItemId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/products/:stockItemId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
