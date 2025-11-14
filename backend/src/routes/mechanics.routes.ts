import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { MechanicsController } from '../controllers/mechanics.controller'

const router = Router()
const controller = new MechanicsController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/mechanics', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/mechanics', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/mechanics/:mechanicId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/mechanics/:mechanicId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
