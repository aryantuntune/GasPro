import prisma from '../config/prisma'
import { AuditPrismaService } from './audit-prisma.service'
import { createError } from '../middleware/errorHandler'

export class AgentsPrismaService {
  private audit = new AuditPrismaService()

  async createAgent(companyId: string, userId: string, data: any): Promise<number> {
    return await prisma.$transaction(async (tx) => {
      const agent = await tx.app_MAST_Agents.create({
        data: {
          CompanyCode: parseInt(companyId),
          BranchCode: 1, // Default branch
          AgentID: data.agentId || undefined, // Let database auto-generate if not provided
          AgentName: data.name,
          ShortName: data.shortName,
          AgentCode: data.agentCode,
          ContactPerson: data.contactInfo?.contactPerson,
          Phone: data.contactInfo?.phone,
          Mobile: data.contactInfo?.mobile,
          Email: data.contactInfo?.email,
          AddressLine1: data.addressInfo?.addressLine1,
          AddressLine2: data.addressInfo?.addressLine2,
          City: data.addressInfo?.city,
          State: data.addressInfo?.state,
          PinCode: data.addressInfo?.pinCode,
          CommissionRate: data.commissionRate || 0,
          IsActive: data.isActive ?? true,
          createdid: userId,
          createddate: new Date(),
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logCreatePrisma(tx, companyId, userId, 'agents', agent.AgentID.toString(), agent)
      return agent.AgentID
    })
  }

  async getAgents(companyCode: number, branchCode: number): Promise<any[]> {
    const agents = await prisma.aPP_MAST_Agents.findMany({
      where: {
        CompanyCode: companyCode,
        BranchCode: branchCode
      },
      orderBy: {
        AgentName: 'asc'
      }
    })

    return agents.map(agent => ({
      id: agent.AgentID,
      name: agent.AgentName,
      shortName: agent.ShortName,
      agentCode: agent.AgentCode,
      contactInfo: {
        contactPerson: agent.ContactPerson,
        phone: agent.Phone,
        mobile: agent.Mobile,
        email: agent.Email
      },
      addressInfo: {
        addressLine1: agent.AddressLine1,
        addressLine2: agent.AddressLine2,
        city: agent.City,
        state: agent.State,
        pinCode: agent.PinCode
      },
      commissionRate: agent.CommissionRate,
      isActive: agent.IsActive,
      createdAt: agent.createddate,
      createdBy: agent.createdid,
      lastModifiedAt: agent.updateddate,
      lastModifiedBy: agent.updatedid
    }))
  }

  async updateAgent(companyId: string, userId: string, id: string, updates: any): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingAgent = await tx.app_MAST_Agents.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          AgentID: parseInt(id)
        }
      })

      if (!existingAgent) {
        throw createError('Agent not found', 404)
      }

      const updatedAgent = await tx.app_MAST_Agents.update({
        where: {
          CompanyCode_AgentID: {
            CompanyCode: parseInt(companyId),
            AgentID: parseInt(id)
          }
        },
        data: {
          AgentName: updates.name,
          ShortName: updates.shortName,
          AgentCode: updates.agentCode,
          ContactPerson: updates.contactInfo?.contactPerson,
          Phone: updates.contactInfo?.phone,
          Mobile: updates.contactInfo?.mobile,
          Email: updates.contactInfo?.email,
          AddressLine1: updates.addressInfo?.addressLine1,
          AddressLine2: updates.addressInfo?.addressLine2,
          City: updates.addressInfo?.city,
          State: updates.addressInfo?.state,
          PinCode: updates.addressInfo?.pinCode,
          CommissionRate: updates.commissionRate,
          IsActive: updates.isActive,
          updatedid: userId,
          updateddate: new Date()
        }
      })

      await this.audit.logUpdatePrisma(tx, companyId, userId, 'agents', id, existingAgent, updatedAgent)
    })
  }

  async deleteAgent(companyId: string, userId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const existingAgent = await tx.app_MAST_Agents.findFirst({
        where: {
          CompanyCode: parseInt(companyId),
          AgentID: parseInt(id)
        }
      })

      if (!existingAgent) {
        throw createError('Agent not found', 404)
      }

      // Check if agent has associated consumers
      const consumerCount = await tx.app_MAST_Consumers.count({
        where: {
          CompanyCode: parseInt(companyId),
          AgentID: parseInt(id)
        }
      })

      if (consumerCount > 0) {
        throw createError('Cannot delete agent with associated consumers', 400)
      }

      await tx.app_MAST_Agents.delete({
        where: {
          CompanyCode_AgentID: {
            CompanyCode: parseInt(companyId),
            AgentID: parseInt(id)
          }
        }
      })

      await this.audit.logDeletePrisma(tx, companyId, userId, 'agents', id, existingAgent)
    })
  }

  async getAgentById(companyId: string, id: string): Promise<any> {
    const agent = await prisma.aPP_MAST_Agents.findFirst({
      where: {
        CompanyCode: parseInt(companyId),
        AgentID: parseInt(id)
      }
    })

    if (!agent) {
      throw createError('Agent not found', 404)
    }

    return {
      id: agent.AgentID,
      name: agent.AgentName,
      shortName: agent.ShortName,
      agentCode: agent.AgentCode,
      contactInfo: {
        contactPerson: agent.ContactPerson,
        phone: agent.Phone,
        mobile: agent.Mobile,
        email: agent.Email
      },
      addressInfo: {
        addressLine1: agent.AddressLine1,
        addressLine2: agent.AddressLine2,
        city: agent.City,
        state: agent.State,
        pinCode: agent.PinCode
      },
      commissionRate: agent.CommissionRate,
      isActive: agent.IsActive,
      createdAt: agent.createddate,
      createdBy: agent.createdid,
      lastModifiedAt: agent.updateddate,
      lastModifiedBy: agent.updatedid
    }
  }

  async getAgentPerformance(companyId: string, agentId: string, fromDate: Date, toDate: Date): Promise<{
    totalSales: number
    totalCommission: number
    consumerCount: number
    averageSalePerConsumer: number
  }> {
    // Get agent's consumers
    const consumers = await prisma.aPP_MAST_Consumers.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        AgentID: parseInt(agentId)
      }
    })

    const consumerIds = consumers.map(c => c.ConsumerID)

    // Get sales data for these consumers
    const salesData = await prisma.aPP_TRANS_SalesTrans.findMany({
      where: {
        CompanyCode: parseInt(companyId),
        ConsumerID: {
          in: consumerIds
        },
        TransactionDate: {
          gte: fromDate,
          lte: toDate
        }
      }
    })

    const totalSales = salesData.reduce((sum, sale) => sum + sale.TotalAmount, 0)
    const agent = await this.getAgentById(companyId, agentId)
    const totalCommission = totalSales * (agent.commissionRate / 100)

    return {
      totalSales,
      totalCommission,
      consumerCount: consumers.length,
      averageSalePerConsumer: consumers.length > 0 ? totalSales / consumers.length : 0
    }
  }
}



