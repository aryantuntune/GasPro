import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { GroupsController } from '../controllers/groups.controller'

const router = Router()
const controller = new GroupsController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/groups', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/groups', requirePermission('canViewReports'), controller.list.bind(controller))
router.get('/:companyId/groups/:groupId', requirePermission('canViewReports'), controller.getById.bind(controller))
router.put('/:companyId/groups/:groupId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/groups/:groupId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
