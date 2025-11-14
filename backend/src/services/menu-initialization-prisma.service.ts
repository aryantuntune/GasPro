import prisma from '../config/prisma'
import { MenuPrismaService } from './menu-prisma.service'
import { MenuFunctionsPrismaService } from './menu-functions-prisma.service'

/**
 * Menu Initialization Prisma Service
 * Initializes the complete menu system with all business functions
 * This service sets up the menu structure and maps all functions
 */
export class MenuInitializationPrismaService {
  private menuService = new MenuPrismaService()
  private menuFunctionsService = new MenuFunctionsPrismaService()

  /**
   * Initialize complete menu system for a company
   */
  async initializeMenuSystem(companyId: string, userId: string): Promise<void> {
    try {
      console.log(`🔄 Initializing menu system for company ${companyId}...`)

      // Check if menu system already exists
      const existingMenus = await prisma.sctk_MAST_Menu.findFirst({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      if (existingMenus) {
        console.log('✅ Menu system already exists, skipping initialization')
        return
      }

      // Initialize default menus
      await this.menuService.initializeDefaultMenus(companyId, userId)
      console.log('✅ Default menus created')

      // Assign all menus to admin user (user ID 1)
      await this.assignAllMenusToUser(companyId, userId)
      console.log('✅ Menu permissions assigned')

      // Create menu function mappings
      await this.createMenuFunctionMappings(companyId, userId)
      console.log('✅ Menu function mappings created')

      console.log('🎉 Menu system initialization completed!')
    } catch (error) {
      console.error('❌ Menu system initialization failed:', error)
      throw error
    }
  }

  /**
   * Assign all menus to a user (typically admin)
   */
  private async assignAllMenusToUser(companyId: string, userId: string): Promise<void> {
    const allMenus = await prisma.sctk_MAST_Menu.findMany({
      where: {
        CompanyCode: parseInt(companyId)
      }
    })

    for (const menu of allMenus) {
      await this.menuService.assignMenuToUser(companyId, userId, menu.MenuID.toString())
    }
  }

  /**
   * Create menu function mappings for documentation
   */
  private async createMenuFunctionMappings(companyId: string, userId: string): Promise<void> {
    const menuMappings = [
      // Master Data Mappings
      { menuId: 11, functionName: 'Consumers Management', service: 'ConsumersPrismaService', actions: ['list', 'get', 'create', 'update', 'delete'] },
      { menuId: 12, functionName: 'Areas Management', service: 'AreasPrismaService', actions: ['list', 'get', 'create', 'update', 'delete'] },
      { menuId: 13, functionName: 'Products Management', service: 'StockItemsPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'stock-report'] },
      { menuId: 14, functionName: 'Manufacturers Management', service: 'ManufacturersPrismaService', actions: ['list', 'get', 'create', 'update', 'delete'] },
      { menuId: 15, functionName: 'Agents Management', service: 'AgentsPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'performance'] },
      { menuId: 16, functionName: 'Delivery Men Management', service: 'DeliveryMenPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'performance'] },
      { menuId: 17, functionName: 'Employees Management', service: 'EmployeesPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'performance'] },
      { menuId: 18, functionName: 'Mechanics Management', service: 'MechanicsPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'performance'] },
      { menuId: 19, functionName: 'Vehicles Management', service: 'VehiclesPrismaService', actions: ['list', 'get', 'create', 'update', 'delete'] },
      { menuId: 20, functionName: 'Ledgers Management', service: 'LedgersPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'balance'] },

      // Transaction Mappings
      { menuId: 21, functionName: 'Sales Processing', service: 'VoucherPrismaService', actions: ['list', 'get', 'create', 'post', 'delete'] },
      { menuId: 22, functionName: 'Purchases Processing', service: 'VoucherPrismaService', actions: ['list', 'get', 'create', 'post', 'delete'] },
      { menuId: 23, functionName: 'Deliveries Management', service: 'DeliveriesPrismaService', actions: ['list', 'get', 'create', 'update-status', 'report'] },
      { menuId: 24, functionName: 'Vouchers Management', service: 'VoucherPrismaService', actions: ['list', 'get', 'create', 'post', 'delete'] },
      { menuId: 25, functionName: 'Daily Transactions', service: 'TransactionsPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'summary'] },

      // Report Mappings
      { menuId: 31, functionName: 'Financial Reports', service: 'ReportsPrismaService', actions: ['trial-balance', 'balance-sheet', 'profit-loss', 'day-book'] },
      { menuId: 32, functionName: 'Stock Reports', service: 'ReportsPrismaService', actions: ['stock-report'] },
      { menuId: 33, functionName: 'Sales Reports', service: 'ReportsPrismaService', actions: ['day-book'] },
      { menuId: 34, functionName: 'Delivery Reports', service: 'DeliveriesPrismaService', actions: ['report'] },

      // System Mappings
      { menuId: 51, functionName: 'User Management', service: 'AuthPrismaService', actions: ['list', 'get', 'create', 'update', 'delete', 'permissions'] },
      { menuId: 52, functionName: 'System Parameters', service: 'ParametersPrismaService', actions: ['get', 'update', 'company-info', 'feature-flags'] },
      { menuId: 54, functionName: 'Audit Log', service: 'AuditPrismaService', actions: ['audit-log'] }
    ]

    // Store mappings in database for reference
    for (const mapping of menuMappings) {
      await prisma.sctk_MAST_Menu_Function_Mappings.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          MenuID: mapping.menuId,
          FunctionName: mapping.functionName,
          ServiceName: mapping.service,
          Actions: JSON.stringify(mapping.actions),
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })
    }
  }

  /**
   * Get menu system status for a company
   */
  async getMenuSystemStatus(companyId: string): Promise<{
    isInitialized: boolean
    menuCount: number
    userMenuCount: number
    functionMappingsCount: number
  }> {
    const menuCount = await prisma.sctk_MAST_Menu.count({
      where: {
        CompanyCode: parseInt(companyId)
      }
    })

    const userMenuCount = await prisma.sctk_MAST_Menu_User.count({
      where: {
        CompanyCode: parseInt(companyId)
      }
    })

    const functionMappingsCount = await prisma.sctk_MAST_Menu_Function_Mappings.count({
      where: {
        CompanyCode: parseInt(companyId)
      }
    })

    return {
      isInitialized: menuCount > 0,
      menuCount,
      userMenuCount,
      functionMappingsCount
    }
  }

  /**
   * Reset menu system for a company
   */
  async resetMenuSystem(companyId: string, userId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      // Delete existing menu system
      await tx.sctk_MAST_Menu_User.deleteMany({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      await tx.sctk_MAST_Menu_Function_Mappings.deleteMany({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      await tx.sctk_MAST_Menu.deleteMany({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      // Reinitialize
      await this.initializeMenuSystem(companyId, userId)
    })
  }

  /**
   * Get complete menu structure with function mappings
   */
  async getCompleteMenuStructure(companyId: string, userId: string): Promise<any> {
    const menus = await this.menuService.getMenuForUser(companyId, userId)
    const functionMappings = await prisma.sctk_MAST_Menu_Function_Mappings.findMany({
      where: {
        CompanyCode: parseInt(companyId)
      }
    })

    const mappingsMap = new Map()
    functionMappings.forEach(mapping => {
      mappingsMap.set(mapping.MenuID, {
        functionName: mapping.FunctionName,
        serviceName: mapping.ServiceName,
        actions: JSON.parse(mapping.Actions)
      })
    })

    // Add function mappings to menu items
    const addMappingsToMenu = (menuItems: any[]): any[] => {
      return menuItems.map(item => ({
        ...item,
        functionMapping: mappingsMap.get(item.id),
        children: item.children ? addMappingsToMenu(item.children) : undefined
      }))
    }

    return addMappingsToMenu(menus)
  }
}




