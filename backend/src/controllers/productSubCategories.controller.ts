import { Request, Response, NextFunction } from 'express'
import prisma from '../config/prisma'

export class ProductSubCategoriesController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const subCategories = await prisma.aPP_MAST_ProductSubCategories.findMany({
        where: {
          ActiveFlag: 'Y'
        },
        orderBy: [
          { ProductCategoryID: 'asc' },
          { SubProductCategoryName: 'asc' }
        ]
      })
      res.status(200).json({ success: true, data: subCategories })
    } catch (err) {
      next(err)
    }
  }

  async getByCategoryId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categoryId = parseInt(req.params.categoryId)
      const subCategories = await prisma.aPP_MAST_ProductSubCategories.findMany({
        where: {
          ProductCategoryID: categoryId,
          ActiveFlag: 'Y'
        },
        orderBy: {
          SubProductCategoryName: 'asc'
        }
      })
      res.status(200).json({ success: true, data: subCategories })
    } catch (err) {
      next(err)
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categoryId = parseInt(req.params.categoryId)
      const subCategoryId = parseInt(req.params.subCategoryId)

      const subCategory = await prisma.aPP_MAST_ProductSubCategories.findUnique({
        where: {
          ProductCategoryID_SubProductCategoryID: {
            ProductCategoryID: categoryId,
            SubProductCategoryID: subCategoryId
          }
        }
      })
      if (!subCategory) {
        res.status(404).json({ success: false, message: 'Sub-category not found' })
        return
      }
      res.status(200).json({ success: true, data: subCategory })
    } catch (err) {
      next(err)
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { productCategoryId, subProductCategoryName } = req.body

      if (!productCategoryId || !subProductCategoryName) {
        res.status(400).json({ success: false, message: 'Category ID and sub-category name are required' })
        return
      }

      // Verify category exists
      const category = await prisma.aPP_MAST_ProductCategories.findUnique({
        where: { ProductCategoryID: productCategoryId }
      })
      if (!category) {
        res.status(404).json({ success: false, message: 'Parent category not found' })
        return
      }

      // Get the next sub-category ID for this category
      const maxSubCategory = await prisma.aPP_MAST_ProductSubCategories.findFirst({
        where: { ProductCategoryID: productCategoryId },
        orderBy: { SubProductCategoryID: 'desc' }
      })
      const nextId = (maxSubCategory?.SubProductCategoryID || 0) + 1

      const subCategory = await prisma.aPP_MAST_ProductSubCategories.create({
        data: {
          ProductCategoryID: productCategoryId,
          SubProductCategoryID: nextId,
          SubProductCategoryName: subProductCategoryName,
          ActiveFlag: 'Y',
          createdid: req.body.userId || 'admin',
          createddate: new Date(),
          updatedid: req.body.userId || 'admin',
          updateddate: new Date()
        }
      })
      res.status(201).json({ success: true, data: subCategory })
    } catch (err) {
      next(err)
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categoryId = parseInt(req.params.categoryId)
      const subCategoryId = parseInt(req.params.subCategoryId)
      const { subProductCategoryName, activeFlag } = req.body

      const existing = await prisma.aPP_MAST_ProductSubCategories.findUnique({
        where: {
          ProductCategoryID_SubProductCategoryID: {
            ProductCategoryID: categoryId,
            SubProductCategoryID: subCategoryId
          }
        }
      })
      if (!existing) {
        res.status(404).json({ success: false, message: 'Sub-category not found' })
        return
      }

      const subCategory = await prisma.aPP_MAST_ProductSubCategories.update({
        where: {
          ProductCategoryID_SubProductCategoryID: {
            ProductCategoryID: categoryId,
            SubProductCategoryID: subCategoryId
          }
        },
        data: {
          ...(subProductCategoryName && { SubProductCategoryName: subProductCategoryName }),
          ...(activeFlag && { ActiveFlag: activeFlag }),
          updatedid: req.body.userId || 'admin',
          updateddate: new Date()
        }
      })
      res.status(200).json({ success: true, data: subCategory })
    } catch (err) {
      next(err)
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categoryId = parseInt(req.params.categoryId)
      const subCategoryId = parseInt(req.params.subCategoryId)

      // Check if sub-category is in use
      const productsCount = await prisma.aPP_MAST_Products.count({
        where: {
          ProductCategoryID: categoryId,
          SubProductCategoryID: subCategoryId
        }
      })

      if (productsCount > 0) {
        res.status(400).json({
          success: false,
          message: `Cannot delete sub-category. It is used in ${productsCount} products. Only superadmin can delete.`,
          inUse: true,
          usageCount: { products: productsCount }
        })
        return
      }

      await prisma.aPP_MAST_ProductSubCategories.delete({
        where: {
          ProductCategoryID_SubProductCategoryID: {
            ProductCategoryID: categoryId,
            SubProductCategoryID: subCategoryId
          }
        }
      })
      res.status(200).json({ success: true, message: 'Sub-category deleted successfully' })
    } catch (err) {
      next(err)
    }
  }

  async forceDelete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categoryId = parseInt(req.params.categoryId)
      const subCategoryId = parseInt(req.params.subCategoryId)

      // This should only be called by superadmin (add auth check in route)
      await prisma.aPP_MAST_ProductSubCategories.delete({
        where: {
          ProductCategoryID_SubProductCategoryID: {
            ProductCategoryID: categoryId,
            SubProductCategoryID: subCategoryId
          }
        }
      })
      res.status(200).json({ success: true, message: 'Sub-category force deleted successfully' })
    } catch (err) {
      next(err)
    }
  }
}