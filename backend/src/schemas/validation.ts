import { z } from 'zod';

/**
 * Zod validation schemas for API request/response validation
 * These schemas ensure data integrity at the API boundaries
 */

// ============================================================================
// AUTHENTICATION SCHEMAS
// ============================================================================

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

export const signupSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  userName: z.string().min(2, 'User name must be at least 2 characters')
});

// ============================================================================
// COMPANY SCHEMAS
// ============================================================================

export const createCompanySchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  address: z.string().min(1, 'Address is required'),
  state: z.string().min(1, 'State is required'),
  country: z.string().min(1, 'Country is required'),
  gstin: z.string().optional(),
  financialYearStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  booksBeginningFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  baseCurrencyId: z.string().min(1, 'Base currency is required'),
  stockValuationMethod: z.enum(['FIFO', 'WeightedAverage'])
});

export const updateCompanySchema = createCompanySchema.partial();

// ============================================================================
// GROUP SCHEMAS
// ============================================================================

export const createGroupSchema = z.object({
  groupName: z.string().min(1, 'Group name is required'),
  parentId: z.string().optional(),
  nature: z.enum(['Asset', 'Liability', 'Income', 'Expense'])
});

export const updateGroupSchema = createGroupSchema.partial();

// ============================================================================
// LEDGER SCHEMAS
// ============================================================================

export const createLedgerSchema = z.object({
  ledgerName: z.string().min(1, 'Ledger name is required'),
  groupId: z.string().min(1, 'Group is required'),
  openingBalance: z.number().optional(),
  isDr: z.boolean().optional(),
  maintainsBillwise: z.boolean().default(false),
  tallyCode: z.string().optional(),
  gstTax: z.number().min(0).max(100).optional(),
  hsnSac: z.string().optional(),
  taxType: z.string().optional(),
  bbRef: z.string().optional(),
  mailingDetails: z.object({
    name: z.string().optional(),
    lastName: z.string().optional(),
    firstName: z.string().optional(),
    middleName: z.string().optional(),
    contactPerson: z.string().optional(),
    address1: z.string().optional(),
    address2: z.string().optional(),
    city: z.string().optional(),
    pin: z.string().optional(),
    district: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    dateOfBirth: z.string().optional(),
    resiPhone: z.string().optional(),
    offPhone: z.string().optional(),
    mobile1: z.string().optional(),
    mobile2: z.string().optional(),
    fax: z.string().optional(),
    emailAddress: z.string().optional(),
    pan: z.string().optional(),
    aadharNo: z.string().optional(),
    gstNumber: z.string().optional(),
    discoutPer: z.number().optional(),
    creditdDays: z.number().optional(),
    creditAmountLimit: z.number().optional(),
    licenseNo: z.string().optional()
  }).optional()
});

export const updateLedgerSchema = createLedgerSchema.partial();

// ============================================================================
// VOUCHER SCHEMAS
// ============================================================================

export const voucherEntrySchema = z.object({
  ledgerId: z.string().min(1, 'Ledger is required'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['Dr', 'Cr']),
  narration: z.string().optional()
});

export const inventoryVoucherItemSchema = z.object({
  stockItemId: z.string().min(1, 'Stock item is required'),
  quantity: z.number().positive('Quantity must be positive'),
  rate: z.number().positive('Rate must be positive'),
  amount: z.number().positive('Amount must be positive'),
  godownId: z.string().optional()
});

export const createVoucherSchema = z.object({
  voucherType: z.enum(['Payment', 'Receipt', 'Contra', 'Journal', 'Sales', 'Purchase']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  narration: z.string().optional(),
  entries: z.array(voucherEntrySchema).min(1, 'At least one entry is required'),
  inventoryItems: z.array(inventoryVoucherItemSchema).optional(),
  partyLedgerId: z.string().optional(),
  billAllocations: z.array(
    z.object({
      type: z.enum(['NewRef', 'AgstRef']),
      refName: z.string().optional(),
      billId: z.string().optional(),
      amount: z.number().positive('Allocation amount must be positive')
    }).refine((data) => {
      if (data.type === 'NewRef') return !!data.refName;
      if (data.type === 'AgstRef') return !!data.billId;
      return false;
    }, {
      message: 'NewRef requires refName; AgstRef requires billId'
    })
  ).optional()
}).refine((data) => {
  // Validate that total debits equal total credits
  const totalDebits = data.entries
    .filter(entry => entry.type === 'Dr')
    .reduce((sum, entry) => sum + entry.amount, 0);
  
  const totalCredits = data.entries
    .filter(entry => entry.type === 'Cr')
    .reduce((sum, entry) => sum + entry.amount, 0);
  
  return Math.abs(totalDebits - totalCredits) < 0.01; // Allow for small floating point differences
}, {
  message: 'Total debits must equal total credits',
  path: ['entries']
});

// ============================================================================
// STOCK ITEM SCHEMAS (APP_MAST_Products)
// ============================================================================

export const createStockItemSchema = z.object({
  // Required fields
  productName: z.string().min(1, 'Product name is required'),
  packing: z.number().min(0, 'Packing is required'),
  unitOfMeasure: z.string().min(1, 'Unit of measure is required'),
  productCategoryId: z.number().int().min(1, 'Product category is required'),
  subProductCategoryId: z.number().int().min(1, 'Sub product category is required'),
  productParentId: z.number().int().min(1, 'Product parent is required'),
  openingStock: z.number().int().min(0, 'Opening stock cannot be negative'),
  closingStock: z.number().int().min(0, 'Closing stock cannot be negative'),
  purAccCode: z.number().int().min(1, 'Purchase account code is required'),
  purAccName: z.string().min(1, 'Purchase account name is required'),
  salesAccCode: z.number().int().min(1, 'Sales account code is required'),
  salesAccName: z.string().min(1, 'Sales account name is required'),
  
  // Optional fields
  manufacturerId: z.number().int().optional(),
  purchaseRate: z.number().min(0).optional(),
  salesRate: z.number().min(0).optional(),
  mrp: z.number().min(0).optional(),
  rebet: z.number().min(0).optional(),
  gstTax: z.number().min(0).max(100).optional(),
  tax2: z.number().min(0).max(100).optional(),
  purchaseDisc: z.number().min(0).optional(),
  salesDisc: z.number().min(0).optional(),
  productType: z.string().length(1).optional(),
  purTaxAccCode: z.number().int().optional(),
  purTaxAccName: z.string().optional(),
  taxAccCode: z.number().int().optional(),
  taxAccName: z.string().optional(),
  tallyCode: z.string().max(20).optional(),
  systemFlag: z.number().int().optional(),
  activeFlag: z.string().length(1).default('Y'),
  ncSalesRate: z.number().min(0).optional(),
  seprateCompPro: z.string().length(1).optional(),
  hsnSac: z.string().max(20).optional(),
  taxType: z.string().length(1).optional(),
  compThirdPro: z.string().length(1).optional()
});

export const updateStockItemSchema = createStockItemSchema.partial();

// ============================================================================
// QUERY PARAMETER SCHEMAS
// ============================================================================

export const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).default('10'),
  search: z.string().optional()
});

export const dateRangeSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional()
});

// ============================================================================
// ROLE SCHEMAS
// ============================================================================

export const createRoleSchema = z.object({
  roleName: z.string().min(1, 'Role name is required'),
  permissions: z.record(z.string(), z.boolean())
});

export const updateRoleSchema = createRoleSchema.partial();

// ============================================================================
// COMPANY MEMBER SCHEMAS
// ============================================================================

export const addCompanyMemberSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  roleId: z.string().min(1, 'Role ID is required')
});

export const updateCompanyMemberSchema = z.object({
  roleId: z.string().min(1, 'Role ID is required')
});

// ============================================================================
// MANUFACTURER SCHEMAS (Legacy DB: APP_MAST_Manufacturers)
// ============================================================================

export const createManufacturerSchema = z.object({
  manufacturerName: z.string().min(1, 'Manufacturer name is required').max(50, 'Maximum 50 characters'),
  address1: z.string().max(50, 'Maximum 50 characters').optional(),
  address2: z.string().max(50, 'Maximum 50 characters').optional(),
  address3: z.string().max(50, 'Maximum 50 characters').optional(),
  pinCode: z.string().max(6, 'Maximum 6 characters').optional(),
  phoneNo: z.string().max(50, 'Maximum 50 characters').optional(),
  faxNo: z.string().max(50, 'Maximum 50 characters').optional(),
  emailID: z.string().email('Invalid email format').max(200, 'Maximum 200 characters').optional().or(z.literal('')),
  activeFlag: z.enum(['Y', 'N']).optional()
})

export const updateManufacturerSchema = createManufacturerSchema.partial();

// ============================================================================
// CONSUMER SCHEMAS
// ============================================================================

export const createConsumerSchema = z.object({
  // Core
  name: z.string().min(1, 'Name is required'),
  consumerCode: z.string().optional(),
  agentId: z.string().optional(),
  areaId: z.string().optional(),
  openingBalance: z.number().min(0).optional(),
  isActive: z.boolean().optional(),
  // Address
  addressInfo: z.object({
    contactPerson: z.string().optional(),
    addressLine1: z.string().optional(),
    addressLine2: z.string().optional(),
    addressLine3: z.string().optional(),
    pinCode: z.union([z.string(), z.number()]).optional(),
    taluka: z.string().optional(),
    state: z.string().optional(),
    gstin: z.string().optional()
  }).optional(),
  // Contact
  contactInfo: z.object({
    residencePhone: z.string().optional(),
    officePhone: z.string().optional(),
    phone: z.string().optional(),
    mobile: z.string().optional(),
    email: z.string().optional()
  }).optional(),
  // LPG & deposits
  lpgInfo: z.object({
    cylinder: z.object({ qty: z.number().optional(), depositAmount: z.number().optional(), additionalQty: z.number().optional() }).optional(),
    regulator: z.object({ qty: z.number().optional(), depositAmount: z.number().optional() }).optional(),
    totalDeposit: z.number().optional()
  }).optional(),
  analytics: z.object({ avgMonthlyConsumption: z.number().optional() }).optional(),
  kyc: z.object({ isDone: z.boolean().optional(), date: z.union([z.string(), z.date()]).optional() }).optional(),
  // Commercial
  discountInfo: z.object({ defaultDiscount: z.number().min(0).max(100).optional() }).optional(),
  financialInfo: z.object({ pan: z.string().optional(), aadharNo: z.string().optional(), creditLimit: z.number().min(0).optional() }).optional()
})

export const updateConsumerSchema = createConsumerSchema.partial();

// ============================================================================
// DELIVERY MAN SCHEMAS
// ============================================================================

export const createDeliveryManSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  shortName: z.string().optional(),
  employeeCode: z.string().optional(),
  contactInfo: z.object({ phone: z.string().optional(), mobile: z.string().optional() }).optional(),
  addressInfo: z.object({ addressLine1: z.string().optional(), pinCode: z.string().optional(), state: z.string().optional() }).optional(),
  isActive: z.boolean().optional()
})

export const updateDeliveryManSchema = createDeliveryManSchema.partial();

// ============================================================================
// AGENT SCHEMAS
// ============================================================================

export const createAgentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  shortName: z.string().optional(),
  agentCode: z.string().optional(),
  contactInfo: z.object({ phone: z.string().optional(), mobile: z.string().optional(), email: z.string().optional() }).optional(),
  addressInfo: z.object({ addressLine1: z.string().optional(), pinCode: z.string().optional(), state: z.string().optional() }).optional(),
  commissionRate: z.number().min(0).max(100).optional(),
  isActive: z.boolean().optional()
})

export const updateAgentSchema = createAgentSchema.partial();

// ============================================================================
// VEHICLE SCHEMAS
// ============================================================================

export const createVehicleSchema = z.object({
  vehicleNumber: z.string().min(1, 'Vehicle number is required'),
  vehicleType: z.string().optional(),
  capacity: z.number().min(0).optional(),
  ownershipType: z.enum(['Owned', 'Leased']).optional(),
  insuranceDetails: z.object({ policyNumber: z.string().optional(), expiryDate: z.string().optional(), insuranceCompany: z.string().optional() }).optional(),
  registrationDate: z.string().optional(),
  isActive: z.boolean().optional()
})

export const updateVehicleSchema = createVehicleSchema.partial();

// ============================================================================
// MECHANIC SCHEMAS
// ============================================================================

export const createMechanicSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  shortName: z.string().optional(),
  contactInfo: z.object({ phone: z.string().optional(), mobile: z.string().optional() }).optional(),
  specialization: z.string().optional(),
  chargeRate: z.number().min(0).optional(),
  isActive: z.boolean().optional()
})

export const updateMechanicSchema = createMechanicSchema.partial();

// ============================================================================
// STAFF (EMPLOYEE) SCHEMAS
// ============================================================================

export const createEmployeeSchema = z.object({
  employeeName: z.string().min(1, 'Employee name is required'),
  employeeCode: z.string().optional(),
  designation: z.string().optional(),
  department: z.string().optional(),
  contactInfo: z.object({ phone: z.string().optional(), mobile: z.string().optional(), email: z.string().optional() }).optional(),
  dateOfJoining: z.string().optional(),
  salary: z.number().min(0).optional(),
  isActive: z.boolean().optional()
})

export const updateEmployeeSchema = createEmployeeSchema.partial();

// ============================================================================
// STAFF SCHEMAS (APP_MAST_Staff)
// ============================================================================

export const createStaffSchema = z.object({
  staffName: z.string().min(1, 'Staff name is required').max(100, 'Maximum 100 characters'),
  staffCode: z.string().max(50).optional(),
  designation: z.string().max(50).optional(),
  department: z.string().max(50).optional(),
  email: z.string().email('Invalid email').max(100).optional(),
  contactInfo: z.object({
    contactPerson: z.string().max(100).optional(),
    phone: z.string().max(25).optional(),
    mobile: z.string().max(25).optional(),
    email: z.string().email('Invalid email').max(100).optional(),
    addressLine1: z.string().max(100).optional(),
    addressLine2: z.string().max(100).optional(),
    city: z.string().max(50).optional(),
    state: z.string().max(50).optional(),
    pinCode: z.string().max(10).optional()
  }).optional(),
  joiningDate: z.string().optional(),
  salary: z.number().min(0).optional(),
  emergencyContact: z.string().max(100).optional(),
  notes: z.string().optional(),
  accCode: z.string().optional(),
  accName: z.string().max(200).optional(),
  isActive: z.boolean().optional()
})

export const updateStaffSchema = createStaffSchema.partial()

export const createStaffWithUserSchema = z.object({
  // User account fields
  email: z.string().email('Invalid email').max(100, 'Maximum 100 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(50, 'Maximum 50 characters'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits').max(15, 'Maximum 15 digits'),
  groupId: z.enum(['GRP002', 'GRP003', 'GRP004', 'GRP005'], {
    errorMap: () => ({ message: 'Invalid role. Must be Owner, Manager, Office Staff, or Delivery Man' })
  }),

  // Staff profile fields
  staffName: z.string().min(1, 'Staff name is required').max(100, 'Maximum 100 characters'),
  staffCode: z.string().max(50).optional(),
  designation: z.string().max(50).optional(),
  department: z.string().max(50).optional(),
  joiningDate: z.string().optional(),
  salary: z.number().min(0).optional(),
  emergencyContact: z.string().max(100).optional(),
  notes: z.string().optional(),

  // Address fields
  addressLine1: z.string().max(100).optional(),
  addressLine2: z.string().max(100).optional(),
  city: z.string().max(50).optional(),
  state: z.string().max(50).optional(),
  pinCode: z.string().max(10).optional()
})

export const updateStaffRoleSchema = z.object({
  groupId: z.enum(['GRP002', 'GRP003', 'GRP004', 'GRP005'], {
    errorMap: () => ({ message: 'Invalid role. Must be Owner, Manager, Office Staff, or Delivery Man' })
  })
})

// ============================================================================
// AREA SCHEMAS (Legacy DB: APP_MAST_Areas)
// ============================================================================

export const createAreaSchema = z.object({
  areaName: z.string().min(1, 'Area name is required').max(100, 'Maximum 100 characters'),
  coolieCharge: z.preprocess(
    (val) => {
      if (val === undefined || val === null || val === '') return undefined
      const num = typeof val === 'string' ? parseFloat(val) : val
      return isNaN(num as number) ? undefined : num
    },
    z.number().optional()
  ),
  deliveryCharge: z.preprocess(
    (val) => {
      if (val === undefined || val === null || val === '') return undefined
      const num = typeof val === 'string' ? parseFloat(val) : val
      return isNaN(num as number) ? undefined : num
    },
    z.number().optional()
  ),
  activeFlag: z.enum(['Y', 'N']).optional().default('Y')
})

export const updateAreaSchema = createAreaSchema.partial();
