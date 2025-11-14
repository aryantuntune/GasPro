import { Request, Response, NextFunction } from 'express'
import prisma from '../config/prisma'

export class ProductCategoriesController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await prisma.aPP_MAST_ProductCategories.findMany({
        where: {
          ActiveFlag: 'Y'
        },
        orderBy: {
          ProductCategoryName: 'asc'
        }
      })
      res.status(200).json({ success: true, data: categories })
    } catch (err) {
      next(err)
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id)
      const category = await prisma.aPP_MAST_ProductCategories.findUnique({
        where: { ProductCategoryID: id }
      })
      if (!category) {
        res.status(404).json({ success: false, message: 'Category not found' })
        return
      }
      res.status(200).json({ success: true, data: category })
    } catch (err) {
      next(err)
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { productCategoryName } = req.body
      if (!productCategoryName) {
        res.status(400).json({ success: false, message: 'Category name is required' })
        return
      }

      // Get the next ID
      const maxCategory = await prisma.aPP_MAST_ProductCategories.findFirst({
        orderBy: { ProductCategoryID: 'desc' }
      })
      const nextId = (maxCategory?.ProductCategoryID || 0) + 1

      const category = await prisma.aPP_MAST_ProductCategories.create({
        data: {
          ProductCategoryID: nextId,
          ProductCategoryName: productCategoryName,
          ActiveFlag: 'Y',
          createdid: req.body.userId || 'admin',
          createddate: new Date(),
          updatedid: req.body.userId || 'admin',
          updateddate: new Date()
        }
      })
      res.status(201).json({ success: true, data: category })
    } catch (err) {
      next(err)
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id)
      const { productCategoryName, activeFlag } = req.body

      const existing = await prisma.aPP_MAST_ProductCategories.findUnique({
        where: { ProductCategoryID: id }
      })
      if (!existing) {
        res.status(404).json({ success: false, message: 'Category not found' })
        return
      }

      const category = await prisma.aPP_MAST_ProductCategories.update({
        where: { ProductCategoryID: id },
        data: {
          ...(productCategoryName && { ProductCategoryName: productCategoryName }),
          ...(activeFlag && { ActiveFlag: activeFlag }),
          updatedid: req.body.userId || 'admin',
          updateddate: new Date()
        }
      })
      res.status(200).json({ success: true, data: category })
    } catch (err) {
      next(err)
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id)

      // Check if category is in use
      const subCategoriesCount = await prisma.aPP_MAST_ProductSubCategories.count({
        where: { ProductCategoryID: id }
      })
      const productsCount = await prisma.aPP_MAST_Products.count({
        where: { ProductCategoryID: id }
      })

      if (subCategoriesCount > 0 || productsCount > 0) {
        res.status(400).json({
          success: false,
          message: `Cannot delete category. It is used in ${subCategoriesCount} sub-categories and ${productsCount} products. Only superadmin can delete.`,
          inUse: true,
          usageCount: { subCategories: subCategoriesCount, products: productsCount }
        })
        return
      }

      await prisma.aPP_MAST_ProductCategories.delete({
        where: { ProductCategoryID: id }
      })
      res.status(200).json({ success: true, message: 'Category deleted successfully' })
    } catch (err) {
      next(err)
    }
  }

  async forceDelete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id)

      // This should only be called by superadmin (add auth check in route)
      await prisma.aPP_MAST_ProductCategories.delete({
        where: { ProductCategoryID: id }
      })
      res.status(200).json({ success: true, message: 'Category force deleted successfully' })
    } catch (err) {
      next(err)
    }
  }
}