import { recipeSchema, toRecipe, type Recipe } from '../types.js';
import { chat, type ChatMessage } from './llm.js';
import { fetchPage } from './fetch.js';
import { slugify } from '../store/writer.js';
import { recipeJsonSchema } from './schema.js';

const SYSTEM_PROMPT = `You are a recipe extraction engine. Given raw text from a webpage or user-pasted recipe, extract a standardized recipe as JSON.

Output ONLY valid JSON matching this exact schema:
{
  "title": string (required),
  "source": string | null (the original URL if provided),
  "tags": string[] (lowercase, 1-5 tags like cuisine, meal type, diet),
  "yield": string | null (e.g. "4 servings", "2 dozen cookies"),
  "servings": number | null,
  "prepTimeMin": number | null,
  "cookTimeMin": number | null,
  "ingredients": [
    {
      "quantity": number | null (null for "to taste", "as needed"),
      "unit": string | null (e.g. "cups", "tbsp", "g"),
      "name": string (the ingredient),
      "note": string | null (e.g. "sifted", "chopped", "room temperature")
    }
  ],
  "steps": string[] (numbered instructions as plain strings),
  "notes": string | null (tips, variations, storage advice ONLY)
}

Rules:
- The "ingredients" array MUST NOT be empty. Every recipe has ingredients. Extract every single one, even if they appear in a paragraph, table, or run-on sentence. Never summarize or skip ingredients.
- The "steps" array MUST NOT be empty. Extract every instruction step, even if the steps are embedded in prose.
- NEVER put ingredient or instruction content into "notes". The notes field is ONLY for tips, variations, substitutions, and storage advice that are not ingredients or steps.
- Extract ALL ingredients, even if listed in paragraphs.
- Convert fractions to decimals: "1/2 cup" → quantity: 0.5, unit: "cups".
- Convert unicode fractions: "½" → 0.5.
- Normalize units to common abbreviations: cups, tbsp, tsp, oz, lb, g, kg, ml, l.
- If a quantity is a range ("2-3 cloves"), use the first number.
- If no quantity is given ("salt to taste"), quantity is null.
- Steps should be imperative ("Chop onions", not "You should chop onions").
- Tags: use 1-5 relevant lowercase tags (cuisine, meal type, diet restrictions, main ingredient).
- Be thorough but concise. Do not add commentary outside the JSON.`;

/** Maximum number of LLM attempts when validation rejects the output. */
const MAX_PARSE_ATTEMPTS = 3;

/**
 * Parse a recipe from a URL or raw text using the LLM.
 * Returns a validated Recipe with id and imported date stamped.
 */
export async function parseRecipeFromUrl(url: string): Promise<Recipe> {
  const page = await fetchPage(url);
  const text = buildPromptText(page.text, page.title, page.jsonLd);
  const raw = await callLlmWithRetry(text);
  return validateAndStamp(raw, url);
}

/**
 * Parse a recipe from raw text (user-pasted).
 */
export async function parseRecipeFromText(text: string): Promise<Recipe> {
  const raw = await callLlmWithRetry(text);
  return validateAndStamp(raw, null);
}

function buildPromptText(pageText: string, title: string | null, jsonLd: string | null): string {
  let text = '';
  if (title) text += `Page title: ${title}\n\n`;
  if (jsonLd) text += `Structured data (JSON-LD):\n${jsonLd}\n\n`;
  text += `Page content:\n${pageText}`;
  return text;
}

/**
 * Call the LLM, validating each response. On rejection, append the bad
 * response plus a corrective message and retry (up to MAX_PARSE_ATTEMPTS).
 * Throws if all attempts fail validation.
 */
async function callLlmWithRetry(text: string): Promise<unknown> {
  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: text },
  ];

  let lastProblem = 'unknown error';

  for (let attempt = 1; attempt <= MAX_PARSE_ATTEMPTS; attempt++) {
    const response = await chat(messages, {
      temperature: 0.2,
      jsonMode: true,
      jsonSchema: recipeJsonSchema,
    });

    const result = validateAttempt(response);
    if (result.ok) {
      return result.data;
    }

    lastProblem = result.problem ?? 'unknown error';
    console.warn(
      `Recipe parse attempt ${attempt}/${MAX_PARSE_ATTEMPTS} rejected: ${lastProblem}`
    );

    if (attempt < MAX_PARSE_ATTEMPTS) {
      // Feed the rejected response back with a corrective instruction
      messages.push({ role: 'assistant', content: response });
      messages.push({
        role: 'user',
        content: `REJECTED: ${lastProblem}. Re-extract the recipe from the source text above. The "ingredients" array must contain every ingredient and the "steps" array must contain every instruction. Return ONLY the corrected JSON.`,
      });
    }
  }

  throw new Error(
    `Recipe extraction failed after ${MAX_PARSE_ATTEMPTS} attempts. Last problem: ${lastProblem}`
  );
}

interface AttemptResult {
  ok: boolean;
  data?: unknown;
  problem?: string;
}

/**
 * Validate a single LLM response: JSON parse, zod schema, and non-empty
 * ingredients/steps. Returns a description of the first problem found.
 */
function validateAttempt(raw: string): AttemptResult {
  // The LLM should return pure JSON, but sometimes wraps it in markdown fences
  const cleaned = raw.trim();
  const jsonMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  const jsonStr = jsonMatch ? jsonMatch[1] : cleaned;

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    return { ok: false, problem: 'response was not valid JSON' };
  }

  const result = recipeSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ');
    return { ok: false, problem: `schema validation failed: ${issues}` };
  }

  const data = result.data;
  if (data.ingredients.length === 0) {
    return {
      ok: false,
      problem: 'the "ingredients" array was empty — every ingredient from the source must be extracted',
    };
  }
  if (data.steps.length === 0) {
    return {
      ok: false,
      problem: 'the "steps" array was empty — every instruction from the source must be extracted',
    };
  }

  return { ok: true, data };
}

function validateAndStamp(raw: unknown, sourceUrl: string | null): Recipe {
  const parsed = recipeSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join(', ');
    throw new Error(`Recipe validation failed: ${issues}`);
  }

  const input = parsed.data;
  // Always use the actual source URL if we have one, override LLM's guess
  if (sourceUrl) {
    input.source = sourceUrl;
  }

  const id = slugify(input.title);
  return toRecipe(input, id);
}
