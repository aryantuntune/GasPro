import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { DeliveryMenController } from '../controllers/deliveryMen.controller'

const router = Router()
const controller = new DeliveryMenController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/delivery-men', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/delivery-men', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/delivery-men/:deliveryManId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/delivery-men/:deliveryManId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
