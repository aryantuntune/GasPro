import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class StockItemsPrismaService {
  private audit = new AuditPrismaService()

  async createStockItem(
    companyId: string,
    userId: string,
    data: {
      productName: string
      packing: number
      unitOfMeasure: string
      productCategoryId: number
      subProductCategoryId: number
      productParentId: number
      openingStock: number
      closingStock: number
      purAccCode: number
      purAccName: string
      salesAccCode: number
      salesAccName: string
      manufacturerId?: number
      purchaseRate?: number
      salesRate?: number
      mrp?: number
      rebet?: number
      gstTax?: number
      tax2?: number
      purchaseDisc?: number
      salesDisc?: number
      productType?: string
      purTaxAccCode?: number
      purTaxAccName?: string
      taxAccCode?: number
      taxAccName?: string
      tallyCode?: string
      systemFlag?: number
      activeFlag?: string
      ncSalesRate?: number
      seprateCompPro?: string
      hsnSac?: string
      taxType?: string
      compThirdPro?: string
    }
  ): Promise<number> {
    const companyCodeNum = parseInt(companyId)
    if (isNaN(companyCodeNum)) {
      throw createError(`Invalid company ID: ${companyId}`, 400)
    }

    return await prisma.$transaction(async (tx) => {
      // Get the next ProductID for this company/branch
      const lastProduct = await tx.aPP_MAST_Products.findFirst({
        where: {
          CompanyCode: companyCodeNum,
          BranchCode: 1
        },
        orderBy: {
          ProductID: 'desc'
        }
      })
      
      const nextProductId = (lastProduct?.ProductID || 0) + 1
      
      const stockItem = await tx.aPP_MAST_Products.create({
        data: {
          CompanyCode: companyCodeNum,
          BranchCode: 1,
          ProductID: nextProductId,
          ProductName: data.productName,
          Packing: data.packing,
          UnitOfMeasure: data.unitOfMeasure,
          ProductCategoryID: data.productCategoryId,
          SubProductCategoryID: data.subProductCategoryId,
          ManufacturerID: data.manufacturerId || null,
          ProductParentID: data.productParentId,
          PurchaseRate: data.purchaseRate || null,
          SalesRate: data.salesRate || null,
          MRP: data.mrp || null,
          Rebet: data.rebet || null,
          GSTTax: data.gstTax || null,
          Tax2: data.tax2 || null,
          PurchaseDisc: data.purchaseDisc || null,
          SalesDisc: data.salesDisc || null,
          OpeningStock: BigInt(data.openingStock),
          ClosingStock: BigInt(data.closingStock),
          ProductType: data.productType || null,
          PurAccCode: BigInt(data.purAccCode),
          PurAccName: data.purAccName,
          SalesAccCode: BigInt(data.salesAccCode),
          SalesAccName: data.salesAccName,
          PurTaxAccCode: data.purTaxAccCode ? BigInt(data.purTaxAccCode) : null,
          PurTaxAccName: data.purTaxAccName || null,
          TaxAccCode: data.taxAccCode ? BigInt(data.taxAccCode) : null,
          TaxAccName: data.taxAccName || null,
          TallyCode: data.tallyCode || null,
          SystemFlag: data.systemFlag || null,
          ActiveFlag: data.activeFlag || 'Y',
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date(),
          NCSalesRate: data.ncSalesRate || null,
          SeprateCompPro: data.seprateCompPro || null,
          HSNSAC: data.hsnSac || null,
          TaxType: data.taxType || null,
          CompThirdPro: data.compThirdPro || null
        }
      })

      await this.audit.logCreatePrisma(tx, companyId, userId, 'stockItems', stockItem.ProductID.toString(), stockItem)
      return stockItem.ProductID
    })
  }

  async getStockItems(companyCode: number, branchCode: number): Promise<any[]> {
    const stockItems = await prisma.aPP_MAST_Products.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode,
        ActiveFlag: 'Y'
      },
      orderBy: {
        ProductName: 'asc'
      }
    })

    return stockItems.map(item => ({
      ProductID: item.ProductID,
      ProductName: item.ProductName,
      Packing: Number(item.Packing),
      UnitOfMeasure: item.UnitOfMeasure,
      ProductCategoryID: item.ProductCategoryID,
      SubProductCategoryID: item.SubProductCategoryID,
      ManufacturerID: item.ManufacturerID,
      ProductParentID: item.ProductParentID,
      PurchaseRate: item.PurchaseRate ? Number(item.PurchaseRate) : null,
      SalesRate: item.SalesRate ? Number(item.SalesRate) : null,
      MRP: item.MRP ? Number(item.MRP) : null,
      Rebet: item.Rebet ? Number(item.Rebet) : null,
      GSTTax: item.GSTTax ? Number(item.GSTTax) : null,
      Tax2: item.Tax2 ? Number(item.Tax2) : null,
      PurchaseDisc: item.PurchaseDisc ? Number(item.PurchaseDisc) : null,
      SalesDisc: item.SalesDisc ? Number(item.SalesDisc) : null,
      OpeningStock: Number(item.OpeningStock),
      ClosingStock: Number(item.ClosingStock),
      ProductType: item.ProductType,
      PurAccCode: Number(item.PurAccCode),
      PurAccName: item.PurAccName,
      SalesAccCode: Number(item.SalesAccCode),
      SalesAccName: item.SalesAccName,
      PurTaxAccCode: item.PurTaxAccCode ? Number(item.PurTaxAccCode) : null,
      PurTaxAccName: item.PurTaxAccName,
      TaxAccCode: item.TaxAccCode ? Number(item.TaxAccCode) : null,
      TaxAccName: item.TaxAccName,
      TallyCode: item.TallyCode,
      SystemFlag: item.SystemFlag,
      ActiveFlag: item.ActiveFlag,
      NCSalesRate: item.NCSalesRate ? Number(item.NCSalesRate) : null,
      SeprateCompPro: item.SeprateCompPro,
      HSNSACCode: item.HSNSAC,
      TaxType: item.TaxType,
      CompThirdPro: item.CompThirdPro
    }))
  }

  async updateStockItem(
    companyId: string,
    userId: string,
    itemId: string,
    updates: Partial<{
      productName: string
      packing: number
      unitOfMeasure: string
      productCategoryId: number
      subProductCategoryId: number
      productParentId: number
      manufacturerId: number
      openingStock: number
      closingStock: number
      purchaseRate: number
      salesRate: number
      mrp: number
      rebet: number
      gstTax: number
      tax2: number
      purchaseDisc: number
      salesDisc: number
      productType: string
      purAccCode: number
      purAccName: string
      salesAccCode: number
      salesAccName: string
      purTaxAccCode: number
      purTaxAccName: string
      taxAccCode: number
      taxAccName: string
      tallyCode: string
      systemFlag: number
      activeFlag: string
      ncSalesRate: number
      seprateCompPro: string
      hsnSac: string
      taxType: string
      compThirdPro: string
    }>
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingItem = await tx.aPP_MAST_Products.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          ProductID: parseInt(itemId)
        }
      })

      if (!existingItem) {
        throw createError('Stock item not found', 404)
      }

      const updatedItem = await tx.aPP_MAST_Products.update({
        where: {
          CompanyCode_BranchCode_ProductID: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            ProductID: parseInt(itemId)
          }
        },
        data: {
          ProductName: updates.productName,
          Packing: updates.packing,
          UnitOfMeasure: updates.unitOfMeasure,
          ProductCategoryID: updates.productCategoryId,
          SubProductCategoryID: updates.subProductCategoryId,
          ManufacturerID: updates.manufacturerId,
          ProductParentID: updates.productParentId,
          OpeningStock: updates.openingStock !== undefined ? BigInt(updates.openingStock) : undefined,
          ClosingStock: updates.closingStock !== undefined ? BigInt(updates.closingStock) : undefined,
          PurchaseRate: updates.purchaseRate,
          SalesRate: updates.salesRate,
          MRP: updates.mrp,
          Rebet: updates.rebet,
          GSTTax: updates.gstTax,
          Tax2: updates.tax2,
          PurchaseDisc: updates.purchaseDisc,
          SalesDisc: updates.salesDisc,
          ProductType: updates.productType,
          PurAccCode: updates.purAccCode ? BigInt(updates.purAccCode) : undefined,
          PurAccName: updates.purAccName,
          SalesAccCode: updates.salesAccCode ? BigInt(updates.salesAccCode) : undefined,
          SalesAccName: updates.salesAccName,
          PurTaxAccCode: updates.purTaxAccCode ? BigInt(updates.purTaxAccCode) : undefined,
          PurTaxAccName: updates.purTaxAccName,
          TaxAccCode: updates.taxAccCode ? BigInt(updates.taxAccCode) : undefined,
          TaxAccName: updates.taxAccName,
          TallyCode: updates.tallyCode,
          SystemFlag: updates.systemFlag,
          ActiveFlag: updates.activeFlag,
          NCSalesRate: updates.ncSalesRate,
          SeprateCompPro: updates.seprateCompPro,
          HSNSAC: updates.hsnSac,
          TaxType: updates.taxType,
          CompThirdPro: updates.compThirdPro,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'stockItems', itemId, existingItem, updatedItem)
    })
  }

  async deleteStockItem(companyId: string, userId: string, itemId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingItem = await tx.aPP_MAST_Products.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          ProductID: parseInt(itemId)
        }
      })

      if (!existingItem) {
        throw createError('Stock item not found', 404)
      }

      await tx.aPP_MAST_Products.update({
        where: {
          CompanyCode_BranchCode_ProductID: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            ProductID: parseInt(itemId)
          }
        },
        data: {
          ActiveFlag: 'N',
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logDeletePrisma(tx, companyId, userId, 'stockItems', itemId, existingItem)
    })
  }

  async getStockItemById(companyId: string, itemId: string): Promise<any> {
    const stockItem = await prisma.aPP_MAST_Products.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        BranchCode: 1,
        ProductID: parseInt(itemId),
        ActiveFlag: 'Y'
      }
    })

    if (!stockItem) {
      throw createError('Stock item not found', 404)
    }

    return {
      id: stockItem.ProductID,
      productName: stockItem.ProductName,
      packing: Number(stockItem.Packing),
      unitOfMeasure: stockItem.UnitOfMeasure,
      productCategoryId: stockItem.ProductCategoryID,
      subProductCategoryId: stockItem.SubProductCategoryID,
      manufacturerId: stockItem.ManufacturerID,
      productParentId: stockItem.ProductParentID,
      purchaseRate: stockItem.PurchaseRate ? Number(stockItem.PurchaseRate) : null,
      salesRate: stockItem.SalesRate ? Number(stockItem.SalesRate) : null,
      mrp: stockItem.MRP ? Number(stockItem.MRP) : null,
      rebet: stockItem.Rebet ? Number(stockItem.Rebet) : null,
      gstTax: stockItem.GSTTax ? Number(stockItem.GSTTax) : null,
      tax2: stockItem.Tax2 ? Number(stockItem.Tax2) : null,
      purchaseDisc: stockItem.PurchaseDisc ? Number(stockItem.PurchaseDisc) : null,
      salesDisc: stockItem.SalesDisc ? Number(stockItem.SalesDisc) : null,
      openingStock: Number(stockItem.OpeningStock),
      closingStock: Number(stockItem.ClosingStock),
      productType: stockItem.ProductType,
      purAccCode: Number(stockItem.PurAccCode),
      purAccName: stockItem.PurAccName,
      salesAccCode: Number(stockItem.SalesAccCode),
      salesAccName: stockItem.SalesAccName,
      purTaxAccCode: stockItem.PurTaxAccCode ? Number(stockItem.PurTaxAccCode) : null,
      purTaxAccName: stockItem.PurTaxAccName,
      taxAccCode: stockItem.TaxAccCode ? Number(stockItem.TaxAccCode) : null,
      taxAccName: stockItem.TaxAccName,
      tallyCode: stockItem.TallyCode,
      systemFlag: stockItem.SystemFlag,
      activeFlag: stockItem.ActiveFlag,
      ncSalesRate: stockItem.NCSalesRate ? Number(stockItem.NCSalesRate) : null,
      seprateCompPro: stockItem.SeprateCompPro,
      hsnSac: stockItem.HSNSAC,
      taxType: stockItem.TaxType,
      compThirdPro: stockItem.CompThirdPro,
      createdAt: stockItem.createddate,
      createdBy: stockItem.createdid,
      lastModifiedAt: stockItem.updateddate,
      lastModifiedBy: stockItem.updatedid
    }
  }
}