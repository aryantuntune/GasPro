import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export interface LegacyMenuItem {
  id: number
  parent: number | null
  levelNo: number
  displayOrder: number
  programName: string
  programType: string
  popupParam: string | null
  separator: boolean
  shortcut1: string | null
  shortcutChar: string | null
  functionKey: string | null
  functionKeyText: string | null
  activeFlag: boolean
  children?: LegacyMenuItem[]
}

/**
 * Legacy Menu Prisma Service
 * Implements the actual menu structure from the legacy Gas/LPG Distribution system
 * Based on the legacy database analysis with 8 core modules
 */
export class LegacyMenuPrismaService {
  private audit = new AuditPrismaService()

  async getLegacyMenuForUser(companyId: string, userId: string): Promise<LegacyMenuItem[]> {
    try {
      // Get user's menu permissions
      const userMenus = await prisma.sctk_MAST_Menu_User.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          UserID: parseInt(userId)
        },
        include: {
          Menu: true
        }
      })

      // Get all active menus
      const allMenus = await prisma.sctk_MAST_Menu.findMany({
        where: {
          CompanyCode: parseInt(companyId),
          ActiveFlag: 'Y'
        },
        orderBy: [
          { LevelNo: 'asc' },
          { DisplayOrder: 'asc' }
        ]
      })

      // Filter menus based on user permissions
      const allowedMenuIds = userMenus.map(um => um.MenuID)
      const filteredMenus = allMenus.filter(menu => allowedMenuIds.includes(menu.MenuID))

      // Build hierarchical menu structure
      return this.buildMenuHierarchy(filteredMenus)
    } catch (error) {
      console.error('Error fetching legacy menu for user:', error)
      throw createError('Failed to fetch legacy menu', 500)
    }
  }

  async initializeLegacyMenuSystem(companyId: string, userId: string): Promise<void> {
    try {
      console.log(`🔄 Initializing legacy menu system for company ${companyId}...`)

      // Check if menu system already exists
      const existingMenus = await prisma.sctk_MAST_Menu.findFirst({
        where: {
          CompanyCode: parseInt(companyId)
        }
      })

      if (existingMenus) {
        console.log('✅ Legacy menu system already exists, skipping initialization')
        return
      }

      // Create legacy menu structure
      const legacyMenus = this.getLegacyMenuStructure()
      
      for (const menuData of legacyMenus) {
        await prisma.sctk_MAST_Menu.create({
          data: {
            CompanyCode: parseInt(companyId),
            BranchCode: 1,
            MenuID: menuData.id,
            Parent: menuData.parent,
            LevelNo: menuData.levelNo,
            DisplayOrder: menuData.displayOrder,
            ProgramName: menuData.programName,
            ProgramType: menuData.programType,
            PopupParam: menuData.popupParam,
            Separator: menuData.separator,
            Shortcut1: menuData.shortcut1,
            ShortcutChar: menuData.shortcutChar,
            FunctionKey: menuData.functionKey,
            FunctionKeyText: menuData.functionKeyText,
            ActiveFlag: 'Y',
            createdid: userId,
            createddate: new Date(),
            updatedid: userId,
            updateddate: new Date()
          }
        })
      }

      // Assign all menus to admin user
      await this.assignAllMenusToUser(companyId, userId)
      console.log('✅ Legacy menu system initialization completed!')
    } catch (error) {
      console.error('❌ Legacy menu system initialization failed:', error)
      throw error
    }
  }

  private async assignAllMenusToUser(companyId: string, userId: string): Promise<void> {
    const allMenus = await prisma.sctk_MAST_Menu.findMany({
      where: {
        CompanyCode: parseInt(companyId)
      }
    })

    for (const menu of allMenus) {
      await prisma.sctk_MAST_Menu_User.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          UserID: parseInt(userId),
          MenuID: menu.MenuID,
          createdid: userId,
          createddate: new Date()
        }
      })
    }
  }

  private buildMenuHierarchy(menus: any[]): LegacyMenuItem[] {
    const menuMap = new Map<number, LegacyMenuItem>()
    const rootMenus: LegacyMenuItem[] = []

    // Create menu items
    for (const menu of menus) {
      const menuItem: LegacyMenuItem = {
        id: menu.MenuID,
        parent: menu.Parent,
        levelNo: menu.LevelNo,
        displayOrder: menu.DisplayOrder,
        programName: menu.ProgramName,
        programType: menu.ProgramType,
        popupParam: menu.PopupParam,
        separator: menu.Separator,
        shortcut1: menu.Shortcut1,
        shortcutChar: menu.ShortcutChar,
        functionKey: menu.FunctionKey,
        functionKeyText: menu.FunctionKeyText,
        activeFlag: menu.ActiveFlag === 'Y',
        children: []
      }
      menuMap.set(menuItem.id, menuItem)
    }

    // Build hierarchy
    for (const menuItem of menuMap.values()) {
      if (menuItem.parent === null || menuItem.parent === 0) {
        rootMenus.push(menuItem)
      } else {
        const parent = menuMap.get(menuItem.parent)
        if (parent) {
          if (!parent.children) parent.children = []
          parent.children.push(menuItem)
        }
      }
    }

    // Sort menus by display order
    const sortMenus = (menus: LegacyMenuItem[]) => {
      menus.sort((a, b) => a.displayOrder - b.displayOrder)
      menus.forEach(menu => {
        if (menu.children) {
          sortMenus(menu.children)
        }
      })
    }

    sortMenus(rootMenus)
    return rootMenus
  }

  private getLegacyMenuStructure(): any[] {
    return [
      // Level 1 - Core Modules (8 main modules)
      { id: 1, parent: null, levelNo: 1, displayOrder: 1, programName: 'Counter Options', programType: 'M', popupParam: null, separator: false, shortcut1: 'C', shortcutChar: 'C', functionKey: 'F1', functionKeyText: 'F1 - Counter Options' },
      { id: 2, parent: null, levelNo: 1, displayOrder: 2, programName: 'Inventory Options', programType: 'M', popupParam: null, separator: false, shortcut1: 'I', shortcutChar: 'I', functionKey: 'F2', functionKeyText: 'F2 - Inventory Options' },
      { id: 3, parent: null, levelNo: 1, displayOrder: 3, programName: 'Mechanic Module', programType: 'M', popupParam: null, separator: false, shortcut1: 'M', shortcutChar: 'M', functionKey: 'F3', functionKeyText: 'F3 - Mechanic Module' },
      { id: 4, parent: null, levelNo: 1, displayOrder: 4, programName: 'Reports', programType: 'M', popupParam: null, separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F4', functionKeyText: 'F4 - Reports' },
      { id: 5, parent: null, levelNo: 1, displayOrder: 5, programName: 'Master', programType: 'M', popupParam: null, separator: false, shortcut1: 'S', shortcutChar: 'S', functionKey: 'F5', functionKeyText: 'F5 - Master' },
      { id: 6, parent: null, levelNo: 1, displayOrder: 6, programName: 'System Maintenance', programType: 'M', popupParam: null, separator: false, shortcut1: 'T', shortcutChar: 'T', functionKey: 'F6', functionKeyText: 'F6 - System Maintenance' },
      { id: 7, parent: null, levelNo: 1, displayOrder: 7, programName: 'Admin', programType: 'M', popupParam: null, separator: false, shortcut1: 'A', shortcutChar: 'A', functionKey: 'F7', functionKeyText: 'F7 - Admin' },
      { id: 8, parent: null, levelNo: 1, displayOrder: 8, programName: 'Utility', programType: 'M', popupParam: null, separator: false, shortcut1: 'U', shortcutChar: 'U', functionKey: 'F8', functionKeyText: 'F8 - Utility' },
      { id: 9, parent: null, levelNo: 1, displayOrder: 9, programName: 'ND Module', programType: 'M', popupParam: null, separator: false, shortcut1: 'N', shortcutChar: 'N', functionKey: 'F9', functionKeyText: 'F9 - ND Module' },

      // Level 2 - Counter Options
      { id: 11, parent: 1, levelNo: 2, displayOrder: 1, programName: 'Sales Counter', programType: 'F', popupParam: 'sales-counter', separator: false, shortcut1: 'S', shortcutChar: 'S', functionKey: 'F10', functionKeyText: 'F10 - Sales Counter' },
      { id: 12, parent: 1, levelNo: 2, displayOrder: 2, programName: 'Purchase Counter', programType: 'F', popupParam: 'purchase-counter', separator: false, shortcut1: 'P', shortcutChar: 'P', functionKey: 'F11', functionKeyText: 'F11 - Purchase Counter' },
      { id: 13, parent: 1, levelNo: 2, displayOrder: 3, programName: 'Receipt Counter', programType: 'F', popupParam: 'receipt-counter', separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F12', functionKeyText: 'F12 - Receipt Counter' },
      { id: 14, parent: 1, levelNo: 2, displayOrder: 4, programName: 'Payment Counter', programType: 'F', popupParam: 'payment-counter', separator: false, shortcut1: 'Y', shortcutChar: 'Y', functionKey: 'F13', functionKeyText: 'F13 - Payment Counter' },
      { id: 15, parent: 1, levelNo: 2, displayOrder: 5, programName: 'Voucher Entry', programType: 'F', popupParam: 'voucher-entry', separator: false, shortcut1: 'V', shortcutChar: 'V', functionKey: 'F14', functionKeyText: 'F14 - Voucher Entry' },

      // Level 2 - Inventory Options
      { id: 21, parent: 2, levelNo: 2, displayOrder: 1, programName: 'Stock Entry', programType: 'F', popupParam: 'stock-entry', separator: false, shortcut1: 'S', shortcutChar: 'S', functionKey: 'F15', functionKeyText: 'F15 - Stock Entry' },
      { id: 22, parent: 2, levelNo: 2, displayOrder: 2, programName: 'Stock Transfer', programType: 'F', popupParam: 'stock-transfer', separator: false, shortcut1: 'T', shortcutChar: 'T', functionKey: 'F16', functionKeyText: 'F16 - Stock Transfer' },
      { id: 23, parent: 2, levelNo: 2, displayOrder: 3, programName: 'Stock Adjustment', programType: 'F', popupParam: 'stock-adjustment', separator: false, shortcut1: 'A', shortcutChar: 'A', functionKey: 'F17', functionKeyText: 'F17 - Stock Adjustment' },
      { id: 24, parent: 2, levelNo: 2, displayOrder: 4, programName: 'Stock Valuation', programType: 'F', popupParam: 'stock-valuation', separator: false, shortcut1: 'V', shortcutChar: 'V', functionKey: 'F18', functionKeyText: 'F18 - Stock Valuation' },
      { id: 25, parent: 2, levelNo: 2, displayOrder: 5, programName: 'Item Receipts', programType: 'F', popupParam: 'item-receipts', separator: false, shortcut1: 'I', shortcutChar: 'I', functionKey: 'F19', functionKeyText: 'F19 - Item Receipts' },

      // Level 2 - Mechanic Module
      { id: 31, parent: 3, levelNo: 2, displayOrder: 1, programName: 'Mechanic Registration', programType: 'F', popupParam: 'mechanic-registration', separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F20', functionKeyText: 'F20 - Mechanic Registration' },
      { id: 32, parent: 3, levelNo: 2, displayOrder: 2, programName: 'Service Calls', programType: 'F', popupParam: 'service-calls', separator: false, shortcut1: 'S', shortcutChar: 'S', functionKey: 'F21', functionKeyText: 'F21 - Service Calls' },
      { id: 33, parent: 3, levelNo: 2, displayOrder: 3, programName: 'Complaint Register', programType: 'F', popupParam: 'complaint-register', separator: false, shortcut1: 'C', shortcutChar: 'C', functionKey: 'F22', functionKeyText: 'F22 - Complaint Register' },
      { id: 34, parent: 3, levelNo: 2, displayOrder: 4, programName: 'Inspection Details', programType: 'F', popupParam: 'inspection-details', separator: false, shortcut1: 'I', shortcutChar: 'I', functionKey: 'F23', functionKeyText: 'F23 - Inspection Details' },
      { id: 35, parent: 3, levelNo: 2, displayOrder: 5, programName: 'Mechanic Performance', programType: 'F', popupParam: 'mechanic-performance', separator: false, shortcut1: 'P', shortcutChar: 'P', functionKey: 'F24', functionKeyText: 'F24 - Mechanic Performance' },

      // Level 2 - Reports
      { id: 41, parent: 4, levelNo: 2, displayOrder: 1, programName: 'Financial Reports', programType: 'F', popupParam: 'financial-reports', separator: false, shortcut1: 'F', shortcutChar: 'F', functionKey: 'F25', functionKeyText: 'F25 - Financial Reports' },
      { id: 42, parent: 4, levelNo: 2, displayOrder: 2, programName: 'Stock Reports', programType: 'F', popupParam: 'stock-reports', separator: false, shortcut1: 'S', shortcutChar: 'S', functionKey: 'F26', functionKeyText: 'F26 - Stock Reports' },
      { id: 43, parent: 4, levelNo: 2, displayOrder: 3, programName: 'Sales Reports', programType: 'F', popupParam: 'sales-reports', separator: false, shortcut1: 'A', shortcutChar: 'A', functionKey: 'F27', functionKeyText: 'F27 - Sales Reports' },
      { id: 44, parent: 4, levelNo: 2, displayOrder: 4, programName: 'Delivery Reports', programType: 'F', popupParam: 'delivery-reports', separator: false, shortcut1: 'D', shortcutChar: 'D', functionKey: 'F28', functionKeyText: 'F28 - Delivery Reports' },
      { id: 45, parent: 4, levelNo: 2, displayOrder: 5, programName: 'Customer Reports', programType: 'F', popupParam: 'customer-reports', separator: false, shortcut1: 'C', shortcutChar: 'C', functionKey: 'F29', functionKeyText: 'F29 - Customer Reports' },
      { id: 46, parent: 4, levelNo: 2, displayOrder: 6, programName: 'Trial Balance', programType: 'F', popupParam: 'trial-balance', separator: false, shortcut1: 'T', shortcutChar: 'T', functionKey: 'F30', functionKeyText: 'F30 - Trial Balance' },
      { id: 47, parent: 4, levelNo: 2, displayOrder: 7, programName: 'Balance Sheet', programType: 'F', popupParam: 'balance-sheet', separator: false, shortcut1: 'B', shortcutChar: 'B', functionKey: 'F31', functionKeyText: 'F31 - Balance Sheet' },
      { id: 48, parent: 4, levelNo: 2, displayOrder: 8, programName: 'Profit & Loss', programType: 'F', popupParam: 'profit-loss', separator: false, shortcut1: 'L', shortcutChar: 'L', functionKey: 'F32', functionKeyText: 'F32 - Profit & Loss' },

      // Level 2 - Master
      { id: 51, parent: 5, levelNo: 2, displayOrder: 1, programName: 'Consumer Master', programType: 'F', popupParam: 'consumer-master', separator: false, shortcut1: 'C', shortcutChar: 'C', functionKey: 'F33', functionKeyText: 'F33 - Consumer Master' },
      { id: 52, parent: 5, levelNo: 2, displayOrder: 2, programName: 'Product Master', programType: 'F', popupParam: 'product-master', separator: false, shortcut1: 'P', shortcutChar: 'P', functionKey: 'F34', functionKeyText: 'F34 - Product Master' },
      { id: 53, parent: 5, levelNo: 2, displayOrder: 3, programName: 'Area Master', programType: 'F', popupParam: 'area-master', separator: false, shortcut1: 'A', shortcutChar: 'A', functionKey: 'F35', functionKeyText: 'F35 - Area Master' },
      { id: 54, parent: 5, levelNo: 2, displayOrder: 4, programName: 'Agent Master', programType: 'F', popupParam: 'agent-master', separator: false, shortcut1: 'G', shortcutChar: 'G', functionKey: 'F36', functionKeyText: 'F36 - Agent Master' },
      { id: 55, parent: 5, levelNo: 2, displayOrder: 5, programName: 'Delivery Man Master', programType: 'F', popupParam: 'delivery-man-master', separator: false, shortcut1: 'D', shortcutChar: 'D', functionKey: 'F37', functionKeyText: 'F37 - Delivery Man Master' },
      { id: 56, parent: 5, levelNo: 2, displayOrder: 6, programName: 'Vehicle Master', programType: 'F', popupParam: 'vehicle-master', separator: false, shortcut1: 'V', shortcutChar: 'V', functionKey: 'F38', functionKeyText: 'F38 - Vehicle Master' },
      { id: 57, parent: 5, levelNo: 2, displayOrder: 7, programName: 'Ledger Master', programType: 'F', popupParam: 'ledger-master', separator: false, shortcut1: 'L', shortcutChar: 'L', functionKey: 'F39', functionKeyText: 'F39 - Ledger Master' },
      { id: 58, parent: 5, levelNo: 2, displayOrder: 8, programName: 'Manufacturer Master', programType: 'F', popupParam: 'manufacturer-master', separator: false, shortcut1: 'M', shortcutChar: 'M', functionKey: 'F40', functionKeyText: 'F40 - Manufacturer Master' },

      // Level 2 - System Maintenance
      { id: 61, parent: 6, levelNo: 2, displayOrder: 1, programName: 'Data Backup', programType: 'F', popupParam: 'data-backup', separator: false, shortcut1: 'B', shortcutChar: 'B', functionKey: 'F41', functionKeyText: 'F41 - Data Backup' },
      { id: 62, parent: 6, levelNo: 2, displayOrder: 2, programName: 'Data Restore', programType: 'F', popupParam: 'data-restore', separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F42', functionKeyText: 'F42 - Data Restore' },
      { id: 63, parent: 6, levelNo: 2, displayOrder: 3, programName: 'Database Maintenance', programType: 'F', popupParam: 'database-maintenance', separator: false, shortcut1: 'D', shortcutChar: 'D', functionKey: 'F43', functionKeyText: 'F43 - Database Maintenance' },
      { id: 64, parent: 6, levelNo: 2, displayOrder: 4, programName: 'System Parameters', programType: 'F', popupParam: 'system-parameters', separator: false, shortcut1: 'P', shortcutChar: 'P', functionKey: 'F44', functionKeyText: 'F44 - System Parameters' },
      { id: 65, parent: 6, levelNo: 2, displayOrder: 5, programName: 'EOD Process', programType: 'F', popupParam: 'eod-process', separator: false, shortcut1: 'E', shortcutChar: 'E', functionKey: 'F45', functionKeyText: 'F45 - EOD Process' },

      // Level 2 - Admin
      { id: 71, parent: 7, levelNo: 2, displayOrder: 1, programName: 'User Management', programType: 'F', popupParam: 'user-management', separator: false, shortcut1: 'U', shortcutChar: 'U', functionKey: 'F46', functionKeyText: 'F46 - User Management' },
      { id: 72, parent: 7, levelNo: 2, displayOrder: 2, programName: 'Role Management', programType: 'F', popupParam: 'role-management', separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F47', functionKeyText: 'F47 - Role Management' },
      { id: 73, parent: 7, levelNo: 2, displayOrder: 3, programName: 'Permission Management', programType: 'F', popupParam: 'permission-management', separator: false, shortcut1: 'P', shortcutChar: 'P', functionKey: 'F48', functionKeyText: 'F48 - Permission Management' },
      { id: 74, parent: 7, levelNo: 2, displayOrder: 4, programName: 'Audit Log', programType: 'F', popupParam: 'audit-log', separator: false, shortcut1: 'A', shortcutChar: 'A', functionKey: 'F49', functionKeyText: 'F49 - Audit Log' },
      { id: 75, parent: 7, levelNo: 2, displayOrder: 5, programName: 'Company Settings', programType: 'F', popupParam: 'company-settings', separator: false, shortcut1: 'C', shortcutChar: 'C', functionKey: 'F50', functionKeyText: 'F50 - Company Settings' },

      // Level 2 - Utility
      { id: 81, parent: 8, levelNo: 2, displayOrder: 1, programName: 'Data Import', programType: 'F', popupParam: 'data-import', separator: false, shortcut1: 'I', shortcutChar: 'I', functionKey: 'F51', functionKeyText: 'F51 - Data Import' },
      { id: 82, parent: 8, levelNo: 2, displayOrder: 2, programName: 'Data Export', programType: 'F', popupParam: 'data-export', separator: false, shortcut1: 'E', shortcutChar: 'E', functionKey: 'F52', functionKeyText: 'F52 - Data Export' },
      { id: 83, parent: 8, levelNo: 2, displayOrder: 3, programName: 'Bulk Operations', programType: 'F', popupParam: 'bulk-operations', separator: false, shortcut1: 'B', shortcutChar: 'B', functionKey: 'F53', functionKeyText: 'F53 - Bulk Operations' },
      { id: 84, parent: 8, levelNo: 2, displayOrder: 4, programName: 'Data Validation', programType: 'F', popupParam: 'data-validation', separator: false, shortcut1: 'V', shortcutChar: 'V', functionKey: 'F54', functionKeyText: 'F54 - Data Validation' },
      { id: 85, parent: 8, levelNo: 2, displayOrder: 5, programName: 'System Tools', programType: 'F', popupParam: 'system-tools', separator: false, shortcut1: 'T', shortcutChar: 'T', functionKey: 'F55', functionKeyText: 'F55 - System Tools' },

      // Level 2 - ND Module (Non-Domestic)
      { id: 91, parent: 9, levelNo: 2, displayOrder: 1, programName: 'ND Customer Registration', programType: 'F', popupParam: 'nd-customer-registration', separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F56', functionKeyText: 'F56 - ND Customer Registration' },
      { id: 92, parent: 9, levelNo: 2, displayOrder: 2, programName: 'ND Collection Ledger', programType: 'F', popupParam: 'nd-collection-ledger', separator: false, shortcut1: 'C', shortcutChar: 'C', functionKey: 'F57', functionKeyText: 'F57 - ND Collection Ledger' },
      { id: 93, parent: 9, levelNo: 2, displayOrder: 3, programName: 'ND Item Receipts', programType: 'F', popupParam: 'nd-item-receipts', separator: false, shortcut1: 'I', shortcutChar: 'I', functionKey: 'F58', functionKeyText: 'F58 - ND Item Receipts' },
      { id: 94, parent: 9, levelNo: 2, displayOrder: 4, programName: 'ND Reports', programType: 'F', popupParam: 'nd-reports', separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F59', functionKeyText: 'F59 - ND Reports' },
      { id: 95, parent: 9, levelNo: 2, displayOrder: 5, programName: 'ND Dashboard', programType: 'F', popupParam: 'nd-dashboard', separator: false, shortcut1: 'D', shortcutChar: 'D', functionKey: 'F60', functionKeyText: 'F60 - ND Dashboard' }
    ]
  }
}




