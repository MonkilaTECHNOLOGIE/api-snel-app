import { Role } from '@prisma/client';
import { userModel } from '../../models/user.model';
import { parseId } from '../../core/resource.service';
import { z } from 'zod';
const userInput = z.object({ role: z.nativeEnum(Role).optional(), status: z.enum(['ACTIVE','DISABLED']).optional() }).refine(value => Object.keys(value).length > 0, 'Aucun champ à modifier');
export const userService = {
  async list() { return userModel.delegate.findMany({ select: { id:true, fullName:true, email:true, role:true, status:true, createdAt:true, updatedAt:true }, orderBy: { id:'asc' } }); },
  async update(rawId: unknown, body: unknown) { return userModel.delegate.update({ where: { id: parseId(rawId) }, data: userInput.parse(body), select: { id:true, fullName:true, email:true, role:true, status:true, updatedAt:true } }); },
};
