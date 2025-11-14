import { Request, Response, NextFunction } from 'express'
import prisma from '../config/prisma'
import { createError } from '../middleware/errorHandler'

export class ProductParentsController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productParents = await prisma.aPP_MAST_ProductParent.findMany({
        orderBy: [
          { ProductCategoryID: 'asc' },
          { ProductParentName: 'asc' }
        ]
      })
      res.status(200).json({ success: true, data: productParents })
    } catch (err) {
      next(err)
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { productCategoryId, productParentName } = req.body

      if (!productCategoryId || !productParentName) {
        throw createError('Product Category ID and Product Parent Name are required', 400)
      }

      // Get the next ProductParentID for this category
      const lastProductParent = await prisma.aPP_MAST_ProductParent.findFirst({
        where: { ProductCategoryID: Number(productCategoryId) },
        orderBy: { ProductParentID: 'desc' }
      })

      const nextProductParentID = lastProductParent ? lastProductParent.ProductParentID + 1 : 1

      // Create the new product parent
      const newProductParent = await prisma.aPP_MAST_ProductParent.create({
        data: {
          ProductCategoryID: Number(productCategoryId),
          ProductParentID: nextProductParentID,
          ProductParentName: productParentName.trim()
        }
      })

      res.status(201).json({
        success: true,
        data: newProductParent,
        message: 'Product parent created successfully'
      })
    } catch (err) {
      next(err)
    }
  }
}