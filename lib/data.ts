import 'server-only';
import prisma from './prisma';
import { Prisma } from '@prisma/client';
import type { Recipe as PrismaRecipe, User } from '@prisma/client';

// The Prisma Recipe type with its (optional) author joined, for components to import.
export type Recipe = PrismaRecipe & { author: User | null };

// Re-export constants from the shared constants file
export { CATEGORIES, CUISINES, DIFFICULTIES, DIFFICULTY_COLORS, MAX_TIME_FILTERS, formatTime } from './constants';

const withAuthor = { author: true } as const;
const newestFirst = { createdAt: 'desc' } as const;

/**
 * Returns a recipe only if `viewerId` may see it: public recipes are visible
 * to everyone, private ones only to their author. Otherwise returns null, so
 * callers can show a 404 without revealing that the recipe exists.
 */
export async function getViewableRecipe(id: string, viewerId?: string | null) {
  const recipe = await prisma.recipe.findUnique({ where: { id }, include: withAuthor });
  if (!recipe) return null;
  if (recipe.isPublic) return recipe;
  if (viewerId && recipe.authorId === viewerId) return recipe;
  return null;
}

/** For owner-only pages (e.g. edit), which check `authorId` themselves. */
export async function getRecipeById(id: string) {
  return prisma.recipe.findUnique({ where: { id }, include: withAuthor });
}

export async function getPublicRecipes(take?: number) {
  return prisma.recipe.findMany({
    where: { isPublic: true },
    include: withAuthor,
    orderBy: newestFirst,
    take,
  });
}

/** Most-liked public recipes, for the homepage "Featured" section. */
export async function getFeaturedRecipes(take = 3) {
  return prisma.recipe.findMany({
    where: { isPublic: true },
    include: withAuthor,
    orderBy: [{ likes: 'desc' }, { createdAt: 'desc' }],
    take,
  });
}

export async function countPublicRecipes() {
  return prisma.recipe.count({ where: { isPublic: true } });
}

/** Number of distinct cuisines that have at least one public recipe. */
export async function countPublicCuisines() {
  const groups = await prisma.recipe.groupBy({ by: ['cuisine'], where: { isPublic: true } });
  return groups.length;
}

/** IDs of recipes whose ingredient list contains `query` (case-insensitive substring). */
async function recipeIdsMatchingIngredient(query: string, where: Prisma.Sql) {
  const pattern = `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Recipe"
    WHERE ${where} AND array_to_string(ingredients, ' ') ILIKE ${pattern}
  `;
  return rows.map((r) => r.id);
}

/** Text search across name, description, loved one, cuisine, category, tags and ingredients. */
function textSearchWhere(query: string, ingredientIds: string[]): Prisma.RecipeWhereInput {
  return {
    OR: [
      { title: { contains: query, mode: 'insensitive' } },
      { description: { contains: query, mode: 'insensitive' } },
      { lovedOneName: { contains: query, mode: 'insensitive' } },
      { relationship: { contains: query, mode: 'insensitive' } },
      { cuisine: { contains: query, mode: 'insensitive' } },
      { category: { contains: query, mode: 'insensitive' } },
      { tags: { has: query.toLowerCase() } },
      { id: { in: ingredientIds } },
    ],
  };
}

export async function searchRecipes(query: string) {
  const ingredientIds = await recipeIdsMatchingIngredient(query, Prisma.sql`"isPublic" = true`);
  return prisma.recipe.findMany({
    where: { isPublic: true, ...textSearchWhere(query, ingredientIds) },
    include: withAuthor,
    orderBy: newestFirst,
  });
}

export interface RecipeFilters {
  category?: string;
  cuisine?: string;
  difficulty?: string;
  /** Upper bound on prep + cook time, in minutes. */
  maxTime?: number;
}

export async function getFilteredPublicRecipes({ category, cuisine, difficulty, maxTime }: RecipeFilters) {
  const recipes = await prisma.recipe.findMany({
    where: {
      isPublic: true,
      ...(category && { category }),
      ...(cuisine && { cuisine }),
      ...(difficulty && { difficulty }),
    },
    include: withAuthor,
    orderBy: newestFirst,
  });
  // Total time is prep + cook, which Prisma cannot compare in a `where`.
  return maxTime ? recipes.filter((r) => r.prepTime + r.cookTime <= maxTime) : recipes;
}

/** Public recipes sharing a cuisine or category with the given one. */
export async function getRelatedRecipes(recipe: Pick<PrismaRecipe, 'id' | 'cuisine' | 'category'>, take = 3) {
  return prisma.recipe.findMany({
    where: {
      isPublic: true,
      id: { not: recipe.id },
      OR: [{ cuisine: recipe.cuisine }, { category: recipe.category }],
    },
    include: withAuthor,
    orderBy: [{ likes: 'desc' }, { createdAt: 'desc' }],
    take,
  });
}

/** All of a user's recipes (public and private), optionally narrowed by a search query. */
export async function getUserRecipes(userId: string, query?: string) {
  const q = query?.trim();
  const ingredientIds = q
    ? await recipeIdsMatchingIngredient(q, Prisma.sql`"authorId" = ${userId}`)
    : [];
  return prisma.recipe.findMany({
    where: { authorId: userId, ...(q && textSearchWhere(q, ingredientIds)) },
    include: withAuthor,
    orderBy: newestFirst,
  });
}
