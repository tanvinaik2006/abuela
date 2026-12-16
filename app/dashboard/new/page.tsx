import type { Metadata } from "next";
import { RecipeForm } from "@/components/recipe/RecipeForm";

export const metadata: Metadata = { title: "Preserve a Recipe" };

export default function NewRecipePage() {
  return <RecipeForm />;
}
