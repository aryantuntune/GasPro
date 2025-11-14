import { Request, Response, NextFunction } from 'express'
import { GroupsPrismaService } from '../services/groups-prisma.service'
import { createGroupSchema, updateGroupSchema } from '../schemas/validation'

const service = new GroupsPrismaService()

export class GroupsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const data = createGroupSchema.parse(req.body)
      const id = await service.createGroup(user.companyCode.toString(), user.userId, data)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const groups = await service.getGroups()
      res.status(200).json({ success: true, data: groups })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { groupId } = req.params
      const user = (req as any).user
      const updates = updateGroupSchema.parse(req.body)
      await service.updateGroup(user.companyCode.toString(), user.userId, groupId, updates)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { groupId } = req.params
      const user = (req as any).user
      await service.deleteGroup(user.companyCode.toString(), user.userId, groupId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { groupId } = req.params
      const group = await service.getGroupById(groupId)
      res.status(200).json({ success: true, data: group })
    } catch (err) { next(err) }
  }
}
