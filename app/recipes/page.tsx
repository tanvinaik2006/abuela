import { getFilteredPublicRecipes, CATEGORIES, CUISINES, DIFFICULTIES, MAX_TIME_FILTERS } from "@/lib/data";
import { RecipeCard } from "@/components/recipe/RecipeCard";
import { SearchBar } from "@/components/ui/SearchBar";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse Recipes",
  description: "Explore all public family recipes — from grandmothers' biryanis to fathers' pastas. Every recipe has a story.",
};

type FilterKey = "category" | "cuisine" | "difficulty" | "maxTime";
type Filters = Partial<Record<FilterKey, string>>;

interface BrowsePageProps {
  searchParams: Promise<Filters>;
}

/** Builds a /recipes URL with `key` set to `value` (or removed when it is already active). */
function filterHref(current: Filters, key: FilterKey, value: string) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(current)) {
    if (v && k !== key) next.set(k, v);
  }
  if (current[key] !== value) next.set(key, value);
  const qs = next.toString();
  return qs ? `/recipes?${qs}` : "/recipes";
}

export default async function BrowseRecipesPage({ searchParams }: BrowsePageProps) {
  const params = await searchParams;
  // Ignore values that aren't real options (e.g. hand-edited URLs).
  const filters: Filters = {
    category: CATEGORIES.find((c) => c === params.category),
    cuisine: CUISINES.find((c) => c === params.cuisine),
    difficulty: DIFFICULTIES.find((d) => d === params.difficulty),
    maxTime: MAX_TIME_FILTERS.find((t) => String(t.minutes) === params.maxTime)?.minutes.toString(),
  };
  const { category, cuisine, difficulty, maxTime } = filters;

  const recipes = await getFilteredPublicRecipes({
    category,
    cuisine,
    difficulty,
    maxTime: maxTime ? Number(maxTime) : undefined,
  });

  const activeFilters = Object.values(filters).filter(Boolean);

  return (
    <div className="min-h-screen pt-20">
      {/* Page Header */}
      <div className="bg-dark-green text-beige py-14 px-6 md:px-10">
        <div className="max-w-7xl mx-auto">
          <p className="text-moss-green text-sm font-semibold uppercase tracking-widest mb-2 font-inter">
            Family Recipes
          </p>
          <h1 className="font-playfair font-bold text-5xl text-beige mb-4">
            {category || cuisine || "All Recipes"}
          </h1>
          <p className="text-beige/60 text-lg max-w-xl">
            {recipes.length} recipe{recipes.length !== 1 ? "s" : ""} — each one a story, a memory, a person worth remembering.
          </p>
          <div className="mt-8 max-w-xl">
            <SearchBar variant="default" className="bg-transparent" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 md:px-10 py-12 flex flex-col lg:flex-row gap-10">
        {/* Sidebar filters */}
        <aside className="lg:w-64 flex-shrink-0">
          <div className="card p-5 sticky top-24">
            <h2 className="font-playfair font-bold text-lg text-dark-green mb-4 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </h2>

            {activeFilters.length > 0 && (
              <Link
                href="/recipes"
                className="text-xs text-rosy-brown hover:text-dark-green font-medium underline underline-offset-2 mb-4 block"
              >
                Clear all filters
              </Link>
            )}

            {/* Category */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-dark-green/50 mb-3 font-inter">
                Category
              </h3>
              <div className="flex flex-col gap-1.5">
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    href={filterHref(filters, "category", cat)}
                    id={`filter-category-${cat.toLowerCase()}`}
                    className={cn(
                      "text-sm px-3 py-2 rounded-lg transition-all duration-200 font-inter",
                      category === cat
                        ? "bg-dark-green text-beige font-semibold"
                        : "text-dark-green/70 hover:bg-muted hover:text-dark-green"
                    )}
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>

            {/* Cuisine */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-dark-green/50 mb-3 font-inter">
                Cuisine
              </h3>
              <div className="flex flex-col gap-1.5">
                {CUISINES.map((c) => (
                  <Link
                    key={c}
                    href={filterHref(filters, "cuisine", c)}
                    id={`filter-cuisine-${c.toLowerCase().replace(/\s+/g, "-")}`}
                    className={cn(
                      "text-sm px-3 py-2 rounded-lg transition-all duration-200 font-inter",
                      cuisine === c
                        ? "bg-dark-green text-beige font-semibold"
                        : "text-dark-green/70 hover:bg-muted hover:text-dark-green"
                    )}
                  >
                    {c}
                  </Link>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-dark-green/50 mb-3 font-inter">
                Difficulty
              </h3>
              <div className="flex flex-col gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <Link
                    key={d}
                    href={filterHref(filters, "difficulty", d)}
                    id={`filter-difficulty-${d.toLowerCase()}`}
                    className={cn(
                      "text-sm px-3 py-2 rounded-lg transition-all duration-200 font-inter",
                      difficulty === d
                        ? "bg-dark-green text-beige font-semibold"
                        : "text-dark-green/70 hover:bg-muted hover:text-dark-green"
                    )}
                  >
                    {d}
                  </Link>
                ))}
              </div>
            </div>

            {/* Total time */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-dark-green/50 mb-3 font-inter">
                Ready In
              </h3>
              <div className="flex flex-col gap-1.5">
                {MAX_TIME_FILTERS.map((t) => (
                  <Link
                    key={t.minutes}
                    href={filterHref(filters, "maxTime", String(t.minutes))}
                    id={`filter-time-${t.minutes}`}
                    className={cn(
                      "text-sm px-3 py-2 rounded-lg transition-all duration-200 font-inter",
                      maxTime === String(t.minutes)
                        ? "bg-dark-green text-beige font-semibold"
                        : "text-dark-green/70 hover:bg-muted hover:text-dark-green"
                    )}
                  >
                    {t.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Recipe grid */}
        <div className="flex-1">
          {recipes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="text-5xl mb-4">🍽️</div>
              <h2 className="font-playfair font-bold text-2xl text-dark-green mb-2">
                No recipes found
              </h2>
              <p className="text-dark-green/60 mb-6">
                Try adjusting your filters or{" "}
                <Link href="/recipes" className="text-midnight-green underline">
                  browse all recipes
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {recipes.map((recipe, i) => (
                <div
                  key={recipe.id}
                  className="animate-slide-up"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <RecipeCard recipe={recipe} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
