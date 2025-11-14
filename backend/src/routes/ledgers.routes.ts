import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { LedgersController } from '../controllers/ledgers.controller'

const router = Router()
const controller = new LedgersController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/ledgers', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/ledgers', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/ledgers/:ledgerId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/ledgers/:ledgerId', requirePermission('canEditMasters'), controller.remove.bind(controller))

export default router
