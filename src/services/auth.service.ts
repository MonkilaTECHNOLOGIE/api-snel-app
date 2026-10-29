import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { Role } from '@prisma/client';
export async function register(input: {fullName:string;email:string;password:string;roles?:Role[]}) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const roles = [...new Set(input.roles?.length ? input.roles : [Role.LECTEUR])];
  const user = await prisma.user.create({data:{fullName:input.fullName,email:input.email.toLowerCase(),passwordHash,roles:{create:roles.map(role=>({role}))}},select:{id:true,fullName:true,email:true,roles:{select:{role:true}},createdAt:true}});
  return user;
}
export async function login(email:string,password:string) {
  const user = await prisma.user.findUnique({where:{email:email.toLowerCase()},include:{roles:{select:{role:true}}}});
  if (!user || user.status !== 'ACTIVE' || !(await bcrypt.compare(password,user.passwordHash))) throw Object.assign(new Error('Identifiants invalides'),{status:401});
  const roles = user.roles.map(({role})=>role);
  const token = jwt.sign({id:user.id},process.env.JWT_SECRET!,{expiresIn:(process.env.JWT_EXPIRES_IN || '8h') as jwt.SignOptions['expiresIn']});
  return {token,user:{id:user.id,fullName:user.fullName,email:user.email,roles}};
}
