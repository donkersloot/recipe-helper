import type { Ingredient } from './types.js';

const UNICODE_FRACTIONS: Record<string, number> = {
  '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75,
  '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875,
  '⅕': 0.2, '⅖': 0.4, '⅗': 0.6, '⅘': 0.8,
};

/**
 * Parse a quantity prefix from a string. Handles:
 *   "2", "2.5", "1/2", "½", "1 1/2", "2-3", "2 to 3", "⅓"
 * Returns the numeric value, or null if no leading quantity is found.
 * For ranges ("2-3"), returns the first bound.
 */
export function parseQuantity(text: string): number | null {
  const t = text.trim();

  // Unicode fraction prefix (possibly repeated, e.g. "½½" is unusual but sum anyway)
  const uniMatch = t.match(/^([⅓⅔¼¾⅛⅜⅝⅞⅕-⅙]+)\s*/);
  if (uniMatch) {
    let sum = 0;
    for (const ch of uniMatch[1]) sum += UNICODE_FRACTIONS[ch] ?? 0;
    return sum;
  }

  // Mixed number: "1 1/2"
  const mixed = t.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)/);
  if (mixed) {
    const whole = parseInt(mixed[1], 10);
    const num = parseInt(mixed[2], 10);
    const den = parseInt(mixed[3], 10);
    return den > 0 ? whole + num / den : null;
  }

  // Range: "2-3" or "2 to 3" — use lower bound for scaling purposes
  const range = t.match(/^(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/);
  if (range) return parseFloat(range[1]);

  // Plain fraction: "1/2"
  const frac = t.match(/^(\d+)\s*\/\s*(\d+)/);
  if (frac) {
    const num = parseInt(frac[1], 10);
    const den = parseInt(frac[2], 10);
    return den > 0 ? num / den : null;
  }

  // Decimal or integer
  const num = t.match(/^(\d+(?:\.\d+)?)/);
  if (num) return parseFloat(num[1]);

  return null;
}

/**
 * Format a number for display: integers stay integers, halves/quarters/etc.
 * become fractions, anything else is rounded to 2 decimals.
 */
export function formatQuantity(n: number): string {
  if (!isFinite(n)) return '';
  const rounded = Math.round(n * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);

  const whole = Math.floor(rounded);
  const frac = rounded - whole;

  // Try common fractions
  const fractions: Array<[number, number]> = [
    [1, 4], [1, 3], [1, 2], [2, 3], [3, 4],
  ];
  for (const [num, den] of fractions) {
    if (Math.abs(frac - num / den) < 0.01) {
      return whole > 0 ? `${whole} ${num}/${den}` : `${num}/${den}`;
    }
  }

  return String(rounded);
}

/** Scale a single ingredient's quantity by a factor. Returns a new Ingredient. */
export function scaleIngredient(ing: Ingredient, factor: number): Ingredient {
  if (ing.quantity === null) return ing;
  return { ...ing, quantity: ing.quantity * factor };
}

/** Scale all ingredients in a list. */
export function scaleIngredients(ingredients: Ingredient[], factor: number): Ingredient[] {
  return ingredients.map((ing) => scaleIngredient(ing, factor));
}

/**
 * Render an ingredient line as text: "2 cups flour, sifted"
 */
export function renderIngredient(ing: Ingredient): string {
  const parts: string[] = [];
  if (ing.quantity !== null) parts.push(formatQuantity(ing.quantity));
  if (ing.unit) parts.push(ing.unit);
  parts.push(ing.name);
  let line = parts.join(' ');
  if (ing.note) line += `, ${ing.note}`;
  return line;
}

/**
 * Parse an ingredient line back into an Ingredient (for reading stored files).
 * Handles: "2 cups flour", "1/2 tsp salt", "½ cup butter", "to taste", "8 oz ground beef"
 */
export function parseIngredientLine(line: string): Ingredient {
  const trimmed = line.trim();
  const quantity = parseQuantity(trimmed);

  if (quantity === null) {
    // No quantity — whole thing is the name (e.g. "to taste", "a pinch of salt")
    return { quantity: null, unit: null, name: trimmed, note: null };
  }

  // Strip the quantity prefix and parse unit + name from the rest
  let rest = trimmed;
  const qStr = extractQuantityString(trimmed);
  if (qStr) rest = trimmed.slice(qStr.length).trim();

  // Try to extract a leading unit word
  const unitMatch = rest.match(/^([a-zA-Z]+)\s+/);
  let unit: string | null = null;
  let name = rest;
  if (unitMatch) {
    const candidate = unitMatch[1].toLowerCase();
    if (isUnitWord(candidate)) {
      unit = unitMatch[1];
      name = rest.slice(unitMatch[0].length).trim();
    }
  }

  return { quantity, unit, name, note: null };
}

/** Extract the raw quantity string prefix (for slicing). */
function extractQuantityString(text: string): string | null {
  const patterns = [
    /^[\d]+\s+[\d]+\s*\/\s*[\d]+/,           // mixed: "1 1/2"
    /^[\d]+\s*\/\s*[\d]+/,                     // fraction: "1/2"
    /^[\d.]+\s*(?:-|–|to)\s*[\d.]+/,           // range: "2-3"
    /^[\d.]+/,                                   // plain number: "2" or "2.5"
    /^[⅓⅔¼¾⅛⅜⅝⅞⅕-⅙]+/,              // unicode fractions
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[0];
  }
  return null;
}

const UNIT_WORDS = new Set([
  'cup', 'cups', 'tbsp', 'tsp', 'tablespoon', 'tablespoons', 'teaspoon', 'teaspoons',
  'oz', 'ounce', 'ounces', 'lb', 'lbs', 'pound', 'pounds',
  'g', 'kg', 'gram', 'grams', 'kilogram', 'kilograms',
  'ml', 'l', 'dl', 'cl', 'milliliter', 'milliliters', 'liter', 'liters',
  'pinch', 'pinches', 'dash', 'dashes', 'slice', 'slices',
  'can', 'cans', 'package', 'packages', 'pkg', 'bunch', 'bunches',
  'sprig', 'sprigs', 'clove', 'cloves', 'stick', 'sticks',
  'piece', 'pieces', 'medium', 'large', 'small', 'inch', 'inches',
  'cm', 'mm', 'qt', 'quart', 'quarts', 'pt', 'pint', 'pints',
  'gal', 'gallon', 'gallons', 'dozen', 'jar', 'jars', 'bottle', 'bottles',
  'head', 'heads', 'bulb', 'bulbs', 'stalk', 'stalks', 'strip', 'strips',
  'shot', 'shots', 'splash', 'splashes', 'drop', 'drops', 'handful',
  'envelope', 'envelopes', 'block', 'blocks', 'bar', 'bars', 'sheet', 'sheets',
]);

function isUnitWord(word: string): boolean {
  return UNIT_WORDS.has(word.toLowerCase());
}
