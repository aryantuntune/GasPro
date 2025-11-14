import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export interface MenuItem {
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
  children?: MenuItem[]
}

export class MenuPrismaService {
  private audit = new AuditPrismaService()

  async getMenuForUser(companyId: string, userId: string): Promise<MenuItem[]> {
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
      console.error('Error fetching menu for user:', error)
      throw createError('Failed to fetch menu', 500)
    }
  }

  async getAllMenus(companyId: string): Promise<MenuItem[]> {
    try {
      const menus = await prisma.sctk_MAST_Menu.findMany({
        where: {
          CompanyCode: parseInt(companyId)
        },
        orderBy: [
          { LevelNo: 'asc' },
          { DisplayOrder: 'asc' }
        ]
      })

      return this.buildMenuHierarchy(menus)
    } catch (error) {
      console.error('Error fetching all menus:', error)
      throw createError('Failed to fetch menus', 500)
    }
  }

  async createMenu(companyId: string, userId: string, menuData: {
    parent?: number
    levelNo: number
    displayOrder: number
    programName: string
    programType: string
    popupParam?: string
    separator?: boolean
    shortcut1?: string
    shortcutChar?: string
    functionKey?: string
    functionKeyText?: string
  }): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const menu = await tx.sctk_MAST_Menu.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          MenuID: undefined, // Auto-generate
          Parent: menuData.parent,
          LevelNo: menuData.levelNo,
          DisplayOrder: menuData.displayOrder,
          ProgramName: menuData.programName,
          ProgramType: menuData.programType,
          PopupParam: menuData.popupParam,
          Separator: menuData.separator || false,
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

      await this.audit.logCreatePrisma(tx, companyId, userId, 'menus', menu.MenuID.toString(), menu)
      return menu.MenuID
    })
  }

  async updateMenu(companyId: string, userId: string, menuId: string, updates: Partial<{
    parent: number
    levelNo: number
    displayOrder: number
    programName: string
    programType: string
    popupParam: string
    separator: boolean
    shortcut1: string
    shortcutChar: string
    functionKey: string
    functionKeyText: string
    activeFlag: boolean
  }>): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingMenu = await tx.sctk_MAST_Menu.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          MenuID: parseInt(menuId)
        }
      })

      if (!existingMenu) {
        throw createError('Menu not found', 404)
      }

      const updatedMenu = await tx.sctk_MAST_Menu.update({
        where: {
          CompanyCode_MenuID: {
            CompanyCode: parseInt(companyId),
            MenuID: parseInt(menuId)
          }
        },
        data: {
          Parent: updates.parent,
          LevelNo: updates.levelNo,
          DisplayOrder: updates.displayOrder,
          ProgramName: updates.programName,
          ProgramType: updates.programType,
          PopupParam: updates.popupParam,
          Separator: updates.separator,
          Shortcut1: updates.shortcut1,
          ShortcutChar: updates.shortcutChar,
          FunctionKey: updates.functionKey,
          FunctionKeyText: updates.functionKeyText,
          ActiveFlag: updates.activeFlag ? 'Y' : 'N',
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'menus', menuId, existingMenu, updatedMenu)
    })
  }

  async assignMenuToUser(companyId: string, userId: string, menuId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.sctk_MAST_Menu_User.upsert({
        where: {
          CompanyCode_UserID_MenuID: {
            CompanyCode: parseInt(companyId),
            UserID: parseInt(userId),
            MenuID: parseInt(menuId)
          }
        },
        update: {},
        create: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1,
          UserID: parseInt(userId),
          MenuID: parseInt(menuId),
          createdid: userId,
          createddate: new Date()
        }
      })
    })
  }

  async removeMenuFromUser(companyId: string, userId: string, menuId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.sctk_MAST_Menu_User.delete({
        where: {
          CompanyCode_UserID_MenuID: {
            CompanyCode: parseInt(companyId),
            UserID: parseInt(userId),
            MenuID: parseInt(menuId)
          }
        }
      })
    })
  }

  async initializeDefaultMenus(companyId: string, userId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      // Create default menu structure based on business features
      const defaultMenus = this.getDefaultMenuStructure()
      
      for (const menuData of defaultMenus) {
        await tx.sctk_MAST_Menu.create({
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
    })
  }

  private buildMenuHierarchy(menus: any[]): MenuItem[] {
    const menuMap = new Map<number, MenuItem>()
    const rootMenus: MenuItem[] = []

    // Create menu items
    for (const menu of menus) {
      const menuItem: MenuItem = {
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
    const sortMenus = (menus: MenuItem[]) => {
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

  private getDefaultMenuStructure(): any[] {
    return [
      // Level 1 - Main Menu
      { id: 1, parent: null, levelNo: 1, displayOrder: 1, programName: 'Master Data', programType: 'M', popupParam: null, separator: false, shortcut1: null, shortcutChar: null, functionKey: null, functionKeyText: null },
      { id: 2, parent: null, levelNo: 1, displayOrder: 2, programName: 'Transactions', programType: 'M', popupParam: null, separator: false, shortcut1: null, shortcutChar: null, functionKey: null, functionKeyText: null },
      { id: 3, parent: null, levelNo: 1, displayOrder: 3, programName: 'Reports', programType: 'M', popupParam: null, separator: false, shortcut1: null, shortcutChar: null, functionKey: null, functionKeyText: null },
      { id: 4, parent: null, levelNo: 1, displayOrder: 4, programName: 'Utilities', programType: 'M', popupParam: null, separator: false, shortcut1: null, shortcutChar: null, functionKey: null, functionKeyText: null },
      { id: 5, parent: null, levelNo: 1, displayOrder: 5, programName: 'System', programType: 'M', popupParam: null, separator: false, shortcut1: null, shortcutChar: null, functionKey: null, functionKeyText: null },

      // Level 2 - Master Data
      { id: 11, parent: 1, levelNo: 2, displayOrder: 1, programName: 'Consumers', programType: 'F', popupParam: 'consumers', separator: false, shortcut1: 'C', shortcutChar: 'C', functionKey: 'F1', functionKeyText: 'F1 - Consumers' },
      { id: 12, parent: 1, levelNo: 2, displayOrder: 2, programName: 'Areas', programType: 'F', popupParam: 'areas', separator: false, shortcut1: 'A', shortcutChar: 'A', functionKey: 'F2', functionKeyText: 'F2 - Areas' },
      { id: 13, parent: 1, levelNo: 2, displayOrder: 3, programName: 'Products', programType: 'F', popupParam: 'products', separator: false, shortcut1: 'P', shortcutChar: 'P', functionKey: 'F3', functionKeyText: 'F3 - Products' },
      { id: 14, parent: 1, levelNo: 2, displayOrder: 4, programName: 'Manufacturers', programType: 'F', popupParam: 'manufacturers', separator: false, shortcut1: 'M', shortcutChar: 'M', functionKey: 'F4', functionKeyText: 'F4 - Manufacturers' },
      { id: 15, parent: 1, levelNo: 2, displayOrder: 5, programName: 'Agents', programType: 'F', popupParam: 'agents', separator: false, shortcut1: 'G', shortcutChar: 'G', functionKey: 'F5', functionKeyText: 'F5 - Agents' },
      { id: 16, parent: 1, levelNo: 2, displayOrder: 6, programName: 'Delivery Men', programType: 'F', popupParam: 'delivery-men', separator: false, shortcut1: 'D', shortcutChar: 'D', functionKey: 'F6', functionKeyText: 'F6 - Delivery Men' },
      { id: 17, parent: 1, levelNo: 2, displayOrder: 7, programName: 'Employees', programType: 'F', popupParam: 'employees', separator: false, shortcut1: 'E', shortcutChar: 'E', functionKey: 'F7', functionKeyText: 'F7 - Employees' },
      { id: 18, parent: 1, levelNo: 2, displayOrder: 8, programName: 'Mechanics', programType: 'F', popupParam: 'mechanics', separator: false, shortcut1: 'H', shortcutChar: 'H', functionKey: 'F8', functionKeyText: 'F8 - Mechanics' },
      { id: 19, parent: 1, levelNo: 2, displayOrder: 9, programName: 'Vehicles', programType: 'F', popupParam: 'vehicles', separator: false, shortcut1: 'V', shortcutChar: 'V', functionKey: 'F9', functionKeyText: 'F9 - Vehicles' },
      { id: 20, parent: 1, levelNo: 2, displayOrder: 10, programName: 'Ledgers', programType: 'F', popupParam: 'ledgers', separator: false, shortcut1: 'L', shortcutChar: 'L', functionKey: 'F10', functionKeyText: 'F10 - Ledgers' },

      // Level 2 - Transactions
      { id: 21, parent: 2, levelNo: 2, displayOrder: 1, programName: 'Sales', programType: 'F', popupParam: 'sales', separator: false, shortcut1: 'S', shortcutChar: 'S', functionKey: 'F11', functionKeyText: 'F11 - Sales' },
      { id: 22, parent: 2, levelNo: 2, displayOrder: 2, programName: 'Purchases', programType: 'F', popupParam: 'purchases', separator: false, shortcut1: 'U', shortcutChar: 'U', functionKey: 'F12', functionKeyText: 'F12 - Purchases' },
      { id: 23, parent: 2, levelNo: 2, displayOrder: 3, programName: 'Deliveries', programType: 'F', popupParam: 'deliveries', separator: false, shortcut1: 'I', shortcutChar: 'I', functionKey: 'F13', functionKeyText: 'F13 - Deliveries' },
      { id: 24, parent: 2, levelNo: 2, displayOrder: 4, programName: 'Vouchers', programType: 'F', popupParam: 'vouchers', separator: false, shortcut1: 'O', shortcutChar: 'O', functionKey: 'F14', functionKeyText: 'F14 - Vouchers' },
      { id: 25, parent: 2, levelNo: 2, displayOrder: 5, programName: 'Daily Transactions', programType: 'F', popupParam: 'daily-transactions', separator: false, shortcut1: 'T', shortcutChar: 'T', functionKey: 'F15', functionKeyText: 'F15 - Daily Transactions' },

      // Level 2 - Reports
      { id: 31, parent: 3, levelNo: 2, displayOrder: 1, programName: 'Financial Reports', programType: 'F', popupParam: 'financial-reports', separator: false, shortcut1: 'R', shortcutChar: 'R', functionKey: 'F16', functionKeyText: 'F16 - Financial Reports' },
      { id: 32, parent: 3, levelNo: 2, displayOrder: 2, programName: 'Stock Reports', programType: 'F', popupParam: 'stock-reports', separator: false, shortcut1: 'K', shortcutChar: 'K', functionKey: 'F17', functionKeyText: 'F17 - Stock Reports' },
      { id: 33, parent: 3, levelNo: 2, displayOrder: 3, programName: 'Sales Reports', programType: 'F', popupParam: 'sales-reports', separator: false, shortcut1: 'N', shortcutChar: 'N', functionKey: 'F18', functionKeyText: 'F18 - Sales Reports' },
      { id: 34, parent: 3, levelNo: 2, displayOrder: 4, programName: 'Delivery Reports', programType: 'F', popupParam: 'delivery-reports', separator: false, shortcut1: 'J', shortcutChar: 'J', functionKey: 'F19', functionKeyText: 'F19 - Delivery Reports' },

      // Level 2 - Utilities
      { id: 41, parent: 4, levelNo: 2, displayOrder: 1, programName: 'Data Import', programType: 'F', popupParam: 'data-import', separator: false, shortcut1: 'I', shortcutChar: 'I', functionKey: 'F20', functionKeyText: 'F20 - Data Import' },
      { id: 42, parent: 4, levelNo: 2, displayOrder: 2, programName: 'Data Export', programType: 'F', popupParam: 'data-export', separator: false, shortcut1: 'X', shortcutChar: 'X', functionKey: 'F21', functionKeyText: 'F21 - Data Export' },
      { id: 43, parent: 4, levelNo: 2, displayOrder: 3, programName: 'Backup', programType: 'F', popupParam: 'backup', separator: false, shortcut1: 'B', shortcutChar: 'B', functionKey: 'F22', functionKeyText: 'F22 - Backup' },
      { id: 44, parent: 4, levelNo: 2, displayOrder: 4, programName: 'Restore', programType: 'F', popupParam: 'restore', separator: false, shortcut1: 'Y', shortcutChar: 'Y', functionKey: 'F23', functionKeyText: 'F23 - Restore' },

      // Level 2 - System
      { id: 51, parent: 5, levelNo: 2, displayOrder: 1, programName: 'Users', programType: 'F', popupParam: 'users', separator: false, shortcut1: 'U', shortcutChar: 'U', functionKey: 'F24', functionKeyText: 'F24 - Users' },
      { id: 52, parent: 5, levelNo: 2, displayOrder: 2, programName: 'Parameters', programType: 'F', popupParam: 'parameters', separator: false, shortcut1: 'P', shortcutChar: 'P', functionKey: 'F25', functionKeyText: 'F25 - Parameters' },
      { id: 53, parent: 5, levelNo: 2, displayOrder: 3, programName: 'Menu Management', programType: 'F', popupParam: 'menu-management', separator: false, shortcut1: 'M', shortcutChar: 'M', functionKey: 'F26', functionKeyText: 'F26 - Menu Management' },
      { id: 54, parent: 5, levelNo: 2, displayOrder: 4, programName: 'Audit Log', programType: 'F', popupParam: 'audit-log', separator: false, shortcut1: 'A', shortcutChar: 'A', functionKey: 'F27', functionKeyText: 'F27 - Audit Log' }
    ]
  }
}




