"use server";

import { z } from "zod";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { CATEGORIES, CUISINES, DIFFICULTIES } from "@/lib/constants";

/** What a recipe action returns when it does not redirect. */
export type RecipeActionResult = { error: string } | undefined;

const DEFAULT_COVER_IMAGE =
  "https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800&q=80";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

const lines = (maxItems: number, maxLength: number) =>
  z
    .string()
    .transform((v) =>
      v
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
    )
    .pipe(z.array(z.string().max(maxLength)).max(maxItems));

/** A whole number from a form field; an empty field means `emptyValue`. */
const wholeNumber = (emptyValue: number, min: number, max: number, message: string) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? emptyValue : v),
    z.coerce.number({ error: message }).int(message).min(min, message).max(max, message)
  );

const recipeSchema = z.object({
  title: z.string().trim().min(1, "Recipe title is required.").max(200),
  description: z.string().trim().min(1, "A short description is required.").max(1_000),
  story: z.string().trim().min(1, "The story behind the recipe is required.").max(5_000),
  lovedOneName: z.string().trim().min(1, "Their name is required.").max(100),
  relationship: z.string().trim().min(1, "Relationship is required.").max(100),
  category: z.enum(CATEGORIES, { error: "Please choose a category." }),
  cuisine: z.enum(CUISINES, { error: "Please choose a cuisine." }),
  difficulty: z.enum(DIFFICULTIES).catch("Easy"),
  prepTime: wholeNumber(0, 0, 1_440, "Prep time must be between 0 and 1440 minutes."),
  cookTime: wholeNumber(0, 0, 1_440, "Cook time must be between 0 and 1440 minutes."),
  servings: wholeNumber(1, 1, 100, "Servings must be between 1 and 100."),
  tips: optionalText(2_000),
  notes: optionalText(2_000),
  isPublic: z.string().transform((v) => v === "true"),
  tags: z
    .string()
    .transform((v) =>
      v
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    )
    .pipe(z.array(z.string().max(50)).max(20)),
  ingredients: lines(50, 200),
  steps: lines(50, 1_000),
});

function parseRecipeForm(formData: FormData) {
  const raw = Object.fromEntries(
    Object.keys(recipeSchema.shape).map((key) => [key, String(formData.get(key) ?? "")])
  );
  return recipeSchema.safeParse(raw);
}

/** Uploads the cover photo if one was chosen; returns undefined when none was. */
async function readCoverImage(formData: FormData): Promise<string | undefined> {
  const file = formData.get("coverImage");
  if (file instanceof File && file.size > 0) {
    return uploadImageToCloudinary(file);
  }
  return undefined;
}

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  // Suffix keeps slugs unique even when two recipes share a title.
  return `${base || "recipe"}-${Date.now().toString(36)}`;
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export async function createRecipe(formData: FormData): Promise<RecipeActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to create a recipe." };
  }

  const parsed = parseRecipeForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const data = parsed.data;

  let coverImage: string;
  try {
    coverImage = (await readCoverImage(formData)) ?? DEFAULT_COVER_IMAGE;
  } catch (err) {
    return { error: errorMessage(err, "The photo could not be uploaded.") };
  }

  let recipeId: string;
  try {
    const recipe = await prisma.recipe.create({
      data: {
        ...data,
        slug: slugify(data.title),
        authorName: session.user.name || "Anonymous",
        authorId: session.user.id,
        coverImage,
        images: [],
      },
    });
    recipeId = recipe.id;
  } catch (err) {
    console.error("createRecipe failed:", err);
    return { error: "Something went wrong saving your recipe. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/recipes");
  redirect(`/recipes/${recipeId}`);
}

export async function updateRecipe(id: string, formData: FormData): Promise<RecipeActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to update a recipe." };
  }

  const existingRecipe = await prisma.recipe.findUnique({ where: { id } });
  if (!existingRecipe) {
    return { error: "Recipe not found." };
  }
  if (existingRecipe.authorId !== session.user.id) {
    return { error: "You do not have permission to edit this recipe." };
  }

  const parsed = parseRecipeForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  let coverImage: string;
  try {
    // Keep the current photo unless a new one was uploaded.
    coverImage = (await readCoverImage(formData)) ?? existingRecipe.coverImage;
  } catch (err) {
    return { error: errorMessage(err, "The photo could not be uploaded.") };
  }

  try {
    // The slug is left unchanged so existing links keep working.
    await prisma.recipe.update({
      where: { id },
      data: { ...parsed.data, coverImage },
    });
  } catch (err) {
    console.error("updateRecipe failed:", err);
    return { error: "Something went wrong saving your changes. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/recipes");
  revalidatePath(`/recipes/${id}`);
  redirect(`/recipes/${id}`);
}

export async function deleteRecipe(id: string): Promise<RecipeActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to delete a recipe." };
  }

  const existingRecipe = await prisma.recipe.findUnique({ where: { id } });
  if (!existingRecipe) {
    return { error: "Recipe not found." };
  }
  if (existingRecipe.authorId !== session.user.id) {
    return { error: "You do not have permission to delete this recipe." };
  }

  await prisma.recipe.delete({ where: { id } });

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/recipes");
  redirect("/dashboard");
}
