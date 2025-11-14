import prisma from '../config/prisma'
import { ConsumersPrismaService } from './consumers-prisma.service'
import { AreasPrismaService } from './areas-prisma.service'
import { StockItemsPrismaService } from './stockItems-prisma.service'
import { ManufacturersPrismaService } from './manufacturers-prisma.service'
import { AgentsPrismaService } from './agents-prisma.service'
import { DeliveryMenPrismaService } from './deliveryMen-prisma.service'
import { EmployeesPrismaService } from './employees-prisma.service'
import { MechanicsPrismaService } from './mechanics-prisma.service'
import { VehiclesPrismaService } from './vehicles-prisma.service'
import { LedgersPrismaService } from './ledgers-prisma.service'
import { VoucherPrismaService } from './voucher-prisma.service'
import { TransactionsPrismaService } from './transactions-prisma.service'
import { DeliveriesPrismaService } from './deliveries-prisma.service'
import { ReportsPrismaService } from './reports-prisma.service'
import { ParametersPrismaService } from './parameters-prisma.service'
import { AuthPrismaService } from './auth-prisma.service'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

/**
 * Menu Functions Prisma Service
 * Maps menu items to their corresponding business logic functions
 * This is the bridge between the menu system and actual business operations
 */
export class MenuFunctionsPrismaService {
  private consumersService = new ConsumersPrismaService()
  private areasService = new AreasPrismaService()
  private stockItemsService = new StockItemsPrismaService()
  private manufacturersService = new ManufacturersPrismaService()
  private agentsService = new AgentsPrismaService()
  private deliveryMenService = new DeliveryMenPrismaService()
  private employeesService = new EmployeesPrismaService()
  private mechanicsService = new MechanicsPrismaService()
  private vehiclesService = new VehiclesPrismaService()
  private ledgersService = new LedgersPrismaService()
  private voucherService = new VoucherPrismaService()
  private transactionsService = new TransactionsPrismaService()
  private deliveriesService = new DeliveriesPrismaService()
  private reportsService = new ReportsPrismaService()
  private parametersService = new ParametersPrismaService()
  private authService = new AuthPrismaService()
  private auditService = new AuditPrismaService()

  /**
   * Execute menu function based on menu ID and action
   */
  async executeMenuFunction(
    companyId: string,
    userId: string,
    menuId: number,
    action: string,
    data?: any
  ): Promise<any> {
    try {
      // Get menu details
      const menu = await prisma.sctk_MAST_Menu.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          MenuID: menuId
        }
      })

      if (!menu) {
        throw createError('Menu not found', 404)
      }

      // Route to appropriate service based on menu
      return await this.routeToService(companyId, userId, menu, action, data)
    } catch (error) {
      console.error('Error executing menu function:', error)
      throw createError('Failed to execute menu function', 500)
    }
  }

  private async routeToService(
    companyId: string,
    userId: string,
    menu: any,
    action: string,
    data?: any
  ): Promise<any> {
    const programName = menu.ProgramName.toLowerCase()
    const popupParam = menu.PopupParam

    // Master Data Functions
    if (programName.includes('consumers')) {
      return await this.executeConsumerFunction(companyId, userId, action, data)
    }
    if (programName.includes('areas')) {
      return await this.executeAreaFunction(companyId, userId, action, data)
    }
    if (programName.includes('products')) {
      return await this.executeProductFunction(companyId, userId, action, data)
    }
    if (programName.includes('manufacturers')) {
      return await this.executeManufacturerFunction(companyId, userId, action, data)
    }
    if (programName.includes('agents')) {
      return await this.executeAgentFunction(companyId, userId, action, data)
    }
    if (programName.includes('delivery men')) {
      return await this.executeDeliveryManFunction(companyId, userId, action, data)
    }
    if (programName.includes('employees')) {
      return await this.executeEmployeeFunction(companyId, userId, action, data)
    }
    if (programName.includes('mechanics')) {
      return await this.executeMechanicFunction(companyId, userId, action, data)
    }
    if (programName.includes('vehicles')) {
      return await this.executeVehicleFunction(companyId, userId, action, data)
    }
    if (programName.includes('ledgers')) {
      return await this.executeLedgerFunction(companyId, userId, action, data)
    }

    // Transaction Functions
    if (programName.includes('sales')) {
      return await this.executeSalesFunction(companyId, userId, action, data)
    }
    if (programName.includes('purchases')) {
      return await this.executePurchaseFunction(companyId, userId, action, data)
    }
    if (programName.includes('deliveries')) {
      return await this.executeDeliveryFunction(companyId, userId, action, data)
    }
    if (programName.includes('vouchers')) {
      return await this.executeVoucherFunction(companyId, userId, action, data)
    }
    if (programName.includes('daily transactions')) {
      return await this.executeDailyTransactionFunction(companyId, userId, action, data)
    }

    // Report Functions
    if (programName.includes('financial reports')) {
      return await this.executeFinancialReportFunction(companyId, userId, action, data)
    }
    if (programName.includes('stock reports')) {
      return await this.executeStockReportFunction(companyId, userId, action, data)
    }
    if (programName.includes('sales reports')) {
      return await this.executeSalesReportFunction(companyId, userId, action, data)
    }
    if (programName.includes('delivery reports')) {
      return await this.executeDeliveryReportFunction(companyId, userId, action, data)
    }

    // System Functions
    if (programName.includes('users')) {
      return await this.executeUserFunction(companyId, userId, action, data)
    }
    if (programName.includes('parameters')) {
      return await this.executeParameterFunction(companyId, userId, action, data)
    }
    if (programName.includes('audit log')) {
      return await this.executeAuditLogFunction(companyId, userId, action, data)
    }

    throw createError('Menu function not implemented', 501)
  }

  // Master Data Functions
  private async executeConsumerFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.consumersService.getConsumers(companyId)
      case 'get': return await this.consumersService.getConsumerById(companyId, data.id)
      case 'create': return await this.consumersService.createConsumer(companyId, userId, data)
      case 'update': return await this.consumersService.updateConsumer(companyId, userId, data.id, data)
      case 'delete': return await this.consumersService.deleteConsumer(companyId, userId, data.id)
      default: throw createError('Invalid action for consumers', 400)
    }
  }

  private async executeAreaFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.areasService.getAreas(companyId)
      case 'get': return await this.areasService.getAreaById(companyId, data.id)
      case 'create': return await this.areasService.createArea(companyId, userId, data)
      case 'update': return await this.areasService.updateArea(companyId, userId, data.id, data)
      case 'delete': return await this.areasService.deleteArea(companyId, userId, data.id)
      default: throw createError('Invalid action for areas', 400)
    }
  }

  private async executeProductFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.stockItemsService.getStockItems(companyId)
      case 'get': return await this.stockItemsService.getStockItemById(companyId, data.id)
      case 'create': return await this.stockItemsService.createStockItem(companyId, userId, data)
      case 'update': return await this.stockItemsService.updateStockItem(companyId, userId, data.id, data)
      case 'delete': return await this.stockItemsService.deleteStockItem(companyId, userId, data.id)
      case 'stock-report': return await this.stockItemsService.getStockReport(companyId, data.filters)
      default: throw createError('Invalid action for products', 400)
    }
  }

  private async executeManufacturerFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.manufacturersService.getManufacturers(companyId)
      case 'get': return await this.manufacturersService.getManufacturerById(companyId, data.id)
      case 'create': return await this.manufacturersService.createManufacturer(companyId, userId, data)
      case 'update': return await this.manufacturersService.updateManufacturer(companyId, userId, data.id, data)
      case 'delete': return await this.manufacturersService.deleteManufacturer(companyId, userId, data.id)
      default: throw createError('Invalid action for manufacturers', 400)
    }
  }

  private async executeAgentFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.agentsService.getAgents(companyId)
      case 'get': return await this.agentsService.getAgentById(companyId, data.id)
      case 'create': return await this.agentsService.createAgent(companyId, userId, data)
      case 'update': return await this.agentsService.updateAgent(companyId, userId, data.id, data)
      case 'delete': return await this.agentsService.deleteAgent(companyId, userId, data.id)
      case 'performance': return await this.agentsService.getAgentPerformance(companyId, data.id, data.fromDate, data.toDate)
      default: throw createError('Invalid action for agents', 400)
    }
  }

  private async executeDeliveryManFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.deliveryMenService.getDeliveryMen(companyId)
      case 'get': return await this.deliveryMenService.getDeliveryManById(companyId, data.id)
      case 'create': return await this.deliveryMenService.createDeliveryMan(companyId, userId, data)
      case 'update': return await this.deliveryMenService.updateDeliveryMan(companyId, userId, data.id, data)
      case 'delete': return await this.deliveryMenService.deleteDeliveryMan(companyId, userId, data.id)
      case 'performance': return await this.deliveryMenService.getDeliveryManPerformance(companyId, data.id, data.fromDate, data.toDate)
      default: throw createError('Invalid action for delivery men', 400)
    }
  }

  private async executeEmployeeFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.employeesService.getEmployees(companyId)
      case 'get': return await this.employeesService.getEmployeeById(companyId, data.id)
      case 'create': return await this.employeesService.createEmployee(companyId, userId, data)
      case 'update': return await this.employeesService.updateEmployee(companyId, userId, data.id, data)
      case 'delete': return await this.employeesService.deleteEmployee(companyId, userId, data.id)
      case 'performance': return await this.employeesService.getEmployeePerformance(companyId, data.id, data.fromDate, data.toDate)
      default: throw createError('Invalid action for employees', 400)
    }
  }

  private async executeMechanicFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.mechanicsService.getMechanics(companyId)
      case 'get': return await this.mechanicsService.getMechanicById(companyId, data.id)
      case 'create': return await this.mechanicsService.createMechanic(companyId, userId, data)
      case 'update': return await this.mechanicsService.updateMechanic(companyId, userId, data.id, data)
      case 'delete': return await this.mechanicsService.deleteMechanic(companyId, userId, data.id)
      case 'performance': return await this.mechanicsService.getMechanicPerformance(companyId, data.id, data.fromDate, data.toDate)
      default: throw createError('Invalid action for mechanics', 400)
    }
  }

  private async executeVehicleFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.vehiclesService.getVehicles(companyId)
      case 'get': return await this.vehiclesService.getVehicleById(companyId, data.id)
      case 'create': return await this.vehiclesService.createVehicle(companyId, userId, data)
      case 'update': return await this.vehiclesService.updateVehicle(companyId, userId, data.id, data)
      case 'delete': return await this.vehiclesService.deleteVehicle(companyId, userId, data.id)
      default: throw createError('Invalid action for vehicles', 400)
    }
  }

  private async executeLedgerFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.ledgersService.getLedgers(companyId)
      case 'get': return await this.ledgersService.getLedgerById(companyId, data.id)
      case 'create': return await this.ledgersService.createLedger(companyId, userId, data)
      case 'update': return await this.ledgersService.updateLedger(companyId, userId, data.id, data)
      case 'delete': return await this.ledgersService.deleteLedger(companyId, userId, data.id)
      case 'balance': return await this.ledgersService.getLedgerBalance(companyId, data.id)
      default: throw createError('Invalid action for ledgers', 400)
    }
  }

  // Transaction Functions
  private async executeSalesFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    // Sales would be handled through vouchers or deliveries
    return await this.executeVoucherFunction(companyId, userId, action, { ...data, voucherType: 'SALES' })
  }

  private async executePurchaseFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    // Purchases would be handled through vouchers
    return await this.executeVoucherFunction(companyId, userId, action, { ...data, voucherType: 'PURCHASE' })
  }

  private async executeDeliveryFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.deliveriesService.getDeliveries(companyId, data.filters)
      case 'get': return await this.deliveriesService.getDeliveryById(companyId, data.id)
      case 'create': return await this.deliveriesService.createDelivery(companyId, userId, data)
      case 'update-status': return await this.deliveriesService.updateDeliveryStatus(companyId, userId, data.id, data.status, data.notes)
      case 'report': return await this.deliveriesService.getDeliveryReport(companyId, data.fromDate, data.toDate)
      default: throw createError('Invalid action for deliveries', 400)
    }
  }

  private async executeVoucherFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.voucherService.getVouchers(companyId, data.filters)
      case 'get': return await this.voucherService.getVoucherById(companyId, data.id)
      case 'create': return await this.voucherService.createVoucher(companyId, userId, data)
      case 'post': return await this.voucherService.postVoucher(companyId, userId, data.id)
      case 'delete': return await this.voucherService.deleteVoucher(companyId, userId, data.id)
      default: throw createError('Invalid action for vouchers', 400)
    }
  }

  private async executeDailyTransactionFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.transactionsService.getTransactions(companyId, data.filters)
      case 'get': return await this.transactionsService.getTransactionById(companyId, data.id)
      case 'create': return await this.transactionsService.createTransaction(companyId, userId, data)
      case 'update': return await this.transactionsService.updateTransaction(companyId, userId, data.id, data)
      case 'delete': return await this.transactionsService.deleteTransaction(companyId, userId, data.id)
      case 'summary': return await this.transactionsService.getTransactionSummary(companyId, data.fromDate, data.toDate)
      default: throw createError('Invalid action for daily transactions', 400)
    }
  }

  // Report Functions
  private async executeFinancialReportFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'trial-balance': return await this.reportsService.getTrialBalance(companyId, data.asOnDate)
      case 'balance-sheet': return await this.reportsService.getBalanceSheet(companyId, data.asOnDate)
      case 'profit-loss': return await this.reportsService.getProfitLoss(companyId, data.fromDate, data.toDate)
      case 'day-book': return await this.reportsService.getDayBook(companyId, data.fromDate, data.toDate)
      default: throw createError('Invalid action for financial reports', 400)
    }
  }

  private async executeStockReportFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    return await this.reportsService.getStockReport(companyId, data.asOnDate)
  }

  private async executeSalesReportFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    // Sales reports would be derived from vouchers and deliveries
    return await this.reportsService.getDayBook(companyId, data.fromDate, data.toDate)
  }

  private async executeDeliveryReportFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    return await this.deliveriesService.getDeliveryReport(companyId, data.fromDate, data.toDate)
  }

  // System Functions
  private async executeUserFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'list': return await this.authService.getUserById(companyId, data.id)
      case 'get': return await this.authService.getUserById(companyId, data.id)
      case 'create': return await this.authService.createOrUpdateUser(data)
      case 'update': return await this.authService.createOrUpdateUser(data)
      case 'delete': return await this.authService.deactivateUser(data.id)
      case 'permissions': return await this.authService.getUserPermissions(data.id, companyId)
      default: throw createError('Invalid action for users', 400)
    }
  }

  private async executeParameterFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'get': return await this.parametersService.getParameters(companyId)
      case 'update': return await this.parametersService.updateParameters(companyId, userId, data)
      case 'company-info': return await this.parametersService.getCompanyInfo(companyId)
      case 'feature-flags': return await this.parametersService.getFeatureFlags(companyId)
      default: throw createError('Invalid action for parameters', 400)
    }
  }

  private async executeAuditLogFunction(companyId: string, userId: string, action: string, data?: any): Promise<any> {
    // Audit log functionality would be implemented in the audit service
    return { message: 'Audit log functionality not yet implemented' }
  }
}




