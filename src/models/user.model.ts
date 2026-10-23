import { prisma } from '../config/prisma';
export const userModel = { name: 'users', delegate: prisma.user };
