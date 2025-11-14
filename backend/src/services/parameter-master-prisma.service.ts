import prisma from '../config/prisma';
import { app_mast_parametermasters, app_mast_parametermasteritems } from '../generated/prisma';

export class ParameterMasterService {

  // ============= PARAMETER MASTERS CRUD =============

  async createParameterMaster(data: {
    CompanyCode: number;
    BranchCode: number;
    ParameterCode: string;
    ParameterName: string;
    ParameterDescription?: string;
    Category?: string;
    BasePrice?: number;
    DefaultQuantity?: number;
    DisplayOrder?: number;
    createdid?: string;
  }): Promise<app_mast_parametermasters> {
    return prisma.app_mast_parametermasters.create({
      data: {
        companycode: data.CompanyCode,
        branchcode: data.BranchCode,
        parametercode: data.ParameterCode,
        parametername: data.ParameterName,
        parameterdescription: data.ParameterDescription,
        category: data.Category,
        baseprice: data.BasePrice,
        defaultquantity: data.DefaultQuantity,
        displayorder: data.DisplayOrder,
        activeflag: 'Y',
        createdid: data.createdid,
      },
    });
  }

  async getParameterMasters(companyCode: number, branchCode: number) {
    return prisma.app_mast_parametermasters.findMany({
      where: {
        companycode: companyCode,
        branchcode: branchCode,
        activeflag: 'Y',
      },
      include: {
        app_mast_parametermasteritems: {
          where: { activeflag: 'Y' },
          orderBy: { displayorder: 'asc' },
        },
      },
      orderBy: { displayorder: 'asc' },
    });
  }

  async getParameterMastersByCategory(
    companyCode: number,
    branchCode: number,
    category: string,
  ) {
    return prisma.app_mast_parametermasters.findMany({
      where: {
        companycode: companyCode,
        branchcode: branchCode,
        category: category,
        activeflag: 'Y',
      },
      include: {
        app_mast_parametermasteritems: {
          where: { activeflag: 'Y' },
          orderBy: { displayorder: 'asc' },
        },
      },
      orderBy: { displayorder: 'asc' },
    });
  }

  async getParameterMasterById(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
  ) {
    return prisma.app_mast_parametermasters.findUnique({
      where: {
        companycode_branchcode_parametermasterid: {
          companycode: companyCode,
          branchcode: branchCode,
          parametermasterid: parameterMasterID,
        },
      },
      include: {
        app_mast_parametermasteritems: {
          where: { activeflag: 'Y' },
          orderBy: { displayorder: 'asc' },
        },
      },
    });
  }

  async updateParameterMaster(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
    data: Partial<app_mast_parametermasters>,
  ) {
    return prisma.app_mast_parametermasters.update({
      where: {
        companycode_branchcode_parametermasterid: {
          companycode: companyCode,
          branchcode: branchCode,
          parametermasterid: parameterMasterID,
        },
      },
      data: {
        ...data,
        updateddate: new Date(),
      },
      include: {
        app_mast_parametermasteritems: {
          where: { activeflag: 'Y' },
          orderBy: { displayorder: 'asc' },
        },
      },
    });
  }

  async deleteParameterMaster(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
  ) {
    return prisma.app_mast_parametermasters.update({
      where: {
        companycode_branchcode_parametermasterid: {
          companycode: companyCode,
          branchcode: branchCode,
          parametermasterid: parameterMasterID,
        },
      },
      data: {
        activeflag: 'N',
        updateddate: new Date(),
      },
    });
  }

  // ============= PARAMETER ITEMS CRUD =============

  async addParameterItem(data: {
    CompanyCode: number;
    BranchCode: number;
    ParameterMasterID: bigint;
    ProductID: number;
    ItemDescription?: string;
    ItemQuantity?: number;
    ItemRate?: number;
    IsIncluded?: string;
    DisplayOrder?: number;
    createdid?: string;
    UserCompanyCode?: number;
    UserBranchCode?: number;
  }): Promise<app_mast_parametermasteritems> {
    // Fetch product details from Product Master to import
    // Use UserCompanyCode/UserBranchCode if provided (for cross-company product lookup)
    const lookupCompany = data.UserCompanyCode || data.CompanyCode;
    const lookupBranch = data.UserBranchCode || data.BranchCode;

    console.log(`🔍 Looking up product ${data.ProductID} in Company: ${lookupCompany}, Branch: ${lookupBranch}`);

    const product = await prisma.aPP_MAST_Products.findUnique({
      where: {
        CompanyCode_BranchCode_ProductID: {
          CompanyCode: lookupCompany,
          BranchCode: lookupBranch,
          ProductID: data.ProductID,
        },
      },
    });

    if (!product) {
      throw new Error(`Product ${data.ProductID} not found in Company ${lookupCompany}, Branch ${lookupBranch}`);
    }

    console.log(`✅ Found product: ${product.ProductName}`);

    // Create parameter item with only the fields that exist in the schema
    return prisma.app_mast_parametermasteritems.create({
      data: {
        companycode: data.CompanyCode,
        branchcode: data.BranchCode,
        parametermasterid: data.ParameterMasterID,
        productid: data.ProductID,

        // Parameter-specific configuration
        itemdescription: data.ItemDescription || product.ProductName,
        itemquantity: data.ItemQuantity || 1,
        itemrate: data.ItemRate || product.SalesRate?.toNumber() || 0,
        isincluded: data.IsIncluded || 'Y',
        displayorder: data.DisplayOrder,

        // Audit
        activeflag: 'Y',
        createdid: data.createdid,
      },
    });
  }

  async getParameterItems(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
  ) {
    return prisma.app_mast_parametermasteritems.findMany({
      where: {
        companycode: companyCode,
        branchcode: branchCode,
        parametermasterid: parameterMasterID,
        activeflag: 'Y',
      },
      orderBy: { displayorder: 'asc' },
    });
  }

  async getParameterItemById(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
    parameterItemID: bigint,
  ) {
    return prisma.app_mast_parametermasteritems.findUnique({
      where: {
        companycode_branchcode_parametermasterid_parameteritemid: {
          companycode: companyCode,
          branchcode: branchCode,
          parametermasterid: parameterMasterID,
          parameteritemid: parameterItemID,
        },
      },
    });
  }

  async updateParameterItem(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
    parameterItemID: bigint,
    data: Partial<app_mast_parametermasteritems>,
  ) {
    return prisma.app_mast_parametermasteritems.update({
      where: {
        companycode_branchcode_parametermasterid_parameteritemid: {
          companycode: companyCode,
          branchcode: branchCode,
          parametermasterid: parameterMasterID,
          parameteritemid: parameterItemID,
        },
      },
      data: {
        ...data,
        updateddate: new Date(),
      },
    });
  }

  async deleteParameterItem(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
    parameterItemID: bigint,
  ) {
    return prisma.app_mast_parametermasteritems.update({
      where: {
        companycode_branchcode_parametermasterid_parameteritemid: {
          companycode: companyCode,
          branchcode: branchCode,
          parametermasterid: parameterMasterID,
          parameteritemid: parameterItemID,
        },
      },
      data: {
        activeflag: 'N',
        updateddate: new Date(),
      },
    });
  }

  // ============= UTILITY METHODS =============

  /**
   * Get all products linked to a parameter (for bill line items)
   */
  async getParameterBillItems(
    companyCode: number,
    branchCode: number,
    parameterMasterID: bigint,
  ) {
    const items = await prisma.app_mast_parametermasteritems.findMany({
      where: {
        companycode: companyCode,
        branchcode: branchCode,
        parametermasterid: parameterMasterID,
        activeflag: 'Y',
        isincluded: 'Y', // Only items marked as included
      },
      orderBy: { displayorder: 'asc' },
    });

    return items.map((item) => ({
      ParameterItemID: item.parameteritemid,
      ProductID: item.productid,
      ItemDescription: item.itemdescription,
      ItemQuantity: item.itemquantity || 1,
      ItemRate: item.itemrate || 0,
      Amount: (item.itemquantity || 1) * (item.itemrate || 0),
    }));
  }

  /**
   * Clone a parameter master with all its items
   */
  async cloneParameterMaster(
    companyCode: number,
    branchCode: number,
    sourceParameterID: bigint,
    newParameterCode: string,
    newParameterName: string,
    createdid?: string,
  ) {
    const source = await this.getParameterMasterById(
      companyCode,
      branchCode,
      sourceParameterID,
    );

    if (!source) {
      throw new Error('Source parameter not found');
    }

    // Create new parameter master
    const newParameter = await this.createParameterMaster({
      CompanyCode: companyCode,
      BranchCode: branchCode,
      ParameterCode: newParameterCode,
      ParameterName: newParameterName,
      ParameterDescription: source.ParameterDescription,
      Category: source.Category,
      BasePrice: source.BasePrice,
      DefaultQuantity: source.DefaultQuantity,
      DisplayOrder: source.DisplayOrder,
      createdid: createdid,
    });

    // Clone all items
    for (const item of source.ParameterItems) {
      await this.addParameterItem({
        CompanyCode: companyCode,
        BranchCode: branchCode,
        ParameterMasterID: newParameter.ParameterMasterID,
        ProductID: item.ProductID,
        ItemDescription: item.ItemDescription,
        ItemQuantity: item.ItemQuantity,
        ItemRate: item.ItemRate,
        IsIncluded: item.IsIncluded,
        DisplayOrder: item.DisplayOrder,
        createdid: createdid,
      });
    }

    return newParameter;
  }
}