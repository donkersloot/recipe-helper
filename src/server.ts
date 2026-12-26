import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { join } from 'node:path';
import { config, ensureRecipesDir } from './config.js';
import { parseRecipeFromUrl, parseRecipeFromText } from './ingest/parse.js';
import { saveRecipe, deleteRecipe, listRecipeIds } from './store/writer.js';
import { readRecipe, readAllRecipes } from './store/reader.js';
import { searchRecipes, filterByTags } from './search.js';
import { scaleRecipe } from './scale.js';
import { listModels } from './ingest/llm.js';
import type { Recipe } from './types.js';

const fastify = Fastify({
  logger: true,
});

// Ensure recipes directory exists
ensureRecipesDir();

// Register static file serving for the web UI
fastify.register(fastifyStatic, {
  root: join(process.cwd(), 'web', 'dist'),
  prefix: '/',
  wildcard: true,
  setHeaders: (res, path) => {
    // Cache assets with content hashes
    if (path.includes('/assets/')) {
      res.setHeader('cache-control', 'public, max-age=31536000, immutable');
    }
  },
});

// API routes

fastify.get('/api/health', async () => {
  const models = await listModels();
  return {
    status: 'ok',
    llmModel: config.llmModel,
    llmBaseUrl: config.llmBaseUrl,
    availableModels: models,
    recipesCount: listRecipeIds().length,
  };
});

fastify.get('/api/recipes', async (request, reply) => {
  const { q, tags } = request.query as { q?: string; tags?: string };

  let recipes = readAllRecipes();

  // Apply search if query provided
  if (q) {
    recipes = searchRecipes(recipes, q);
  }

  // Apply tag filter if provided
  if (tags) {
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    recipes = filterByTags(recipes, tagList);
  }

  return { recipes };
});

fastify.get('/api/recipes/:id', async (request, reply) => {
  const { id } = request.params as { id: string };
  const { scale } = request.query as { scale?: string };

  let recipe = readRecipe(id);
  if (!recipe) {
    reply.code(404);
    return { error: 'Recipe not found' };
  }

  // Apply scaling if requested
  if (scale) {
    const factor = parseFloat(scale);
    if (isNaN(factor) || factor <= 0) {
      reply.code(400);
      return { error: 'Invalid scale factor' };
    }
    recipe = scaleRecipe(recipe, factor);
  }

  return { recipe };
});

fastify.post('/api/recipes/import', async (request, reply) => {
  const { url, text } = request.body as { url?: string; text?: string };

  if (!url && !text) {
    reply.code(400);
    return { error: 'Either url or text must be provided' };
  }

  try {
    let recipe: Recipe;

    if (url) {
      recipe = await parseRecipeFromUrl(url);
    } else {
      recipe = await parseRecipeFromText(text!);
    }

    const saved = saveRecipe(recipe);
    reply.code(201);
    return { recipe: saved };
  } catch (err) {
    request.log.error(err);
    reply.code(500);
    return { error: err instanceof Error ? err.message : 'Import failed' };
  }
});

fastify.delete('/api/recipes/:id', async (request, reply) => {
  const { id } = request.params as { id: string };

  const deleted = deleteRecipe(id);
  if (!deleted) {
    reply.code(404);
    return { error: 'Recipe not found' };
  }

  return { ok: true };
});

// SPA fallback: serve index.html for all non-API routes
fastify.setNotFoundHandler((request, reply) => {
  if (request.url.startsWith('/api/')) {
    reply.code(404);
    return { error: 'Not found' };
  }
  reply.type('text/html').sendFile('index.html');
});

// Start server
const start = async () => {
  try {
    await fastify.listen({ port: config.port, host: '0.0.0.0' });
    console.log(`Recipe Helper server listening on http://localhost:${config.port}`);
    console.log(`Recipes directory: ${config.recipesDir}`);
    console.log(`LLM endpoint: ${config.llmBaseUrl} (model: ${config.llmModel})`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
