import { Router, Request, Response } from 'express';
import { ParameterMasterService } from '../services/parameter-master-prisma.service';
import { authenticateApiToken } from '../middleware/auth';
import prisma from '../config/prisma';

const router = Router();
const parameterService = new ParameterMasterService();

// Apply authentication middleware to all routes
router.use(authenticateApiToken);

// ============= PARAMETER MASTERS ROUTES =============

/**
 * GET /api/companies/:companyId/parameter-masters
 * Retrieve all parameter masters for a company/branch
 */
router.get(
  '/:companyId/parameter-masters',
  async (req: Request, res: Response) => {
    console.log('📋 GET /parameter-masters - Request received');
    console.log('📋 CompanyId:', req.params.companyId);
    console.log('📋 Query params:', req.query);
    try {
      const companyId = parseInt(req.params.companyId);
      const { branchCode = '0' } = req.query;
      const branch = parseInt(branchCode as string);

      console.log('📋 Fetching parameters for Company:', companyId, 'Branch:', branch);

      const parameters = await parameterService.getParameterMasters(
        companyId,
        branch,
      );

      console.log('📋 Found', parameters.length, 'parameters');

      // Convert BigInt fields to strings and map to PascalCase for frontend
      const serializedParameters = parameters.map((param: any) => ({
        CompanyCode: param.companycode,
        BranchCode: param.branchcode,
        ParameterMasterID: param.parametermasterid?.toString(),
        ParameterCode: param.parametercode,
        ParameterName: param.parametername,
        ParameterDescription: param.parameterdescription,
        Category: param.category,
        BasePrice: param.baseprice,
        DefaultQuantity: param.defaultquantity,
        DisplayOrder: param.displayorder,
        IsActive: param.isactive,
        createdid: param.createdid,
        createddate: param.createddate,
        updatedid: param.updatedid,
        updateddate: param.updateddate,
        app_mast_parametermasteritems: param.app_mast_parametermasteritems?.map((item: any) => ({
          CompanyCode: item.companycode,
          BranchCode: item.branchcode,
          ParameterMasterID: item.parametermasterid?.toString(),
          ParameterItemID: item.parameteritemid?.toString(),
          ProductID: item.productid,
          ItemDescription: item.itemdescription,
          ItemQuantity: item.itemquantity,
          ItemRate: item.itemrate,
          IsIncluded: item.isincluded,
          DisplayOrder: item.displayorder,
          IsActive: item.isactive,
          createdid: item.createdid,
          createddate: item.createddate,
          updatedid: item.updatedid,
          updateddate: item.updateddate,
        })),
      }));

      res.json({
        success: true,
        data: serializedParameters,
        message: `Retrieved ${parameters.length} parameter masters`,
      });
    } catch (error) {
      console.error('❌ Error in GET /parameter-masters:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * GET /api/companies/:companyId/parameter-masters/category/:category
 * Retrieve parameter masters by category
 */
router.get(
  '/:companyId/parameter-masters/category/:category',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const { branchCode = '0' } = req.query;
      const category = req.params.category;
      const branch = parseInt(branchCode as string);

      const parameters = await parameterService.getParameterMastersByCategory(
        companyId,
        branch,
        category,
      );

      res.json({
        success: true,
        data: parameters,
        message: `Retrieved ${parameters.length} parameters for category: ${category}`,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * GET /api/companies/:companyId/parameter-masters/:parameterId
 * Retrieve a specific parameter master with all its items
 */
router.get(
  '/:companyId/parameter-masters/:parameterId',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const { branchCode = '0' } = req.query;
      const branch = parseInt(branchCode as string);

      const parameter = await parameterService.getParameterMasterById(
        companyId,
        branch,
        parameterId,
      );

      if (!parameter) {
        return res.status(404).json({
          success: false,
          error: 'Parameter master not found',
        });
      }

      res.json({
        success: true,
        data: parameter,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * POST /api/companies/:companyId/parameter-masters
 * Create a new parameter master
 */
router.post(
  '/:companyId/parameter-masters',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const { branchCode = '0', userId } = req.query;
      const branch = parseInt(branchCode as string);
      const {
        ParameterCode,
        ParameterName,
        ParameterDescription,
        Category,
        BasePrice,
        DefaultQuantity,
        DisplayOrder,
      } = req.body;

      if (!ParameterCode || !ParameterName) {
        return res.status(400).json({
          success: false,
          error: 'ParameterCode and ParameterName are required',
        });
      }

      const newParameter = await parameterService.createParameterMaster({
        CompanyCode: companyId,
        BranchCode: branch,
        ParameterCode,
        ParameterName,
        ParameterDescription,
        Category,
        BasePrice: BasePrice ? parseFloat(BasePrice) : undefined,
        DefaultQuantity: DefaultQuantity ? parseInt(DefaultQuantity) : 1,
        DisplayOrder: DisplayOrder ? parseInt(DisplayOrder) : undefined,
        createdid: userId as string,
      });

      // Convert BigInt fields to strings and map to PascalCase for frontend
      const serializedParameter = {
        CompanyCode: newParameter.companycode,
        BranchCode: newParameter.branchcode,
        ParameterMasterID: newParameter.parametermasterid?.toString(),
        ParameterCode: newParameter.parametercode,
        ParameterName: newParameter.parametername,
        ParameterDescription: newParameter.parameterdescription,
        Category: newParameter.category,
        BasePrice: newParameter.baseprice,
        DefaultQuantity: newParameter.defaultquantity,
        DisplayOrder: newParameter.displayorder,
        IsActive: newParameter.isactive,
        createdid: newParameter.createdid,
        createddate: newParameter.createddate,
      };

      res.status(201).json({
        success: true,
        data: serializedParameter,
        message: 'Parameter master created successfully',
      });
    } catch (error: any) {
      console.error('❌ Error creating parameter:', error);

      // Check for unique constraint violation
      if (error.code === 'P2002' || error.message?.includes('Unique constraint')) {
        return res.status(400).json({
          success: false,
          error: 'Parameter with this code already exists. Please use a different Parameter Code.',
        });
      }

      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * PUT /api/companies/:companyId/parameter-masters/:parameterId
 * Update a parameter master
 */
router.put(
  '/:companyId/parameter-masters/:parameterId',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const { branchCode = '0', userId } = req.query;
      const branch = parseInt(branchCode as string);

      const updated = await parameterService.updateParameterMaster(
        companyId,
        branch,
        parameterId,
        {
          ...req.body,
          updatedid: userId as string,
        },
      );

      res.json({
        success: true,
        data: updated,
        message: 'Parameter master updated successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * DELETE /api/companies/:companyId/parameter-masters/:parameterId
 * Soft delete a parameter master
 */
router.delete(
  '/:companyId/parameter-masters/:parameterId',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const { branchCode = '0' } = req.query;
      const branch = parseInt(branchCode as string);

      await parameterService.deleteParameterMaster(
        companyId,
        branch,
        parameterId,
      );

      res.json({
        success: true,
        message: 'Parameter master deleted successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

// ============= PARAMETER ITEMS ROUTES =============

/**
 * GET /api/companies/:companyId/parameter-masters/:parameterId/items
 * Retrieve all items for a parameter
 */
router.get(
  '/:companyId/parameter-masters/:parameterId/items',
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const { branchCode = '0' } = req.query;
      const branch = parseInt(branchCode as string);

      const items = await parameterService.getParameterItems(
        companyId,
        branch,
        parameterId,
      );

      // Fetch product details for each item from user's company
      const itemsWithProducts = await Promise.all(
        items.map(async (item: any) => {
          const product = await prisma.aPP_MAST_Products.findUnique({
            where: {
              CompanyCode_BranchCode_ProductID: {
                CompanyCode: user?.companyCode || companyId,
                BranchCode: user?.branchCode || branch,
                ProductID: item.productid,
              },
            },
          });

          return {
            ...item,
            product,
          };
        }),
      );

      // Serialize BigInt fields to strings for JSON response
      const serializedItems = itemsWithProducts.map((item: any) => ({
        CompanyCode: item.companycode,
        BranchCode: item.branchcode,
        ParameterMasterID: item.parametermasterid?.toString(),
        ParameterItemID: item.parameteritemid?.toString(),
        ProductID: item.productid,
        ItemDescription: item.itemdescription,
        ItemQuantity: item.itemquantity,
        ItemRate: item.itemrate,
        IsIncluded: item.isincluded,
        DisplayOrder: item.displayorder,
        ActiveFlag: item.activeflag,
        createdid: item.createdid,
        createddate: item.createddate,
        updatedid: item.updatedid,
        updateddate: item.updateddate,
        // Add product details
        ProductName: item.product?.ProductName,
        Packing: item.product?.Packing,
        UnitOfMeasure: item.product?.UnitOfMeasure,
        ProductCategoryID: item.product?.ProductCategoryID,
        MRP: item.product?.MRP,
        SalesRate: item.product?.SalesRate,
        GSTTax: item.product?.GSTTax,
      }));

      res.json({
        success: true,
        data: serializedItems,
        message: `Retrieved ${items.length} items for parameter`,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * POST /api/companies/:companyId/parameter-masters/:parameterId/items
 * Add a product to a parameter master
 */
router.post(
  '/:companyId/parameter-masters/:parameterId/items',
  async (req: Request, res: Response) => {
    console.log('📦 POST /parameter-masters/:parameterId/items - Request received');
    console.log('📦 Params:', req.params);
    console.log('📦 Query:', req.query);
    console.log('📦 Body:', req.body);
    try {
      const user = (req as any).user;
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const { branchCode = '0', userId } = req.query;
      const branch = parseInt(branchCode as string);
      const {
        ProductID,
        ItemDescription,
        ItemQuantity,
        ItemRate,
        IsIncluded,
        DisplayOrder,
      } = req.body;

      console.log('📦 User from auth:', user);
      console.log('📦 Looking up product in Company:', user?.companyCode || companyId, 'Branch:', user?.branchCode || branch);

      if (!ProductID) {
        return res.status(400).json({
          success: false,
          error: 'ProductID is required',
        });
      }

      const newItem = await parameterService.addParameterItem({
        CompanyCode: companyId,
        BranchCode: branch,
        ParameterMasterID: parameterId,
        ProductID,
        ItemDescription,
        ItemQuantity: ItemQuantity ? parseInt(ItemQuantity) : 1,
        ItemRate: ItemRate ? parseFloat(ItemRate) : undefined,
        IsIncluded: IsIncluded || 'Y',
        DisplayOrder: DisplayOrder ? parseInt(DisplayOrder) : undefined,
        createdid: userId as string,
        // Pass user's company/branch for product lookup
        UserCompanyCode: user?.companyCode || companyId,
        UserBranchCode: user?.branchCode || branch,
      });

      // Serialize BigInt fields to strings for JSON response
      const serializedItem = {
        CompanyCode: newItem.companycode,
        BranchCode: newItem.branchcode,
        ParameterMasterID: newItem.parametermasterid?.toString(),
        ParameterItemID: newItem.parameteritemid?.toString(),
        ProductID: newItem.productid,
        ItemDescription: newItem.itemdescription,
        ItemQuantity: newItem.itemquantity,
        ItemRate: newItem.itemrate,
        IsIncluded: newItem.isincluded,
        DisplayOrder: newItem.displayorder,
        ActiveFlag: newItem.activeflag,
        createdid: newItem.createdid,
        createddate: newItem.createddate,
      };

      res.status(201).json({
        success: true,
        data: serializedItem,
        message: 'Item added to parameter successfully',
      });
    } catch (error) {
      console.error('❌ Error adding parameter item:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * PUT /api/companies/:companyId/parameter-masters/:parameterId/items/:itemId
 * Update a parameter item
 */
router.put(
  '/:companyId/parameter-masters/:parameterId/items/:itemId',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const itemId = BigInt(req.params.itemId);
      const { branchCode = '0', userId } = req.query;
      const branch = parseInt(branchCode as string);

      // Map PascalCase field names from frontend to lowercase for Prisma
      const updateData: any = {
        updatedid: userId as string,
      };

      if (req.body.ItemDescription !== undefined) {
        updateData.itemdescription = req.body.ItemDescription;
      }
      if (req.body.ItemQuantity !== undefined) {
        updateData.itemquantity = req.body.ItemQuantity;
      }
      if (req.body.ItemRate !== undefined) {
        updateData.itemrate = req.body.ItemRate;
      }
      if (req.body.IsIncluded !== undefined) {
        updateData.isincluded = req.body.IsIncluded;
      }
      if (req.body.DisplayOrder !== undefined) {
        updateData.displayorder = req.body.DisplayOrder;
      }

      const updated = await parameterService.updateParameterItem(
        companyId,
        branch,
        parameterId,
        itemId,
        updateData,
      );

      // Serialize BigInt fields to strings for JSON response
      const serializedItem = {
        CompanyCode: updated.companycode,
        BranchCode: updated.branchcode,
        ParameterMasterID: updated.parametermasterid?.toString(),
        ParameterItemID: updated.parameteritemid?.toString(),
        ProductID: updated.productid,
        ItemDescription: updated.itemdescription,
        ItemQuantity: updated.itemquantity,
        ItemRate: updated.itemrate,
        IsIncluded: updated.isincluded,
        DisplayOrder: updated.displayorder,
        ActiveFlag: updated.activeflag,
        createdid: updated.createdid,
        createddate: updated.createddate,
        updatedid: updated.updatedid,
        updateddate: updated.updateddate,
      };

      res.json({
        success: true,
        data: serializedItem,
        message: 'Parameter item updated successfully',
      });
    } catch (error) {
      console.error('❌ Error updating parameter item:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * DELETE /api/companies/:companyId/parameter-masters/:parameterId/items/:itemId
 * Remove an item from parameter master
 */
router.delete(
  '/:companyId/parameter-masters/:parameterId/items/:itemId',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const itemId = BigInt(req.params.itemId);
      const { branchCode = '0' } = req.query;
      const branch = parseInt(branchCode as string);

      await parameterService.deleteParameterItem(
        companyId,
        branch,
        parameterId,
        itemId,
      );

      res.json({
        success: true,
        message: 'Parameter item deleted successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

/**
 * GET /api/companies/:companyId/parameter-masters/:parameterId/bill-items
 * Get all items for bill calculation (only IsIncluded = 'Y')
 */
router.get(
  '/:companyId/parameter-masters/:parameterId/bill-items',
  async (req: Request, res: Response) => {
    try {
      const companyId = parseInt(req.params.companyId);
      const parameterId = BigInt(req.params.parameterId);
      const { branchCode = '0' } = req.query;
      const branch = parseInt(branchCode as string);

      const billItems = await parameterService.getParameterBillItems(
        companyId,
        branch,
        parameterId,
      );

      res.json({
        success: true,
        data: billItems,
        message: 'Retrieved bill items for parameter',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
);

export default router;