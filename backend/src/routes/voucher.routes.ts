import { Router } from 'express';
import { VoucherController } from '../controllers/voucher.controller';
import { authenticateApiToken, requireCompanyAccess, requirePermission } from '../middleware/auth';
import { checkBodStatus } from '../middleware/checkBodStatus'

const router = Router();
const voucherController = new VoucherController();

// All voucher routes require authentication and company access
router.use(authenticateApiToken);
router.use('/:companyId', requireCompanyAccess);

// Voucher management routes
router.post('/:companyId/vouchers', 
  requirePermission('canCreateVouchers'),
  checkBodStatus,
  voucherController.createVoucher.bind(voucherController)
);

router.get('/:companyId/vouchers', 
  requirePermission('canViewReports'), 
  voucherController.getVouchers.bind(voucherController)
);

router.get('/:companyId/vouchers/:voucherId', 
  requirePermission('canViewReports'), 
  voucherController.getVoucherById.bind(voucherController)
);

router.post('/:companyId/vouchers/:voucherId/cancel', 
  requirePermission('canDeleteVouchers'), 
  voucherController.cancelVoucher.bind(voucherController)
);

export default router;
