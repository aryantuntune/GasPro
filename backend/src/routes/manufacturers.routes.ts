import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { ManufacturersController } from '../controllers/manufacturers.controller'

const router = Router()
const controller = new ManufacturersController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/manufacturers', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/manufacturers', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/manufacturers/:manufacturerId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/manufacturers/:manufacturerId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
