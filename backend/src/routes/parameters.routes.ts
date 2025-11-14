import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { getParameters, updateParameters, performBod, performEod } from '../controllers/parameters.controller'

const router = Router()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.get('/:companyId/parameters', requirePermission('canViewReports'), getParameters)
router.put('/:companyId/parameters', requirePermission('canEditMasters'), updateParameters)
router.post('/:companyId/parameters/bod', requirePermission('canEditMasters'), performBod)
router.post('/:companyId/parameters/eod', requirePermission('canEditMasters'), performEod)

export default router



