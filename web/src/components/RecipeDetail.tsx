import { useState, useEffect } from 'preact/compat';
import type { Recipe } from '../../../src/types.js';
import { fetchRecipe } from '../api.js';
import { formatQuantity } from '../../../src/ingredients.js';

interface Props {
  recipe: Recipe;
  onDelete: (id: string) => void;
  onBack: () => void;
}

export function RecipeDetail({ recipe, onDelete, onBack }: Props) {
  const [scale, setScale] = useState(1);
  const [scaledRecipe, setScaledRecipe] = useState<Recipe>(recipe);
  const [loading, setLoading] = useState(false);

  // Fetch scaled version when scale changes
  useEffect(() => {
    if (scale === 1) {
      setScaledRecipe(recipe);
      return;
    }

    setLoading(true);
    fetchRecipe(recipe.id, scale)
      .then(setScaledRecipe)
      .catch((err) => console.error('Failed to scale recipe:', err))
      .finally(() => setLoading(false));
  }, [recipe.id, scale]);

  return (
    <div class="recipe-detail">
      <div class="detail-header">
        <button class="btn btn-back" onClick={onBack}>
          ← Back
        </button>
        <button class="btn btn-danger" onClick={() => onDelete(recipe.id)}>
          Delete
        </button>
      </div>

      <h1 class="detail-title">{scaledRecipe.title}</h1>

      {scaledRecipe.source && (
        <p class="detail-source">
          Source:{' '}
          <a href={scaledRecipe.source} target="_blank" rel="noopener noreferrer">
            {scaledRecipe.source}
          </a>
        </p>
      )}

      <div class="detail-meta">
        {scaledRecipe.yield && (
          <div class="meta-row">
            <strong>Yield:</strong> {scaledRecipe.yield}
          </div>
        )}
        {scaledRecipe.servings !== null && (
          <div class="meta-row">
            <strong>Servings:</strong> {scaledRecipe.servings}
          </div>
        )}
        {scaledRecipe.prepTimeMin !== null && (
          <div class="meta-row">
            <strong>Prep:</strong> {scaledRecipe.prepTimeMin} min
          </div>
        )}
        {scaledRecipe.cookTimeMin !== null && (
          <div class="meta-row">
            <strong>Cook:</strong> {scaledRecipe.cookTimeMin} min
          </div>
        )}
        {scaledRecipe.tags.length > 0 && (
          <div class="meta-row">
            <strong>Tags:</strong>{' '}
            {scaledRecipe.tags.map((tag) => (
              <span class="tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div class="scale-control">
        <label class="scale-label">
          Scale:
          <input
            type="range"
            min="0.5"
            max="4"
            step="0.25"
            value={scale}
            onInput={(e) => setScale(parseFloat((e.target as HTMLInputElement).value))}
            disabled={loading}
          />
          <span class="scale-value">{formatQuantity(scale)}×</span>
        </label>
      </div>

      {scaledRecipe.ingredients.length > 0 && (
        <section class="detail-section">
          <h2>Ingredients</h2>
          <table class="ingredient-table">
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {scaledRecipe.ingredients.map((ing, i) => (
                <tr key={i}>
                  <td class="ingredient-name-cell">
                    {ing.name}
                    {ing.note && <span class="ingredient-note"> ({ing.note})</span>}
                  </td>
                  <td class="ingredient-amount-cell">
                    {ing.quantity !== null ? (
                      <>
                        {formatQuantity(ing.quantity)} {ing.unit}
                      </>
                    ) : (
                      <span class="ingredient-no-qty">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {scaledRecipe.steps.length > 0 && (
        <section class="detail-section">
          <h2>Instructions</h2>
          <ol class="step-list">
            {scaledRecipe.steps.map((step, i) => (
              <li key={i} class="step">
                {step}
              </li>
            ))}
          </ol>
        </section>
      )}

      {scaledRecipe.notes && (
        <section class="detail-section">
          <h2>Notes</h2>
          <p class="notes">{scaledRecipe.notes}</p>
        </section>
      )}
    </div>
  );
}
