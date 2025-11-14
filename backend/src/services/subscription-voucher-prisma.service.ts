import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'
import { ConsumersPrismaService } from './consumers-prisma.service'
import { SVParametersPrismaService } from './sv-parameters-prisma.service'

interface SVFormData {
  // Consumer Details
  consumerName: string
  mobileNumber1?: string
  mobileNumber2?: string
  addressLine1?: string
  addressLine2?: string
  addressLine3?: string
  taluka?: string
  pinCode?: string
  state?: string
  aadharCardNumber?: string
  panCardNumber?: string

  // SV Details (optional - can be filled during creation or later)
  consumerNumber?: string
  svNumber?: string
  svDate?: string

  // SV Configuration
  cylinderTypeParameterId: string
  connectionOptionParameterId: string
}

interface SVBillItem {
  itemDescription: string
  itemType: string
  productId?: number
  quantity: number
  rate: number
  amount: number
  taxRate?: number
  taxAmount?: number
  totalAmount: number
}

interface SVBillCalculation {
  items: SVBillItem[]
  subTotal: number
  taxAmount: number
  totalAmount: number
}

interface PaymentData {
  paymentMethod: 'UPI' | 'BANK' | 'CASH'
  transactionId?: string
  bankAccountId?: string
  staffId?: number
}

interface CompletionData {
  consumerNumber?: string
  svNumber?: string
  svDate?: string
  areaId?: string
}

export class SubscriptionVoucherPrismaService {
  private audit = new AuditPrismaService()
  private consumerService = new ConsumersPrismaService()
  private parametersService = new SVParametersPrismaService()

  /**
   * Validate SV form data
   */
  private validateSVFormData(formData: SVFormData): void {
    // Consumer Name is required
    if (!formData.consumerName || formData.consumerName.trim() === '') {
      throw createError('Consumer Name is required', 400)
    }

    // Mobile Number 1 is required and must be valid
    if (!formData.mobileNumber1 || formData.mobileNumber1.trim() === '') {
      throw createError('Mobile Number 1 is required', 400)
    }
    if (!/^\d{10}$/.test(formData.mobileNumber1.trim())) {
      throw createError('Mobile Number 1 must be exactly 10 digits', 400)
    }

    // Mobile Number 2 validation (if provided)
    if (formData.mobileNumber2 && formData.mobileNumber2.trim() !== '') {
      if (!/^\d{10}$/.test(formData.mobileNumber2.trim())) {
        throw createError('Mobile Number 2 must be exactly 10 digits', 400)
      }
    }

    // Address fields are required
    if (!formData.addressLine1 || formData.addressLine1.trim() === '') {
      throw createError('Address Line 1 is required', 400)
    }
    if (!formData.addressLine2 || formData.addressLine2.trim() === '') {
      throw createError('Address Line 2 is required', 400)
    }
    if (!formData.addressLine3 || formData.addressLine3.trim() === '') {
      throw createError('Address Line 3 is required', 400)
    }

    // Taluka is required
    if (!formData.taluka || formData.taluka.trim() === '') {
      throw createError('Taluka is required', 400)
    }

    // Pin Code is required and must be valid (6 digits)
    if (!formData.pinCode || formData.pinCode.trim() === '') {
      throw createError('Pin Code is required', 400)
    }
    if (!/^\d{6}$/.test(formData.pinCode.trim())) {
      throw createError('Pin Code must be exactly 6 digits', 400)
    }

    // State is required
    if (!formData.state || formData.state.trim() === '') {
      throw createError('State is required', 400)
    }

    // Aadhar Card Number is required and must be valid (12 digits)
    if (!formData.aadharCardNumber || formData.aadharCardNumber.trim() === '') {
      throw createError('Aadhar Card Number is required', 400)
    }
    if (!/^\d{12}$/.test(formData.aadharCardNumber.trim())) {
      throw createError('Aadhar Card Number must be exactly 12 digits', 400)
    }

    // PAN Card Number is required and must be valid (10 alphanumeric)
    if (!formData.panCardNumber || formData.panCardNumber.trim() === '') {
      throw createError('PAN Card Number is required', 400)
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(formData.panCardNumber.trim().toUpperCase())) {
      throw createError('PAN Card Number must be in valid format (e.g., ABCDE1234F)', 400)
    }

    // Cylinder type and connection option are required
    if (!formData.cylinderTypeParameterId) {
      throw createError('Cylinder Type must be selected', 400)
    }
    if (!formData.connectionOptionParameterId) {
      throw createError('Connection Option must be selected', 400)
    }
  }

  /**
   * Calculate bill for SV based on selected parameters
   */
  async calculateBill(
    companyCode: number,
    branchCode: number,
    connectionOptionId: string
  ): Promise<SVBillCalculation> {
    // Get bill items configuration
    const billItemParams = await this.parametersService.getBillItemsConfig(
      companyCode,
      branchCode,
      connectionOptionId
    )

    const items: SVBillItem[] = billItemParams.map(param => {
      const quantity = param.quantity || 1
      const rate = param.basePrice || 0
      const amount = rate * quantity
      const taxRate = 0 // Can be configured
      const taxAmount = 0 // Can be calculated if needed
      const totalAmount = amount + taxAmount

      return {
        itemDescription: param.parameterName,
        itemType: param.parameterCode,
        productId: param.productId,
        quantity,
        rate,
        amount,
        taxRate,
        taxAmount,
        totalAmount
      }
    })

    const subTotal = items.reduce((sum, item) => sum + item.amount, 0)
    const taxAmount = items.reduce((sum, item) => sum + (item.taxAmount || 0), 0)
    const totalAmount = subTotal + taxAmount

    return {
      items,
      subTotal,
      taxAmount,
      totalAmount
    }
  }

  /**
   * Create a new subscription voucher
   */
  async createSV(
    companyId: string,
    userId: string,
    formData: SVFormData
  ): Promise<string> {
    // Validate form data
    this.validateSVFormData(formData)

    return await prisma.$transaction(async (tx) => {
      const companyCode = parseInt(companyId)
      const branchCode = 1

      // Calculate bill
      const billCalc = await this.calculateBill(
        companyCode,
        branchCode,
        formData.connectionOptionParameterId
      )

      // Use provided SV number or auto-generate
      let svNumber: string | null = null
      if (formData.svNumber && formData.svNumber.trim() !== '') {
        svNumber = formData.svNumber
      } else {
        // Auto-generate only if not provided
        const svCount = await tx.aPP_TRANS_SubscriptionVouchers.count({
          where: {
            CompanyCode: companyCode,
            BranchCode: branchCode
          }
        })
        svNumber = `SV${String(svCount + 1).padStart(6, '0')}`
      }

      // Use provided SV date or default to today
      const svDate = formData.svDate ? new Date(formData.svDate) : new Date()

      // Use provided consumer number or leave null
      const consumerNumber = formData.consumerNumber && formData.consumerNumber.trim() !== ''
        ? formData.consumerNumber
        : null

      // Create SV
      const sv = await tx.aPP_TRANS_SubscriptionVouchers.create({
        data: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          SVNumber: svNumber,
          SVDate: svDate,
          ConsumerNumber: consumerNumber,
          ConsumerName: formData.consumerName,
          MobileNumber1: formData.mobileNumber1,
          MobileNumber2: formData.mobileNumber2,
          AddressLine1: formData.addressLine1,
          AddressLine2: formData.addressLine2,
          AddressLine3: formData.addressLine3,
          Taluka: formData.taluka,
          PinCode: formData.pinCode,
          State: formData.state,
          AadharCardNumber: formData.aadharCardNumber,
          PanCardNumber: formData.panCardNumber,
          CylinderTypeParameterID: BigInt(formData.cylinderTypeParameterId),
          ConnectionOptionParameterID: BigInt(formData.connectionOptionParameterId),
          SubTotal: billCalc.subTotal,
          TaxAmount: billCalc.taxAmount,
          TotalAmount: billCalc.totalAmount,
          PaymentStatus: 'PENDING',
          Status: 'DRAFT',
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // Create bill items
      for (let i = 0; i < billCalc.items.length; i++) {
        const item = billCalc.items[i]
        await tx.aPP_TRANS_SVBillItems.create({
          data: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            SVID: sv.SVID,
            LineItemID: i + 1,
            ItemDescription: item.itemDescription,
            ItemType: item.itemType,
            ProductID: item.productId,
            Quantity: item.quantity,
            Rate: item.rate,
            Amount: item.amount,
            TaxRate: item.taxRate,
            TaxAmount: item.taxAmount,
            TotalAmount: item.totalAmount,
            createdid: userId,
            createddate: new Date()
          }
        })
      }

      await this.audit.logCreatePrisma(
        tx,
        companyId,
        userId,
        'subscription_vouchers',
        sv.SVID.toString(),
        sv
      )

      return sv.SVID.toString()
    })
  }

  /**
   * Get SV by ID
   */
  async getSV(companyId: string, svId: string): Promise<any> {
    const companyCode = parseInt(companyId)

    const sv = await prisma.aPP_TRANS_SubscriptionVouchers.findFirst({
      where: {
        CompanyCode: companyCode,
        SVID: BigInt(svId)
      }
    })

    if (!sv) {
      throw createError('Subscription Voucher not found', 404)
    }

    const billItems = await prisma.aPP_TRANS_SVBillItems.findMany({
      where: {
        CompanyCode: companyCode,
        SVID: BigInt(svId)
      },
      orderBy: {
        LineItemID: 'asc'
      }
    })

    return {
      id: sv.SVID.toString(),
      svNumber: sv.SVNumber,
      svDate: sv.SVDate,
      consumerNumber: sv.ConsumerNumber,
      consumerId: sv.ConsumerID,
      consumerDetails: {
        consumerName: sv.ConsumerName,
        mobileNumber1: sv.MobileNumber1,
        mobileNumber2: sv.MobileNumber2,
        addressLine1: sv.AddressLine1,
        addressLine2: sv.AddressLine2,
        addressLine3: sv.AddressLine3,
        taluka: sv.Taluka,
        pinCode: sv.PinCode,
        state: sv.State,
        aadharCardNumber: sv.AadharCardNumber,
        panCardNumber: sv.PanCardNumber
      },
      cylinderTypeParameterId: sv.CylinderTypeParameterID.toString(),
      connectionOptionParameterId: sv.ConnectionOptionParameterID.toString(),
      billItems: billItems.map(item => ({
        lineItemId: item.LineItemID,
        itemDescription: item.ItemDescription,
        itemType: item.ItemType,
        productId: item.ProductID,
        quantity: item.Quantity,
        rate: parseFloat(item.Rate.toString()),
        amount: parseFloat(item.Amount.toString()),
        taxRate: item.TaxRate ? parseFloat(item.TaxRate.toString()) : undefined,
        taxAmount: item.TaxAmount ? parseFloat(item.TaxAmount.toString()) : undefined,
        totalAmount: parseFloat(item.TotalAmount.toString())
      })),
      subTotal: parseFloat(sv.SubTotal.toString()),
      taxAmount: parseFloat(sv.TaxAmount.toString()),
      totalAmount: parseFloat(sv.TotalAmount.toString()),
      paymentStatus: sv.PaymentStatus,
      paymentMethod: sv.PaymentMethod,
      transactionId: sv.TransactionID,
      bankAccountId: sv.BankAccountID?.toString(),
      staffId: sv.StaffID,
      status: sv.Status,
      createdAt: sv.createddate,
      createdBy: sv.createdid
    }
  }

  /**
   * Process payment for SV
   */
  async processPayment(
    companyId: string,
    userId: string,
    svId: string,
    paymentData: PaymentData
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const companyCode = parseInt(companyId)

      const sv = await tx.aPP_TRANS_SubscriptionVouchers.findFirst({
        where: {
          CompanyCode: companyCode,
          SVID: BigInt(svId)
        }
      })

      if (!sv) {
        throw createError('Subscription Voucher not found', 404)
      }

      if (sv.PaymentStatus === 'PAID') {
        throw createError('Payment already completed', 400)
      }

      // Validate payment method requirements
      if (paymentData.paymentMethod === 'CASH') {
        if (!paymentData.staffId) {
          throw createError('Staff member is required for cash payments', 400)
        }
        // Verify staff exists and is active
        const staff = await tx.aPP_MAST_Staff.findFirst({
          where: {
            CompanyCode: companyCode,
            StaffID: paymentData.staffId,
            IsActive: true
          }
        })
        if (!staff) {
          throw createError('Invalid or inactive staff member', 400)
        }
      }

      if (paymentData.paymentMethod === 'UPI' || paymentData.paymentMethod === 'BANK') {
        if (!paymentData.bankAccountId) {
          throw createError('Bank account is required for UPI/Bank payments', 400)
        }
        if (!paymentData.transactionId) {
          throw createError('Transaction ID is required for UPI/Bank payments', 400)
        }
        // Verify bank account exists and is active
        const bank = await tx.aPP_MAST_BankAccounts.findFirst({
          where: {
            CompanyCode: companyCode,
            BankAccountID: BigInt(paymentData.bankAccountId),
            IsActive: true
          }
        })
        if (!bank) {
          throw createError('Invalid or inactive bank account', 400)
        }
      }

      // Update SV with payment info
      const updated = await tx.aPP_TRANS_SubscriptionVouchers.update({
        where: {
          CompanyCode_BranchCode_SVID: {
            CompanyCode: companyCode,
            BranchCode: sv.BranchCode,
            SVID: BigInt(svId)
          }
        },
        data: {
          PaymentStatus: 'PAID',
          PaymentMethod: paymentData.paymentMethod,
          TransactionID: paymentData.transactionId,
          BankAccountID: paymentData.bankAccountId ? BigInt(paymentData.bankAccountId) : null,
          StaffID: paymentData.staffId,
          Status: 'HALF_COMPLETE',
          updatedid: userId,
          updateddate: new Date()
        }
      })

      // TODO: Create ledger entries based on payment method
      // - For UPI/Bank: Create entry in bank ledger
      // - For Cash: Create entry in cash ledger and staff transaction

      await this.audit.logUpdatePrisma(
        tx,
        companyId,
        userId,
        'subscription_vouchers',
        svId,
        sv,
        updated
      )
    })
  }

  /**
   * Complete SV and create consumer
   */
  async completeSV(
    companyId: string,
    userId: string,
    svId: string,
    completionData: {
      consumerNumber?: string
      svNumber?: string
      svDate?: string
    }
  ): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const companyCode = parseInt(companyId)

      const sv = await tx.aPP_TRANS_SubscriptionVouchers.findFirst({
        where: {
          CompanyCode: companyCode,
          SVID: BigInt(svId)
        }
      })

      if (!sv) {
        throw createError('Subscription Voucher not found', 404)
      }

      if (sv.PaymentStatus !== 'PAID') {
        throw createError('Payment not completed', 400)
      }

      if (sv.Status === 'COMPLETED') {
        throw createError('SV already completed', 400)
      }

      // Validate required completion fields
      if (!completionData.consumerNumber) {
        throw createError('Consumer Number is required for completion', 400)
      }

      if (!completionData.svNumber) {
        throw createError('SV Number is required for completion', 400)
      }

      // Create consumer
      const consumerId = await this.consumerService.createConsumer(companyId, userId, {
        name: sv.ConsumerName,
        addressInfo: {
          addressLine1: sv.AddressLine1,
          addressLine2: sv.AddressLine2,
          addressLine3: sv.AddressLine3,
          pinCode: sv.PinCode ? parseInt(sv.PinCode) : undefined
        },
        contactInfo: {
          mobile: sv.MobileNumber1
        }
      })

      // Use provided values instead of auto-generating
      const consumerNumber = completionData.consumerNumber
      const svNumber = completionData.svNumber
      const svDate = completionData.svDate ? new Date(completionData.svDate) : sv.SVDate

      // Update SV status
      await tx.aPP_TRANS_SubscriptionVouchers.update({
        where: {
          CompanyCode_BranchCode_SVID: {
            CompanyCode: companyCode,
            BranchCode: sv.BranchCode,
            SVID: BigInt(svId)
          }
        },
        data: {
          ConsumerID: consumerId,
          ConsumerNumber: consumerNumber,
          SVNumber: svNumber,
          SVDate: svDate,
          Status: 'COMPLETED',
          updatedid: userId,
          updateddate: new Date()
        }
      })

      return consumerId
    })
  }

  /**
   * Get all SVs for a company
   */
  async getAllSVs(companyCode: number, branchCode: number): Promise<any[]> {
    const svs = await prisma.aPP_TRANS_SubscriptionVouchers.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        createddate: 'desc'
      }
    })

    return svs.map(sv => ({
      id: sv.SVID.toString(),
      svNumber: sv.SVNumber,
      svDate: sv.SVDate,
      consumerName: sv.ConsumerName,
      consumerNumber: sv.ConsumerNumber,
      mobileNumber1: sv.MobileNumber1,
      totalAmount: parseFloat(sv.TotalAmount.toString()),
      paymentStatus: sv.PaymentStatus,
      status: sv.Status,
      createdAt: sv.createddate
    }))
  }
}
