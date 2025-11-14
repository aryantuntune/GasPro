import { Router, Request, Response, NextFunction } from 'express'
import { authenticateToken } from '../middleware/auth'
import { ProductCategoriesController } from '../controllers/productCategories.controller'
import { ProductSubCategoriesController } from '../controllers/productSubCategories.controller'
import { ProductParentsController } from '../controllers/productParents.controller'
import { AccountsController } from '../controllers/accounts.controller'
import prisma from '../config/prisma'

const router = Router()
const productCategoriesController = new ProductCategoriesController()
const productSubCategoriesController = new ProductSubCategoriesController()
const productParentsController = new ProductParentsController()
const accountsController = new AccountsController()

// Product Categories
router.get('/productCategories', authenticateToken, productCategoriesController.list)
router.get('/productCategories/:id', authenticateToken, productCategoriesController.getById)
router.post('/productCategories', authenticateToken, productCategoriesController.create)
router.put('/productCategories/:id', authenticateToken, productCategoriesController.update)
router.delete('/productCategories/:id', authenticateToken, productCategoriesController.delete)
router.delete('/productCategories/:id/force', authenticateToken, productCategoriesController.forceDelete)

// Product Sub Categories
router.get('/productSubCategories', authenticateToken, productSubCategoriesController.list)
router.get('/productSubCategories/category/:categoryId', authenticateToken, productSubCategoriesController.getByCategoryId)
router.get('/productSubCategories/:categoryId/:subCategoryId', authenticateToken, productSubCategoriesController.getById)
router.post('/productSubCategories', authenticateToken, productSubCategoriesController.create)
router.put('/productSubCategories/:categoryId/:subCategoryId', authenticateToken, productSubCategoriesController.update)
router.delete('/productSubCategories/:categoryId/:subCategoryId', authenticateToken, productSubCategoriesController.delete)
router.delete('/productSubCategories/:categoryId/:subCategoryId/force', authenticateToken, productSubCategoriesController.forceDelete)

// Product Parents
router.get('/productParents', authenticateToken, productParentsController.list)
router.post('/productParents', authenticateToken, productParentsController.create)

// Accounts
router.get('/accounts', authenticateToken, accountsController.list)

// ===== Masters for SV Integration =====

/**
 * GET /api/v1/companies/:companyId/masters/staff
 * Get all active staff members for dropdown
 */
router.get(
  '/companies/:companyId/masters/staff',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params

      const staff = await prisma.aPP_MAST_Staff.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          IsActive: true
        },
        select: {
          StaffID: true,
          StaffName: true,
          StaffCode: true,
          Designation: true
        },
        orderBy: {
          StaffName: 'asc'
        }
      })

      const formattedStaff = staff.map(s => ({
        id: s.StaffID,
        name: s.StaffName,
        code: s.StaffCode,
        designation: s.Designation
      }))

      res.json({ success: true, data: formattedStaff })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/v1/companies/:companyId/masters/bank-accounts
 * Get all active bank accounts for dropdown
 */
router.get(
  '/companies/:companyId/masters/bank-accounts',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params

      const banks = await prisma.aPP_MAST_BankAccounts.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          IsActive: true
        },
        select: {
          BankAccountID: true,
          BankName: true,
          AccountNumber: true,
          AccountHolderName: true,
          IFSCCode: true,
          BranchName: true
        },
        orderBy: {
          BankName: 'asc'
        }
      })

      const formattedBanks = banks.map(b => ({
        id: b.BankAccountID.toString(),
        bankName: b.BankName,
        accountNumber: b.AccountNumber,
        accountHolderName: b.AccountHolderName,
        ifscCode: b.IFSCCode,
        branchName: b.BranchName
      }))

      res.json({ success: true, data: formattedBanks })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * GET /api/v1/companies/:companyId/masters/areas
 * Get all active areas for dropdown
 */
router.get(
  '/companies/:companyId/masters/areas',
  authenticateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyId } = req.params

      const areas = await prisma.aPP_MAST_Areas.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          ActiveFlag: 'Y'
        },
        select: {
          AreaID: true,
          AreaName: true,
          DeliveryCharge: true,
          CoolieCharge: true
        },
        orderBy: {
          AreaName: 'asc'
        }
      })

      const formattedAreas = areas.map(a => ({
        id: a.AreaID.toString(),
        name: a.AreaName,
        deliveryCharge: a.DeliveryCharge ? parseFloat(a.DeliveryCharge.toString()) : 0,
        coolieCharge: a.CoolieCharge ? parseFloat(a.CoolieCharge.toString()) : 0
      }))

      res.json({ success: true, data: formattedAreas })
    } catch (error) {
      next(error)
    }
  }
)

export default router