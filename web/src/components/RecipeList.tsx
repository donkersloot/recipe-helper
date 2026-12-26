import type { Recipe } from '../../../src/types.js';

interface Props {
  recipes: Recipe[];
  onSelect: (recipe: Recipe) => void;
}

export function RecipeList({ recipes, onSelect }: Props) {
  return (
    <div class="recipe-grid">
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} onSelect={onSelect} />
      ))}
    </div>
  );
}

interface CardProps {
  recipe: Recipe;
  onSelect: (recipe: Recipe) => void;
}

function RecipeCard({ recipe, onSelect }: CardProps) {
  return (
    <article class="recipe-card" onClick={() => onSelect(recipe)}>
      <h3 class="card-title">{recipe.title}</h3>
      {recipe.tags.length > 0 && (
        <div class="card-tags">
          {recipe.tags.map((tag) => (
            <span class="tag">{tag}</span>
          ))}
        </div>
      )}
      <div class="card-meta">
        {recipe.yield && <span class="meta-item">🍽️ {recipe.yield}</span>}
        {recipe.prepTimeMin !== null && (
          <span class="meta-item">⏱️ {recipe.prepTimeMin + (recipe.cookTimeMin ?? 0)} min</span>
        )}
      </div>
    </article>
  );
}
