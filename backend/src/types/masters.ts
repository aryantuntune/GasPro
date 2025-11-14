/**
 * Master Data Types
 * Comprehensive master data management for GasPro application
 */

// ===== BASE MASTER INTERFACE =====
export interface BaseMaster {
  id: string
  name: string
  code?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  createdBy: string
  updatedBy: string
}

// ===== ACCOUNT MASTER =====
export interface Ledger extends BaseMaster {
  groupId: string
  groupName: string
  openingBalance: number
  balanceType: 'Dr' | 'Cr'
  currentBalance: number
  address?: string
  phone?: string
  email?: string
  gstin?: string
  pan?: string
}

export interface AccountingGroup extends BaseMaster {
  parentId?: string
  parentName?: string
  nature: 'Asset' | 'Liability' | 'Income' | 'Expense' | 'Capital'
  description?: string
}

// ===== PRODUCT MASTER =====
export interface Product extends BaseMaster {
  categoryId: string
  categoryName: string
  manufacturerId?: string
  manufacturerName?: string
  unit: string
  rate: number
  stock: number
  minStock: number
  maxStock: number
  hsnCode?: string
  description?: string
  specifications?: Record<string, any>
}

export interface ProductCategory extends BaseMaster {
  parentId?: string
  parentName?: string
  description?: string
}

// ===== MANUFACTURER MASTER =====
export interface Manufacturer extends BaseMaster {
  address?: string
  phone?: string
  email?: string
  contactPerson?: string
  gstin?: string
  pan?: string
  description?: string
}

// ===== CONSUMER MASTER =====
export interface Consumer extends BaseMaster {
  type: 'Individual' | 'Business' | 'Institution'
  address?: string
  phone?: string
  email?: string
  gstin?: string
  pan?: string
  creditLimit?: number
  creditDays?: number
  areaId?: string
  areaName?: string
  deliveryManId?: string
  deliveryManName?: string
  agentId?: string
  agentName?: string
  isActive: boolean
  lastDeliveryDate?: Date
  notes?: string
}

// ===== DELIVERY MAN MASTER =====
export interface DeliveryMan extends BaseMaster {
  phone?: string
  email?: string
  address?: string
  vehicleId?: string
  vehicleName?: string
  areaId?: string
  areaName?: string
  commissionRate?: number
  isActive: boolean
  joiningDate?: Date
  notes?: string
}

// ===== AGENTS MASTER =====
export interface Agent extends BaseMaster {
  type: 'Sales' | 'Collection' | 'Both'
  phone?: string
  email?: string
  address?: string
  commissionRate?: number
  areaId?: string
  areaName?: string
  isActive: boolean
  joiningDate?: Date
  notes?: string
}

// ===== VEHICLE MASTER =====
export interface Vehicle extends BaseMaster {
  type: 'Two Wheeler' | 'Three Wheeler' | 'Four Wheeler' | 'Truck' | 'Other'
  registrationNumber: string
  model?: string
  year?: number
  capacity?: number
  fuelType?: 'Petrol' | 'Diesel' | 'CNG' | 'Electric' | 'Other'
  driverId?: string
  driverName?: string
  isActive: boolean
  purchaseDate?: Date
  insuranceExpiry?: Date
  notes?: string
}

// ===== MECHANICS MASTER =====
export interface Mechanic extends BaseMaster {
  specialization: string[]
  phone?: string
  email?: string
  address?: string
  experience?: number
  hourlyRate?: number
  areaId?: string
  areaName?: string
  isActive: boolean
  joiningDate?: Date
  notes?: string
}

// ===== STAFF MASTER =====
export interface Staff extends BaseMaster {
  role: string
  department?: string
  phone?: string
  email?: string
  address?: string
  salary?: number
  joiningDate?: Date
  isActive: boolean
  emergencyContact?: string
  notes?: string
}

// ===== AREA MASTER =====
export interface Area extends BaseMaster {
  parentId?: string
  parentName?: string
  deliveryCharges?: number
  isActive: boolean
  description?: string
}

// ===== CUSTOM MASTER =====
export interface CustomMaster extends BaseMaster {
  masterType: string
  fields: Record<string, any>
  description?: string
}

// ===== MASTER CONFIGURATION =====
export interface MasterConfig {
  id: string
  name: string
  description: string
  fields: MasterField[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface MasterField {
  name: string
  type: 'text' | 'number' | 'email' | 'phone' | 'date' | 'boolean' | 'select' | 'textarea'
  label: string
  required: boolean
  options?: string[]
  defaultValue?: any
  validation?: {
    min?: number
    max?: number
    pattern?: string
  }
}

// ===== MASTER COLLECTIONS =====
export type MasterType = 
  | 'ledgers'
  | 'accountingGroups'
  | 'products'
  | 'productCategories'
  | 'manufacturers'
  | 'consumers'
  | 'deliveryMen'
  | 'agents'
  | 'vehicles'
  | 'mechanics'
  | 'staff'
  | 'areas'
  | 'customMasters'

export interface MasterCollection {
  type: MasterType
  name: string
  description: string
  icon: string
  color: string
  fields: string[]
  isActive: boolean
}
