import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { VehiclesController } from '../controllers/vehicles.controller'

const router = Router()
const controller = new VehiclesController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/vehicles', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/vehicles', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/vehicles/:vehicleId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/vehicles/:vehicleId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
