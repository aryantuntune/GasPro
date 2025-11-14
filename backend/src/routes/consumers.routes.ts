import { Router } from 'express'
import multer from 'multer'
import { authenticateApiToken, requireCompanyAccess, requireOwnerOrPermission } from '../middleware/auth'
import { ConsumersController } from '../controllers/consumers.controller'

const router = Router()
const controller = new ConsumersController()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } }) // 50MB limit

router.use(authenticateApiToken)
router.use('/:companyId', requireCompanyAccess)

// Import endpoints (before CRUD to avoid route conflicts)
router.post('/:companyId/consumers/import/analyze', upload.single('file'), controller.analyzeImportFile.bind(controller))
router.post('/:companyId/consumers/import/preview', upload.single('file'), controller.previewImport.bind(controller))
router.post('/:companyId/consumers/import/execute', upload.single('file'), controller.executeImport.bind(controller))
router.get('/:companyId/consumers/import/status/:jobId', controller.getImportStatus.bind(controller))

// CRUD endpoints
router.post('/:companyId/consumers', controller.create.bind(controller))
router.get('/:companyId/consumers', controller.list.bind(controller))
router.put('/:companyId/consumers/:consumerId', controller.update.bind(controller))
router.delete('/:companyId/consumers/:consumerId', controller.remove.bind(controller))

// Dev/admin-only: bulk delete all consumers for a company
router.delete('/:companyId/consumers', requireOwnerOrPermission('canDeleteMasters'), controller.removeAll.bind(controller))

export default router
