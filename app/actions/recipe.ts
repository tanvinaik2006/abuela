"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { z } from "zod";
import { CATEGORIES, CUISINES, DIFFICULTIES } from "@/lib/constants";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

const recipeSchema = z.object({
  title: z.string().min(1, "Title is required").max(200).trim(),
  description: z.string().max(1000).optional().nullable(),
  category: z.enum(CATEGORIES as unknown as [string, ...string[]]),
  cuisine: z.enum(CUISINES as unknown as [string, ...string[]]),
  difficulty: z.enum(DIFFICULTIES as unknown as [string, ...string[]]),
  prepTime: z.number().int().min(0).max(1440),
  cookTime: z.number().int().min(0).max(1440),
  servings: z.number().int().min(1).max(100),
  lovedOneName: z.string().min(1, "Name is required").max(100).trim(),
  relationship: z.string().min(1, "Relationship is required").max(100).trim(),
  story: z.string().max(5000).optional().nullable(),
  tips: z.string().max(2000).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  isPublic: z.boolean(),
  tags: z.array(z.string().max(50)).max(20),
  ingredients: z.array(z.string().max(200)).max(50),
  steps: z.array(z.string().max(1000)).max(50),
});

function slugify(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

function makeUniqueSlug(base: string): string {
  return `${base}-${Date.now()}`;
}

function validateCoverImage(file: File | null): void {
  if (!file || file.size === 0) return;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Invalid image type. Allowed: JPEG, PNG, WebP, GIF.");
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Image too large. Maximum size is 5MB.");
  }
}

function parseFormData(formData: FormData) {
  const title = (formData.get("title") as string || "").trim();
  const description = (formData.get("description") as string || "").trim() || null;
  const category = formData.get("category") as string;
  const cuisine = formData.get("cuisine") as string;
  const prepTime = parseInt(formData.get("prepTime") as string) || 0;
  const cookTime = parseInt(formData.get("cookTime") as string) || 0;
  const servings = parseInt(formData.get("servings") as string) || 1;
  const difficulty = (formData.get("difficulty") as string) || "Easy";
  const lovedOneName = (formData.get("lovedOneName") as string || "").trim();
  const relationship = (formData.get("relationship") as string || "").trim();
  const story = (formData.get("story") as string || "").trim() || null;
  const tips = (formData.get("tips") as string || "").trim() || null;
  const notes = (formData.get("notes") as string || "").trim() || null;
  const isPublic = formData.get("isPublic") === "true";
  const tagsRaw = formData.get("tags") as string;
  const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];
  const ingredientsRaw = formData.get("ingredients") as string;
  const ingredients = ingredientsRaw ? ingredientsRaw.split("\n").map((i) => i.trim()).filter(Boolean) : [];
  const stepsRaw = formData.get("steps") as string;
  const steps = stepsRaw ? stepsRaw.split("\n").map((s) => s.trim()).filter(Boolean) : [];

  return {
    title, description, category, cuisine, difficulty,
    prepTime, cookTime, servings, lovedOneName, relationship,
    story, tips, notes, isPublic, tags, ingredients, steps,
  };
}

export async function createRecipe(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("You must be logged in to create a recipe.");
  }

  const coverImageFile = formData.get("coverImage") as File | null;
  validateCoverImage(coverImageFile);

  const parsed = parseFormData(formData);
  const validated = recipeSchema.safeParse(parsed);
  if (!validated.success) {
    const firstError = validated.error.issues[0];
    throw new Error(firstError?.message || "Invalid input.");
  }

  let coverImage = "https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800&q=80";
  if (coverImageFile && coverImageFile.size > 0) {
    const buffer = Buffer.from(await coverImageFile.arrayBuffer());
    coverImage = await uploadImageToCloudinary(buffer, coverImageFile.type);
  } else {
    const coverImageStr = formData.get("coverImageStr") as string;
    if (coverImageStr) coverImage = coverImageStr;
  }

  const baseSlug = slugify(validated.data.title);
  const slug = makeUniqueSlug(baseSlug);

  const recipe = await prisma.recipe.create({
    data: {
      title: validated.data.title,
      slug,
      description: validated.data.description,
      story: validated.data.story,
      lovedOneName: validated.data.lovedOneName,
      relationship: validated.data.relationship,
      authorName: session.user.name || "Anonymous",
      authorId: session.user.id,
      prepTime: validated.data.prepTime,
      cookTime: validated.data.cookTime,
      servings: validated.data.servings,
      difficulty: validated.data.difficulty,
      cuisine: validated.data.cuisine,
      category: validated.data.category,
      coverImage,
      tips: validated.data.tips,
      notes: validated.data.notes,
      isPublic: validated.data.isPublic,
      tags: validated.data.tags,
      ingredients: validated.data.ingredients,
      steps: validated.data.steps,
      images: [],
      likes: 0,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/recipes");
  redirect(`/recipes/${recipe.id}`);
}

export async function updateRecipe(id: string, formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("You must be logged in to update a recipe.");
  }

  const existingRecipe = await prisma.recipe.findUnique({
    where: { id },
  });

  if (!existingRecipe) {
    throw new Error("Recipe not found.");
  }

  if (existingRecipe.authorId !== session.user.id) {
    throw new Error("You do not have permission to edit this recipe.");
  }

  const coverImageFile = formData.get("coverImage") as File | null;
  validateCoverImage(coverImageFile);

  const parsed = parseFormData(formData);
  const validated = recipeSchema.safeParse(parsed);
  if (!validated.success) {
    const firstError = validated.error.issues[0];
    throw new Error(firstError?.message || "Invalid input.");
  }

  let coverImage = existingRecipe.coverImage;
  if (coverImageFile && coverImageFile.size > 0) {
    const buffer = Buffer.from(await coverImageFile.arrayBuffer());
    coverImage = await uploadImageToCloudinary(buffer, coverImageFile.type);
  } else {
    const coverImageStr = formData.get("coverImageStr") as string;
    if (coverImageStr) coverImage = coverImageStr;
  }

  const baseSlug = slugify(validated.data.title);
  const slug = makeUniqueSlug(baseSlug);

  await prisma.recipe.update({
    where: { id },
    data: {
      title: validated.data.title,
      slug,
      description: validated.data.description,
      story: validated.data.story,
      lovedOneName: validated.data.lovedOneName,
      relationship: validated.data.relationship,
      prepTime: validated.data.prepTime,
      cookTime: validated.data.cookTime,
      servings: validated.data.servings,
      difficulty: validated.data.difficulty,
      cuisine: validated.data.cuisine,
      category: validated.data.category,
      coverImage,
      tips: validated.data.tips,
      notes: validated.data.notes,
      isPublic: validated.data.isPublic,
      tags: validated.data.tags,
      ingredients: validated.data.ingredients,
      steps: validated.data.steps,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/recipes");
  redirect(`/recipes/${id}`);
}

export async function deleteRecipe(id: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("You must be logged in to delete a recipe.");
  }

  const existingRecipe = await prisma.recipe.findUnique({
    where: { id },
  });

  if (!existingRecipe) {
    throw new Error("Recipe not found.");
  }

  if (existingRecipe.authorId !== session.user.id) {
    throw new Error("You do not have permission to delete this recipe.");
  }

  await prisma.recipe.delete({
    where: { id },
  });

  revalidatePath("/dashboard");
  revalidatePath("/recipes");
  redirect("/dashboard");
}
