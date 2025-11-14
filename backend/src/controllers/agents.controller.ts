import { Request, Response, NextFunction } from 'express'
import { AgentsPrismaService } from '../services/agents-prisma.service'
import { createAgentSchema, updateAgentSchema } from '../schemas/validation'

const service = new AgentsPrismaService()

export class AgentsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const data = createAgentSchema.parse(req.body)
      const id = await service.createAgent(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getAgents(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, agentId } = req.params
      const user = (req as any).user
      const updates = updateAgentSchema.parse(req.body)
      await service.updateAgent(companyId, user.userId, agentId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, agentId } = req.params
      const user = (req as any).user
      await service.deleteAgent(companyId, user.userId, agentId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }
}
