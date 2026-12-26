import { z } from 'zod';

/** A single ingredient line, normalized. */
export interface Ingredient {
  quantity: number | null;
  unit: string | null;
  name: string;
  note: string | null;
}

/** The canonical recipe shape used everywhere: LLM output, storage, API. */
export interface Recipe {
  id: string;
  title: string;
  source: string | null;
  imported: string;
  tags: string[];
  yield: string | null;
  servings: number | null;
  prepTimeMin: number | null;
  cookTimeMin: number | null;
  ingredients: Ingredient[];
  steps: string[];
  notes: string | null;
}

/** Zod schema the LLM must satisfy (structured output). */
export const ingredientSchema = z.object({
  quantity: z.number().nullable().default(null),
  unit: z.string().nullable().default(null),
  name: z.string(),
  note: z.string().nullable().default(null),
});

export const recipeSchema = z.object({
  title: z.string().min(1),
  source: z.string().nullable().optional(),
  tags: z.array(z.string()).default([]),
  yield: z.string().nullable().optional(),
  servings: z.number().nullable().optional(),
  prepTimeMin: z.number().nullable().optional(),
  cookTimeMin: z.number().nullable().optional(),
  ingredients: z.array(ingredientSchema).default([]),
  steps: z.array(z.string()).default([]),
  notes: z.string().nullable().optional(),
});

export type RecipeInput = z.infer<typeof recipeSchema>;

/** Convert a validated LLM payload into a full Recipe with id/imported stamped. */
export function toRecipe(input: RecipeInput, id: string): Recipe {
  return {
    id,
    title: input.title,
    source: input.source ?? null,
    imported: new Date().toISOString().slice(0, 10),
    tags: input.tags ?? [],
    yield: input.yield ?? null,
    servings: input.servings ?? null,
    prepTimeMin: input.prepTimeMin ?? null,
    cookTimeMin: input.cookTimeMin ?? null,
    ingredients: input.ingredients ?? [],
    steps: input.steps ?? [],
    notes: input.notes ?? null,
  };
}
