import { useState, useEffect } from 'preact/compat';
import { fetchRecipes, fetchHealth, deleteRecipe } from './api.js';
import type { Recipe } from '../../src/types.js';
import { RecipeList } from './components/RecipeList.js';
import { RecipeDetail } from './components/RecipeDetail.js';
import { ImportDialog } from './components/ImportDialog.js';
import { SearchBar } from './components/SearchBar.js';
import { TagFilter } from './components/TagFilter.js';

export function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [health, setHealth] = useState<Awaited<ReturnType<typeof fetchHealth>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch health on mount
  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch((err) => console.error('Health check failed:', err));
  }, []);

  // Fetch recipes when search/tags change
  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchRecipes(searchQuery, selectedTags)
      .then(setRecipes)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [searchQuery, selectedTags]);

  const handleImportSuccess = (recipe: Recipe) => {
    setShowImport(false);
    // Refresh the list
    fetchRecipes(searchQuery, selectedTags).then(setRecipes);
    // Show the newly imported recipe
    setSelectedRecipe(recipe);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this recipe?')) return;
    try {
      await deleteRecipe(id);
      setSelectedRecipe(null);
      // Refresh list
      fetchRecipes(searchQuery, selectedTags).then(setRecipes);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const allTags = Array.from(new Set(recipes.flatMap((r) => r.tags))).sort();

  return (
    <div class="app">
      <header class="header">
        <h1 class="logo" onClick={() => setSelectedRecipe(null)}>
          🍳 Recipe Helper
        </h1>
        <div class="header-actions">
          {health && (
            <span class="health-badge" title={`LLM: ${health.llmModel}`}>
              {health.recipesCount} recipes
            </span>
          )}
          <button class="btn btn-primary" onClick={() => setShowImport(true)}>
            + Import
          </button>
        </div>
      </header>

      {error && <div class="error-banner">{error}</div>}

      <main class="main">
        {selectedRecipe ? (
          <RecipeDetail
            recipe={selectedRecipe}
            onDelete={handleDelete}
            onBack={() => setSelectedRecipe(null)}
          />
        ) : (
          <>
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              tags={allTags}
              selectedTags={selectedTags}
              onTagsChange={setSelectedTags}
            />
            {loading ? (
              <div class="loading">Loading recipes...</div>
            ) : recipes.length === 0 ? (
              <div class="empty-state">
                <p>No recipes yet. Import one to get started!</p>
              </div>
            ) : (
              <RecipeList recipes={recipes} onSelect={setSelectedRecipe} />
            )}
          </>
        )}
      </main>

      {showImport && (
        <ImportDialog
          onSuccess={handleImportSuccess}
          onClose={() => setShowImport(false)}
        />
      )}
    </div>
  );
}
