import { writeFileSync, mkdirSync, existsSync, unlinkSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { dump } from 'js-yaml';
import { config } from '../config.js';
import type { Recipe } from '../types.js';
import { formatQuantity } from '../ingredients.js';

/**
 * Convert a title to a filesystem-safe slug.
 */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

/**
 * Ensure a unique filename by appending a numeric suffix if needed.
 */
function uniqueId(baseId: string): string {
  const dir = config.recipesDir;
  if (!existsSync(dir)) return baseId;

  let id = baseId;
  let counter = 1;
  while (existsSync(join(dir, `${id}.md`))) {
    id = `${baseId}-${counter}`;
    counter++;
  }
  return id;
}

/**
 * Write a recipe to the flat-file store as Markdown with YAML frontmatter.
 * Returns the recipe with its final id (which may differ if there was a collision).
 */
export function saveRecipe(recipe: Recipe): Recipe {
  const dir = config.recipesDir;
  mkdirSync(dir, { recursive: true });

  const id = uniqueId(recipe.id);
  const finalRecipe = { ...recipe, id };
  const path = join(dir, `${id}.md`);

  const markdown = renderMarkdown(finalRecipe);
  writeFileSync(path, markdown, 'utf8');

  return finalRecipe;
}

/**
 * Render a Recipe as Markdown with YAML frontmatter.
 *
 * The output format is deterministic: frontmatter always includes title,
 * imported, tags, and source; the body always contains Ingredients,
 * Instructions, and Notes sections (possibly empty).
 */
function renderMarkdown(recipe: Recipe): string {
  const frontmatter: Record<string, unknown> = {
    title: recipe.title,
    source: recipe.source,
    imported: recipe.imported,
    tags: recipe.tags,
  };

  // Optional metadata: include only when set
  if (recipe.yield !== null) frontmatter.yield = recipe.yield;
  if (recipe.servings !== null) frontmatter.servings = recipe.servings;
  if (recipe.prepTimeMin !== null) frontmatter.prepTimeMin = recipe.prepTimeMin;
  if (recipe.cookTimeMin !== null) frontmatter.cookTimeMin = recipe.cookTimeMin;

  const yaml = dump(frontmatter, { indent: 2, lineWidth: -1 });

  let md = `---\n${yaml}---\n\n`;
  md += `# ${recipe.title}\n\n`;

  if (recipe.yield || recipe.servings) {
    md += `**Yield:** ${recipe.yield ?? `${recipe.servings} servings`}\n\n`;
  }

  if (recipe.prepTimeMin !== null || recipe.cookTimeMin !== null) {
    const times: string[] = [];
    if (recipe.prepTimeMin !== null) times.push(`Prep: ${recipe.prepTimeMin} min`);
    if (recipe.cookTimeMin !== null) times.push(`Cook: ${recipe.cookTimeMin} min`);
    md += `**Times:** ${times.join(', ')}\n\n`;
  }

  // Always-present sections (empty sections are kept as headings only)
  md += `## Ingredients\n\n`;
  if (recipe.ingredients.length > 0) {
    md += `| Ingredient | Amount |\n| --- | --- |\n`;
    for (const ing of recipe.ingredients) {
      const amount = ing.quantity !== null
        ? `${formatQuantity(ing.quantity)}${ing.unit ? ' ' + ing.unit : ''}`
        : '—';
      const note = ing.note ? ` (${ing.note})` : '';
      md += `| ${ing.name}${note} | ${amount} |\n`;
    }
  } else {
    md += `_(none extracted)_\n`;
  }
  md += `\n`;

  md += `## Instructions\n\n`;
  if (recipe.steps.length > 0) {
    recipe.steps.forEach((step, i) => {
      md += `${i + 1}. ${step}\n`;
    });
  } else {
    md += `_(none extracted)_\n`;
  }
  md += `\n`;

  md += `## Notes\n\n`;
  if (recipe.notes) {
    md += `${recipe.notes}\n`;
  }
  md += `\n`;

  return md;
}

/**
 * Delete a recipe by id.
 */
export function deleteRecipe(id: string): boolean {
  const path = join(config.recipesDir, `${id}.md`);
  if (!existsSync(path)) return false;
  unlinkSync(path);
  return true;
}

/**
 * List all recipe ids in the store.
 */
export function listRecipeIds(): string[] {
  const dir = config.recipesDir;
  if (!existsSync(dir)) return [];

  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))
    .sort();
}
