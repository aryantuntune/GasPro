import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'
import { CompanyParameters } from '../types'

export class ParametersPrismaService {
  private audit = new AuditPrismaService()

  async getParameters(companyId: string): Promise<CompanyParameters> {
    try {
      let parameters = await prisma.aPP_MAST_Parameters.findFirst({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      if (!parameters) {
        parameters = await this.createDefaultParameters(companyId)
      }

      return {
        id: parameters.ParameterID.toString(),
        companyName: parameters.CompanyName,
        companyAddress: parameters.CompanyAddress,
        companyPhone: parameters.CompanyPhone,
        companyEmail: parameters.CompanyEmail,
        companyGSTIN: parameters.CompanyGSTIN,
        companyPAN: parameters.CompanyPAN,
        financialYear: parameters.FinancialYear,
        currentWorkingDate: parameters.CurrentWorkingDate,
        bodEodEnabled: parameters.BODEODEnabled,
        inventoryEnabled: parameters.InventoryEnabled,
        multiGodownEnabled: parameters.MultiGodownEnabled,
        billWiseEnabled: parameters.BillWiseEnabled,
        costCenterEnabled: parameters.CostCenterEnabled,
        budgetEnabled: parameters.BudgetEnabled,
        jobCostingEnabled: parameters.JobCostingEnabled,
        payrollEnabled: parameters.PayrollEnabled,
        manufacturingEnabled: parameters.ManufacturingEnabled,
        serviceTaxEnabled: parameters.ServiceTaxEnabled,
        tdsEnabled: parameters.TDSEnabled,
        tcsEnabled: parameters.TCSEnabled,
        gstEnabled: parameters.GSTEnabled,
        createdAt: parameters.createddate,
        createdBy: parameters.createdid,
        lastModifiedAt: parameters.updateddate,
        lastModifiedBy: parameters.updatedid
      }
    } catch (err) {
      console.error('Error fetching parameters:', err)
      throw createError('Failed to fetch parameters', 500)
    }
  }

  private async createDefaultParameters(companyId: string): Promise<any> {
    const today = new Date()
    const fyStart = new Date(today.getFullYear(), 3, 1) // April 1st
    const fyEnd = new Date(today.getFullYear() + 1, 2, 31) // March 31st
    const financialYear = `${fyStart.getFullYear()}-${fyEnd.getFullYear()}`

    return await prisma.aPP_MAST_Parameters.create({
      data: {
        CompanyCode: parseInt(companyId),
        BranchCode: 1,
        CompanyName: 'Tally Clone Company',
        CompanyAddress: 'Default Address',
        CompanyPhone: '',
        CompanyEmail: '',
        CompanyGSTIN: '',
        CompanyPAN: '',
        FinancialYear: financialYear,
        CurrentWorkingDate: today,
        BODEODEnabled: false,
        InventoryEnabled: true,
        MultiGodownEnabled: false,
        BillWiseEnabled: false,
        CostCenterEnabled: false,
        BudgetEnabled: false,
        JobCostingEnabled: false,
        PayrollEnabled: false,
        ManufacturingEnabled: false,
        ServiceTaxEnabled: false,
        TDSEnabled: false,
        TCSEnabled: false,
        GSTEnabled: true,
        createdid: 'system',
        createddate: new Date(),
        updatedid: 'system',
        updateddate: new Date()
      }
    })
  }

  async updateParameters(companyId: string, userId: string, updates: Partial<CompanyParameters>): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingParameters = await tx.app_MAST_Parameters.findFirst({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      if (!existingParameters) {
        throw createError('Parameters not found', 404)
      }

      const updatedParameters = await tx.app_MAST_Parameters.update({
        where: {
          CompanyCode_ParameterID: {
            CompanyCode: parseInt(companyId),
            ParameterID: existingParameters.ParameterID
          }
        },
        data: {
          CompanyName: updates.companyName,
          CompanyAddress: updates.companyAddress,
          CompanyPhone: updates.companyPhone,
          CompanyEmail: updates.companyEmail,
          CompanyGSTIN: updates.companyGSTIN,
          CompanyPAN: updates.companyPAN,
          FinancialYear: updates.financialYear,
          CurrentWorkingDate: updates.currentWorkingDate,
          BODEODEnabled: updates.bodEodEnabled,
          InventoryEnabled: updates.inventoryEnabled,
          MultiGodownEnabled: updates.multiGodownEnabled,
          BillWiseEnabled: updates.billWiseEnabled,
          CostCenterEnabled: updates.costCenterEnabled,
          BudgetEnabled: updates.budgetEnabled,
          JobCostingEnabled: updates.jobCostingEnabled,
          PayrollEnabled: updates.payrollEnabled,
          ManufacturingEnabled: updates.manufacturingEnabled,
          ServiceTaxEnabled: updates.serviceTaxEnabled,
          TDSEnabled: updates.tdsEnabled,
          TCSEnabled: updates.tcsEnabled,
          GSTEnabled: updates.gstEnabled,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'parameters', existingParameters.ParameterID.toString(), existingParameters, updatedParameters)
    })
  }

  async getCurrentWorkingDate(companyId: string): Promise<Date> {
    const parameters = await this.getParameters(companyId)
    return parameters.currentWorkingDate
  }

  async setCurrentWorkingDate(companyId: string, userId: string, date: Date): Promise<void> {
    await this.updateParameters(companyId, userId, { currentWorkingDate: date })
  }

  async isBodEodEnabled(companyId: string): Promise<boolean> {
    const parameters = await this.getParameters(companyId)
    return parameters.bodEodEnabled
  }

  async isInventoryEnabled(companyId: string): Promise<boolean> {
    const parameters = await this.getParameters(companyId)
    return parameters.inventoryEnabled
  }

  async isGSTEnabled(companyId: string): Promise<boolean> {
    const parameters = await this.getParameters(companyId)
    return parameters.gstEnabled
  }

  async getFinancialYear(companyId: string): Promise<string> {
    const parameters = await this.getParameters(companyId)
    return parameters.financialYear
  }

  async setFinancialYear(companyId: string, userId: string, financialYear: string): Promise<void> {
    await this.updateParameters(companyId, userId, { financialYear })
  }

  async getCompanyInfo(companyId: string): Promise<{
    companyName: string
    companyAddress: string
    companyPhone: string
    companyEmail: string
    companyGSTIN: string
    companyPAN: string
  }> {
    const parameters = await this.getParameters(companyId)
    return {
      companyName: parameters.companyName,
      companyAddress: parameters.companyAddress,
      companyPhone: parameters.companyPhone,
      companyEmail: parameters.companyEmail,
      companyGSTIN: parameters.companyGSTIN,
      companyPAN: parameters.companyPAN
    }
  }

  async updateCompanyInfo(
    companyId: string,
    userId: string,
    companyInfo: {
      companyName?: string
      companyAddress?: string
      companyPhone?: string
      companyEmail?: string
      companyGSTIN?: string
      companyPAN?: string
    }
  ): Promise<void> {
    await this.updateParameters(companyId, userId, companyInfo)
  }

  async getFeatureFlags(companyId: string): Promise<{
    inventoryEnabled: boolean
    multiGodownEnabled: boolean
    billWiseEnabled: boolean
    costCenterEnabled: boolean
    budgetEnabled: boolean
    jobCostingEnabled: boolean
    payrollEnabled: boolean
    manufacturingEnabled: boolean
    serviceTaxEnabled: boolean
    tdsEnabled: boolean
    tcsEnabled: boolean
    gstEnabled: boolean
  }> {
    const parameters = await this.getParameters(companyId)
    return {
      inventoryEnabled: parameters.inventoryEnabled,
      multiGodownEnabled: parameters.multiGodownEnabled,
      billWiseEnabled: parameters.billWiseEnabled,
      costCenterEnabled: parameters.costCenterEnabled,
      budgetEnabled: parameters.budgetEnabled,
      jobCostingEnabled: parameters.jobCostingEnabled,
      payrollEnabled: parameters.payrollEnabled,
      manufacturingEnabled: parameters.manufacturingEnabled,
      serviceTaxEnabled: parameters.serviceTaxEnabled,
      tdsEnabled: parameters.tdsEnabled,
      tcsEnabled: parameters.tcsEnabled,
      gstEnabled: parameters.gstEnabled
    }
  }

  async updateFeatureFlags(
    companyId: string,
    userId: string,
    flags: {
      inventoryEnabled?: boolean
      multiGodownEnabled?: boolean
      billWiseEnabled?: boolean
      costCenterEnabled?: boolean
      budgetEnabled?: boolean
      jobCostingEnabled?: boolean
      payrollEnabled?: boolean
      manufacturingEnabled?: boolean
      serviceTaxEnabled?: boolean
      tdsEnabled?: boolean
      tcsEnabled?: boolean
      gstEnabled?: boolean
    }
  ): Promise<void> {
    await this.updateParameters(companyId, userId, flags)
  }
}




