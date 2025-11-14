/**
 * Core TypeScript types for the Tally Web Clone application
 * These types are derived directly from the Firestore database schema v3.1
 */

// ============================================================================
// USER TYPES
// ============================================================================

export interface User {
  id: string;
  email: string;
  userName: string;
  createdAt: Date;
}

// ============================================================================
// COMPANY TYPES
// ============================================================================

export interface Company {
  id: string;
  companyName: string;
  address: string;
  state: string;
  country: string;
  gstin?: string;
  financialYearStart: Date;
  booksBeginningFrom: Date;
  ownerId: string;
  baseCurrencyId: string;
  stockValuationMethod: 'FIFO' | 'WeightedAverage';
  members: CompanyMember[];
}

export interface CompanyMember {
  userId: string;
  roleId: string;
}

// ============================================================================
// ROLE TYPES
// ============================================================================

export interface Role {
  id: string;
  roleName: string;
  isDefault: boolean;
  permissions: Record<string, boolean>;
}

// ============================================================================
// AUDIT TYPES
// ============================================================================

export interface AuditLog {
  id: string;
  timestamp: Date;
  userId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  collectionName: string;
  documentId: string;
  changes: AuditChange[];
}

export interface AuditChange {
  field: string;
  oldValue: any;
  newValue: any;
}

// ============================================================================
// ACCOUNTING GROUP TYPES
// ============================================================================

export interface Group {
  id: string;
  groupName: string;
  parentId?: string | null;
  isPredefined: boolean;
  nature: 'Asset' | 'Liability' | 'Income' | 'Expense';
}

// ============================================================================
// LEDGER TYPES
// ============================================================================

export interface Ledger {
  id: string;
  ledgerName: string;
  groupId: string;
  openingBalance: number;
  isDr: boolean; // Is opening balance Debit?
  currentBalance: number; // Denormalized for performance
  maintainsBillwise: boolean;
  mailingDetails?: MailingDetails;
  taxRate?: number;
  createdAt: Date;
  createdBy: string;
  lastModifiedAt: Date;
  lastModifiedBy: string;
}

export interface MailingDetails {
  address: string;
  state: string;
  gstin?: string;
}

// ============================================================================
// VOUCHER TYPES
// ============================================================================

export interface Voucher {
  id: string;
  voucherNumber: string;
  voucherTypeId: string;
  voucherType: VoucherTypeEnum;
  date: Date;
  narration: string;
  totalAmount: number;
  entries: VoucherEntry[];
  inventoryItems?: InventoryVoucherItem[];
  partyLedgerId?: string;
  isCancelled: boolean;
  createdAt: Date;
  createdBy: string;
  lastModifiedAt: Date;
  lastModifiedBy: string;
}

export type VoucherTypeEnum = 
  | 'Payment' 
  | 'Receipt' 
  | 'Contra' 
  | 'Journal' 
  | 'Sales' 
  | 'Purchase';

export interface VoucherEntry {
  ledgerId: string;
  amount: number;
  type: 'Dr' | 'Cr';
  narration?: string;
}

export interface InventoryVoucherItem {
  stockItemId: string;
  quantity: number;
  rate: number;
  amount: number;
  godownId?: string;
}

// ============================================================================
// DELIVERY TYPES
// ============================================================================

export interface DeliveryItem {
  productId: string;
  qty: number;
  rate: number;
  amount: number;
  gstTax?: number; // e.g., 0.18 for 18%
  gstAmount?: number;
  godownId?: string;
}

export interface DeliveryCharges {
  hamali?: number;
  transport?: number;
  other?: number;
}

export interface Delivery {
  id: string;
  deliveryNo: string;
  date: Date;
  deliveryManId: string;
  vehicleId?: string;
  consumerId: string;
  items: DeliveryItem[];
  charges?: DeliveryCharges;
  cashCollected?: number;
  paymentMode?: string;
  isDelivered: boolean;
  deliveryDate?: Date;
  accountingVoucherId?: string;
  createdAt: Date;
  createdBy: string;
  lastModifiedAt: Date;
  lastModifiedBy: string;
}

// ============================================================================
// BILL OUTSTANDING TYPES
// ============================================================================

export interface BillOutstanding {
  id: string;
  partyLedgerId: string;
  refName: string;
  refDate: Date;
  originalAmount: number;
  pendingAmount: number;
  dueDate?: Date;
  isCleared: boolean;
  createdAt?: Date;
  createdBy?: string;
  updatedAt?: Date;
  updatedBy?: string;
}

// ============================================================================
// STOCK ITEM TYPES
// ============================================================================

export interface StockItem {
  id: string;
  itemName: string;
  groupId: string;
  unitOfMeasureId: string;
  openingStock: StockQuantity;
  currentStockByGodown: Record<string, StockQuantity>;
  currentValue: number;
  productCode?: string;
  productCategoryId?: string;
  manufacturerId?: string;
  defaultPurchaseRate?: number;
  defaultSalesRate?: number;
  taxRate?: number;
  hsnCode?: string;
}

export interface StockQuantity {
  quantity: number;
  rate: number;
  value: number;
}

// ============================================================================
// BILL ALLOCATION TYPES
// ============================================================================

export interface BillAllocation {
  type: 'NewRef' | 'AgstRef';
  refName?: string; // required when type === 'NewRef'
  billId?: string;  // required when type === 'AgstRef'
  amount: number;
}


// ============================================================================
// VOUCHER TYPE TYPES
// ============================================================================

export interface VoucherType {
  id: string;
  name: string;
  type: VoucherTypeEnum;
  method: 'Automatic' | 'Manual';
  numberingSchemes: Record<string, VoucherNumberingScheme>;
}

export interface VoucherNumberingScheme {
  prefix: string;
  suffix: string;
  startNumber: number;
  lastNumber: number;
}

// ============================================================================
// COMPANY PARAMETERS
// ============================================================================

export interface CompanyParameters {
  id: string; // Always 'settings'
  bodEodConfig: {
    enableBodEod: boolean;
    currentDate: Date;
    isBodCompleted: boolean;
    isEodCompleted: boolean;
    lastBodTime?: Date;
    lastEodTime?: Date;
    bodLocksTransactions: boolean;
  };
  stockConfig: {
    allowNegativeStock: boolean;
    defaultGodownId?: string;
    autoCalculateAvgRate: boolean;
    enableBatchTracking: boolean;
  };
  voucherConfig: {
    enableBillwise: boolean;
    enableInventory: boolean;
    defaultNarration?: string;
    autoRoundOff: boolean;
    roundOffLimit: number;
    prefixOverrides?: Record<string, string>;
  };
  deliveryConfig: {
    enableDeliveryModule: boolean;
    requireDeliveryManAssignment: boolean;
    requireVehicleAssignment: boolean;
    autoGenerateDeliveryNo: boolean;
    deliveryNoPrefix: string;
  };
  serviceConfig: {
    enableServiceModule: boolean;
    requireMechanicAssignment: boolean;
    autoGenerateServiceNo: boolean;
    serviceNoPrefix: string;
  };
  financialYear: {
    startDate: Date;
    endDate: Date;
    yearName: string;
  };
  general: {
    companyGSTIN?: string;
    companyPAN?: string;
    defaultCurrency: string;
    decimalPlaces: number;
  };
  updatedAt: Date;
  updatedBy: string;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    statusCode: number;
    stack?: string;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================================================
// MASTER DATA TYPES
// ============================================================================

// Re-export all master types
export * from './masters';
