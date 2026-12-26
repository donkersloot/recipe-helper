import type { Recipe } from './types.js';
import { scaleIngredients, formatQuantity } from './ingredients.js';

/**
 * Scale a recipe by a factor (e.g. 2 for double, 0.5 for half).
 * Returns a new Recipe with scaled ingredients and servings.
 */
export function scaleRecipe(recipe: Recipe, factor: number): Recipe {
  if (factor <= 0) {
    throw new Error('Scale factor must be positive');
  }

  const scaledIngredients = scaleIngredients(recipe.ingredients, factor);

  // Scale servings if present
  const scaledServings =
    recipe.servings !== null ? Math.round(recipe.servings * factor) : null;

  // Update yield string if present (best effort)
  let scaledYield = recipe.yield;
  if (scaledYield && recipe.servings !== null && scaledServings !== null) {
    // Try to replace the number in the yield string
    const yieldMatch = scaledYield.match(/(\d+(?:\s*\d+\/\d+)?)\s*(servings?|portions?|cookies?|bars?|sandwiches?)/i);
    if (yieldMatch) {
      const oldQty = yieldMatch[1];
      const newQty = formatQuantity(scaledServings);
      scaledYield = scaledYield.replace(oldQty, newQty);
    }
  }

  return {
    ...recipe,
    ingredients: scaledIngredients,
    servings: scaledServings,
    yield: scaledYield,
  };
}
