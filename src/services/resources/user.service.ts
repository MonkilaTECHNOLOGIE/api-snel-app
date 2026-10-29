import { Role } from '@prisma/client';
import { userModel } from '../../models/user.model';
import { parseId } from '../../core/resource.service';
import { z } from 'zod';
const userInput = z.object({
  fullName: z.string().trim().min(2).optional(),
  email: z.string().trim().email().transform(value => value.toLowerCase()).optional(),
  roles: z.array(z.nativeEnum(Role)).min(1).optional(),
  status: z.enum(['ACTIVE','DISABLED']).optional()
}).refine(value => Object.keys(value).length > 0, 'Aucun champ à modifier');
export const userService = {
  async list() { return userModel.delegate.findMany({ select: { id:true, fullName:true, email:true, roles:{select:{role:true}}, status:true, createdAt:true, updatedAt:true }, orderBy: { id:'asc' } }); },
  async update(rawId: unknown, body: unknown) {
    const { roles, ...fields } = userInput.parse(body);
    return userModel.delegate.update({ where: { id: parseId(rawId) }, data: { ...fields, ...(roles ? { roles: { deleteMany: {}, create: [...new Set(roles)].map(role => ({ role })) } } : {}) }, select: { id:true, fullName:true, email:true, roles:{select:{role:true}}, status:true, updatedAt:true } });
  },
};
