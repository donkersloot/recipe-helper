import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { config } from '../config.js';
import type { Recipe, Ingredient } from '../types.js';
import { parseIngredientLine, parseQuantity } from '../ingredients.js';
import { listRecipeIds } from './writer.js';

/**
 * Read a recipe from the flat-file store by id.
 */
export function readRecipe(id: string): Recipe | null {
  const path = join(config.recipesDir, `${id}.md`);
  if (!existsSync(path)) return null;

  const content = readFileSync(path, 'utf8');
  return parseMarkdown(content, id);
}

/**
 * Read all recipes from the store.
 */
export function readAllRecipes(): Recipe[] {
  const ids = listRecipeIds();
  const recipes: Recipe[] = [];

  for (const id of ids) {
    const recipe = readRecipe(id);
    if (recipe) recipes.push(recipe);
  }

  return recipes;
}

/**
 * Parse Markdown with YAML frontmatter into a Recipe.
 */
function parseMarkdown(content: string, id: string): Recipe {
  // Extract frontmatter
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n/);
  let frontmatter: Record<string, unknown> = {};
  let body = content;

  if (fmMatch) {
    try {
      frontmatter = (load(fmMatch[1]) as Record<string, unknown>) ?? {};
      body = content.slice(fmMatch[0].length);
    } catch (err) {
      console.warn(`Failed to parse frontmatter for ${id}:`, err);
    }
  }

  // Parse body sections
  const title = (frontmatter.title as string) ?? id;
  const source = (frontmatter.source as string) ?? null;
  const imported = (frontmatter.imported as string) ?? new Date().toISOString().slice(0, 10);
  const tags = (frontmatter.tags as string[]) ?? [];
  const yieldStr = (frontmatter.yield as string) ?? null;
  const servings = (frontmatter.servings as number) ?? null;
  const prepTimeMin = (frontmatter.prepTimeMin as number) ?? null;
  const cookTimeMin = (frontmatter.cookTimeMin as number) ?? null;

  const sections = splitSections(body);
  const ingredients = parseIngredients(sections.get('ingredients') ?? '');
  const steps = parseSteps(sections.get('instructions') ?? '');
  const notes = parseNotes(sections.get('notes') ?? '');

  return {
    id,
    title,
    source,
    imported,
    tags,
    yield: yieldStr,
    servings,
    prepTimeMin,
    cookTimeMin,
    ingredients,
    steps,
    notes,
  };
}

const EMPTY_PLACEHOLDER = '_(none extracted)_';

/**
 * Split a markdown body into named sections by `## ` headings.
 * Returns a map of lowercased heading -> section content.
 */
function splitSections(body: string): Map<string, string> {
  const sections = new Map<string, string>();
  const parts = body.split(/^## +/m);

  // parts[0] is content before the first heading (title, yield, times) — ignored here
  for (const part of parts.slice(1)) {
    const newlineIdx = part.indexOf('\n');
    const heading = (newlineIdx === -1 ? part : part.slice(0, newlineIdx)).trim().toLowerCase();
    const content = newlineIdx === -1 ? '' : part.slice(newlineIdx + 1);
    sections.set(heading, content);
  }

  return sections;
}

/**
 * Parse an ingredients section body into Ingredient objects.
 * Supports both table format (| name | amount |) and legacy bullet list (- amount name).
 */
function parseIngredients(section: string): Ingredient[] {
  const lines = section.split('\n').map((l) => l.trim()).filter(Boolean);
  const ingredients: Ingredient[] = [];

  for (const line of lines) {
    // Skip table header and separator rows
    if (line.match(/^\|?\s*Ingredient\s*\|/) || line.match(/^\|?\s*---/)) continue;

    // Table format: | name (note) | amount |
    const tableMatch = line.match(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|?$/);
    if (tableMatch) {
      const nameCell = tableMatch[1].trim();
      const amountCell = tableMatch[2].trim();

      // Extract note from name cell: "name (note)"
      let name = nameCell;
      let note: string | null = null;
      const noteMatch = nameCell.match(/^(.+?)\s*\(([^)]+)\)$/);
      if (noteMatch) {
        name = noteMatch[1].trim();
        note = noteMatch[2].trim();
      }

      // Parse amount cell: "2 cups" or "—" or "to taste"
      let quantity: number | null = null;
      let unit: string | null = null;
      if (amountCell !== '—' && amountCell !== 'to taste') {
        quantity = parseQuantity(amountCell);
        if (quantity !== null) {
          // Extract unit from amount string
          const unitMatch = amountCell.match(/^[\d./½¼⅓-⅞]+\s*([a-zA-Z]+)?/);
          if (unitMatch && unitMatch[1]) unit = unitMatch[1];
        }
      }

      ingredients.push({ quantity, unit, name, note });
      continue;
    }

    // Legacy bullet list format: "- amount name" or "- name"
    if (line.startsWith('- ')) {
      ingredients.push(parseIngredientLine(line.slice(2)));
    }
  }

  return ingredients;
}

/**
 * Parse an instructions section body into step strings.
 */
function parseSteps(section: string): string[] {
  return section
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s/.test(l))
    .map((line) => line.replace(/^\d+\.\s*/, ''));
}

/**
 * Parse a notes section body. Empty placeholder counts as no notes.
 */
function parseNotes(section: string): string | null {
  const text = section.trim();
  if (!text || text === EMPTY_PLACEHOLDER) return null;
  return text;
}
