import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { AreasController } from '../controllers/areas.controller'

const router = Router()
const controller = new AreasController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/areas', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/areas', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/areas/:areaId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/areas/:areaId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
