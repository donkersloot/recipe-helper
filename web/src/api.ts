import type { Recipe } from '../../src/types.js';

const API_BASE = '/api';

export async function fetchRecipes(query?: string, tags?: string[]): Promise<Recipe[]> {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (tags && tags.length > 0) params.set('tags', tags.join(','));

  const url = `${API_BASE}/recipes${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch recipes: ${res.statusText}`);
  const data = await res.json() as { recipes: Recipe[] };
  return data.recipes;
}

export async function fetchRecipe(id: string, scale?: number): Promise<Recipe> {
  const params = new URLSearchParams();
  if (scale && scale !== 1) params.set('scale', scale.toString());

  const url = `${API_BASE}/recipes/${encodeURIComponent(id)}${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) throw new Error('Recipe not found');
    throw new Error(`Failed to fetch recipe: ${res.statusText}`);
  }
  const data = await res.json() as { recipe: Recipe };
  return data.recipe;
}

export async function importRecipe(url?: string, text?: string): Promise<Recipe> {
  const res = await fetch(`${API_BASE}/recipes/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, text }),
  });

  if (!res.ok) {
    const data = await res.json() as { error?: string };
    throw new Error(data.error || `Import failed: ${res.statusText}`);
  }

  const data = await res.json() as { recipe: Recipe };
  return data.recipe;
}

export async function deleteRecipe(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/recipes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

  if (!res.ok) {
    if (res.status === 404) throw new Error('Recipe not found');
    throw new Error(`Delete failed: ${res.statusText}`);
  }
}

export async function fetchHealth(): Promise<{
  status: string;
  llmModel: string;
  llmBaseUrl: string;
  availableModels: string[];
  recipesCount: number;
}> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}
