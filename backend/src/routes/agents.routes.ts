import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { AgentsController } from '../controllers/agents.controller'

const router = Router()
const controller = new AgentsController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/agents', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/agents', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/agents/:agentId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/agents/:agentId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
