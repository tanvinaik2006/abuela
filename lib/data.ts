import 'server-only';
import prisma from './prisma';
import type { Recipe as PrismaRecipe, User } from '@prisma/client';

export type Recipe = PrismaRecipe & { author: User | null };

export { CATEGORIES, CUISINES, DIFFICULTIES, DIFFICULTY_COLORS, formatTime } from './constants';

export async function getRecipeById(id: string) {
  return prisma.recipe.findUnique({
    where: { id },
    include: { author: true }
  });
}

export async function getPublicRecipes() {
  return prisma.recipe.findMany({
    where: { isPublic: true },
    include: { author: true },
    orderBy: { createdAt: 'desc' }
  });
}

export async function searchRecipes(query: string) {
  return prisma.recipe.findMany({
    where: {
      isPublic: true,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { lovedOneName: { contains: query, mode: 'insensitive' } },
        { cuisine: { contains: query, mode: 'insensitive' } },
        { category: { contains: query, mode: 'insensitive' } },
      ]
    },
    include: { author: true },
    orderBy: { createdAt: 'desc' }
  });
}

export async function getUserRecipes(userId: string) {
  return prisma.recipe.findMany({
    where: { authorId: userId },
    include: { author: true },
    orderBy: { createdAt: 'desc' }
  });
}

