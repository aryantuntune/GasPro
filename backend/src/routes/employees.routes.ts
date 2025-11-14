import { Router } from 'express'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'
import { EmployeesController } from '../controllers/employees.controller'

const router = Router()
const controller = new EmployeesController()

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

router.post('/:companyId/employees', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/employees', requirePermission('canViewReports'), controller.list.bind(controller))
router.put('/:companyId/employees/:employeeId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/employees/:employeeId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

export default router
