import { Router } from 'express'
import { StaffController } from '../controllers/staff.controller'
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth'

const router = Router()
const controller = new StaffController()

// Apply authentication to all routes
router.use(authenticateApiToken)

// Apply company access check to all routes with companyId
router.use('/:companyId', requireCompanyAccess)

// Staff CRUD endpoints
router.post('/:companyId/staff', requirePermission('canEditMasters'), controller.create.bind(controller))
router.get('/:companyId/staff', requirePermission('canViewReports'), controller.list.bind(controller))
router.get('/:companyId/staff/:staffId', requirePermission('canViewReports'), controller.getById.bind(controller))
router.put('/:companyId/staff/:staffId', requirePermission('canEditMasters'), controller.update.bind(controller))
router.delete('/:companyId/staff/:staffId', requirePermission('canDeleteMasters'), controller.remove.bind(controller))

// Action Log endpoints
router.get('/:companyId/staff/:staffId/actions', requirePermission('canViewReports'), controller.getActionLogs.bind(controller))
router.get('/:companyId/staff/:staffId/actions/summary', requirePermission('canViewReports'), controller.getActionSummary.bind(controller))
router.get('/:companyId/staff/actions/all', requirePermission('canViewReports'), controller.getAllActionLogs.bind(controller))
router.post('/:companyId/staff/:staffId/actions', requirePermission('canEditMasters'), controller.logCustomAction.bind(controller))

// User Management endpoints
router.post('/:companyId/staff/with-user', requirePermission('canEditMasters'), controller.createStaffWithUser.bind(controller))
router.get('/:companyId/staff/with-users/list', requirePermission('canViewReports'), controller.listStaffWithUsers.bind(controller))
router.put('/:companyId/staff/:staffId/role', requirePermission('canEditMasters'), controller.updateStaffRole.bind(controller))
router.get('/:companyId/staff/user-groups/available', controller.getUserGroups.bind(controller))

export default router
