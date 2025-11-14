import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class EmployeesPrismaService {
  private audit = new AuditPrismaService()

  async createEmployee(companyId: string, userId: string, data: any): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const employee = await tx.app_MAST_Employees.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1, // Default branch
          EmployeeID: data.employeeId || undefined, // Let database auto-generate if not provided
          EmployeeName: data.employeeName,
          EmployeeCode: data.employeeCode,
          Designation: data.designation,
          Department: data.department,
          ContactPerson: data.contactInfo?.contactPerson,
          Phone: data.contactInfo?.phone,
          Mobile: data.contactInfo?.mobile,
          Email: data.contactInfo?.email,
          AddressLine1: data.contactInfo?.addressLine1,
          AddressLine2: data.contactInfo?.addressLine2,
          City: data.contactInfo?.city,
          State: data.contactInfo?.state,
          PinCode: data.contactInfo?.pinCode,
          DateOfJoining: data.dateOfJoining ? new Date(data.dateOfJoining) : null,
          Salary: data.salary || 0,
          IsActive: data.isActive ?? true,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logCreatePrisma(tx, companyId, userId, 'employees', employee.EmployeeID.toString(), employee)
      return employee.EmployeeID
    })
  }

  async getEmployees(companyCode: number, branchCode: number): Promise<any[]> {
    const employees = await prisma.aPP_MAST_Employees.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        EmployeeName: 'asc'
      }
    })

    return employees.map(employee => ({
      id: employee.EmployeeID,
      employeeName: employee.EmployeeName,
      employeeCode: employee.EmployeeCode,
      designation: employee.Designation,
      department: employee.Department,
      contactInfo: {
        contactPerson: employee.ContactPerson,
        phone: employee.Phone,
        mobile: employee.Mobile,
        email: employee.Email,
        addressLine1: employee.AddressLine1,
        addressLine2: employee.AddressLine2,
        city: employee.City,
        state: employee.State,
        pinCode: employee.PinCode
      },
      dateOfJoining: employee.DateOfJoining,
      salary: employee.Salary,
      isActive: employee.IsActive,
      createdAt: employee.createddate,
      createdBy: employee.createdid,
      lastModifiedAt: employee.updateddate,
      lastModifiedBy: employee.updatedid
    }))
  }

  async updateEmployee(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingEmployee = await tx.app_MAST_Employees.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          EmployeeID: parseInt(id)
        }
      })

      if (!existingEmployee) {
        throw createError('Employee not found', 404)
      }

      const updatedEmployee = await tx.app_MAST_Employees.update({
        where: {
          CompanyCode_EmployeeID: {
            CompanyCode: parseInt(companyId),
            EmployeeID: parseInt(id)
          }
        },
        data: {
          EmployeeName: updates.employeeName,
          EmployeeCode: updates.employeeCode,
          Designation: updates.designation,
          Department: updates.department,
          ContactPerson: updates.contactInfo?.contactPerson,
          Phone: updates.contactInfo?.phone,
          Mobile: updates.contactInfo?.mobile,
          Email: updates.contactInfo?.email,
          AddressLine1: updates.contactInfo?.addressLine1,
          AddressLine2: updates.contactInfo?.addressLine2,
          City: updates.contactInfo?.city,
          State: updates.contactInfo?.state,
          PinCode: updates.contactInfo?.pinCode,
          DateOfJoining: updates.dateOfJoining ? new Date(updates.dateOfJoining) : null,
          Salary: updates.salary,
          IsActive: updates.isActive,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'employees', id, existingEmployee, updatedEmployee)
    })
  }

  async deleteEmployee(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingEmployee = await tx.app_MAST_Employees.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          EmployeeID: parseInt(id)
        }
      })

      if (!existingEmployee) {
        throw createError('Employee not found', 404)
      }

      // Check if employee has associated transactions
      const transactionCount = await tx.app_TRANS_AccTransDetails.count({
        where: {
          CompanyCode: parseInt(companyId),
          EmployeeID: parseInt(id)
        }
      })

      if (transactionCount > 0) {
        throw createError('Cannot delete employee with associated transactions', 400)
      }

      await tx.app_MAST_Employees.delete({
        where: {
          CompanyCode_EmployeeID: {
            CompanyCode: parseInt(companyId),
            EmployeeID: parseInt(id)
          }
        }
      })

      await this.audit.logDeletePrisma(tx, companyId, userId, 'employees', id, existingEmployee)
    })
  }

  async getEmployeeById(companyId: string, id: string): Promise<any> {
    const employee = await prisma.aPP_MAST_Employees.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        EmployeeID: parseInt(id)
      }
    })

    if (!employee) {
      throw createError('Employee not found', 404)
    }

    return {
      id: employee.EmployeeID,
      employeeName: employee.EmployeeName,
      employeeCode: employee.EmployeeCode,
      designation: employee.Designation,
      department: employee.Department,
      contactInfo: {
        contactPerson: employee.ContactPerson,
        phone: employee.Phone,
        mobile: employee.Mobile,
        email: employee.Email,
        addressLine1: employee.AddressLine1,
        addressLine2: employee.AddressLine2,
        city: employee.City,
        state: employee.State,
        pinCode: employee.PinCode
      },
      dateOfJoining: employee.DateOfJoining,
      salary: employee.Salary,
      isActive: employee.IsActive,
      createdAt: employee.createddate,
      createdBy: employee.createdid,
      lastModifiedAt: employee.updateddate,
      lastModifiedBy: employee.updatedid
    }
  }

  async getEmployeePerformance(companyId: string, employeeId: string, fromDate: Date, toDate: Date): Promise<{
    totalTransactions: number
    totalAmount: number
    averageTransactionAmount: number
    department: string
    designation: string
  }> {
    const employee = await this.getEmployeeById(companyId, employeeId)
    
    const transactions = await prisma.aPP_TRANS_AccTransDetails.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        EmployeeID: parseInt(employeeId),
        TransactionDate: {
          gte: fromDate,
          lte: toDate
        }
      }
    })

    const totalTransactions = transactions.length
    const totalAmount = transactions.reduce((sum, t) => sum + t.DebitAmount + t.CreditAmount, 0)

    return {
      totalTransactions,
      totalAmount,
      averageTransactionAmount: totalTransactions > 0 ? totalAmount / totalTransactions : 0,
      department: employee.department,
      designation: employee.designation
    }
  }
}



