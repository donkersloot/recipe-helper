import type { Recipe } from './types.js';

/**
 * Simple full-text search over recipes.
 * Scores by: title match (high), tag match (medium), ingredient/step match (low).
 */
export function searchRecipes(recipes: Recipe[], query: string): Recipe[] {
  if (!query.trim()) return recipes;

  const q = query.toLowerCase().trim();
  const terms = q.split(/\s+/);

  const scored = recipes.map((recipe) => {
    let score = 0;

    // Title match (strongest signal)
    const titleLower = recipe.title.toLowerCase();
    for (const term of terms) {
      if (titleLower.includes(term)) score += 10;
    }

    // Tag match
    const tagsLower = recipe.tags.map((t) => t.toLowerCase());
    for (const term of terms) {
      if (tagsLower.some((tag) => tag.includes(term))) score += 5;
    }

    // Ingredient match
    const ingredientsText = recipe.ingredients
      .map((i) => `${i.name} ${i.unit ?? ''} ${i.note ?? ''}`)
      .join(' ')
      .toLowerCase();
    for (const term of terms) {
      if (ingredientsText.includes(term)) score += 3;
    }

    // Steps match
    const stepsText = recipe.steps.join(' ').toLowerCase();
    for (const term of terms) {
      if (stepsText.includes(term)) score += 1;
    }

    return { recipe, score };
  });

  // Filter out zero-score results and sort by score descending
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.recipe);
}

/**
 * Filter recipes by tags (AND logic: all tags must match).
 */
export function filterByTags(recipes: Recipe[], tags: string[]): Recipe[] {
  if (tags.length === 0) return recipes;

  const tagSet = new Set(tags.map((t) => t.toLowerCase()));
  return recipes.filter((recipe) => {
    const recipeTags = new Set(recipe.tags.map((t) => t.toLowerCase()));
    return tags.every((tag) => recipeTags.has(tag.toLowerCase()));
  });
}
