# Recipe Helper

A local-first recipe management system with LLM-powered ingestion, markdown flat-file storage, full-text search, ingredient scaling, and a web UI.

## Features

- **LLM-powered recipe ingestion**: Paste a URL or raw recipe text, and the system extracts a standardized recipe using any OpenAI-compatible LLM (LM Studio, OpenAI, etc.)
- **Markdown flat-file storage**: Recipes stored as human-readable markdown with YAML frontmatter
- **Full-text search**: Search across titles, tags, ingredients, and instructions
- **Ingredient scaling**: Scale recipes up or down (e.g., double a recipe, halve it)
- **Web UI**: Clean, dark-themed interface for browsing, searching, and viewing recipes
- **Local-first**: Everything runs on your machine; no cloud dependencies required

## Tech Stack

- **Backend**: Node.js + Fastify + TypeScript
- **Frontend**: Preact + Vite
- **Storage**: Markdown files with YAML frontmatter
- **LLM**: Any OpenAI-compatible API (defaults to LM Studio at localhost:1234)

## Setup

### Prerequisites

- Node.js 20+ (tested with Node 22)
- An LLM endpoint (LM Studio recommended for local use)

### Installation

```bash
# Install dependencies
npm install

# Copy and edit environment config
cp .env.example .env
# Edit .env to set your LLM_BASE_URL, LLM_MODEL, etc.

# Build
npm run build

# Start the server
npm start
```

The server will start on http://localhost:3000 (or the port specified in `.env`).

### Development

```bash
# Run server with hot reload
npm run dev:server

# Run web UI with hot reload (in another terminal)
npm run dev:web

# Or run both together
npm run dev
```

## Configuration

Edit `.env` to configure:

- `PORT`: Server port (default: 3000)
- `LLM_BASE_URL`: OpenAI-compatible API endpoint (default: http://localhost:1234/v1)
- `LLM_MODEL`: Model name (default: qwen/qwen4-35b-a3b)
- `LLM_API_KEY`: API key (default: lmstudio for local)
- `RECIPES_DIR`: Directory for recipe storage (default: ./recipes)
- `LLM_TIMEOUT_MS`: LLM request timeout (default: 120000)
- `FETCH_TIMEOUT_MS`: URL fetch timeout (default: 15000)
- `MAX_PAGE_CHARS`: Max characters to extract from web pages (default: 60000)

## API

### GET /api/health

Health check endpoint. Returns LLM status and recipe count.

### GET /api/recipes

List all recipes. Supports query parameters:

- `q`: Search query (searches title, tags, ingredients, steps)
- `tags`: Comma-separated list of tags to filter by

### GET /api/recipes/:id

Get a single recipe by ID. Supports query parameters:

- `scale`: Scale factor (e.g., `2` to double, `0.5` to halve)

### POST /api/recipes/import

Import a recipe. Request body:

```json
{
  "url": "https://example.com/recipe"
}
```

or

```json
{
  "text": "Raw recipe text..."
}
```

### DELETE /api/recipes/:id

Delete a recipe by ID.

## Storage Format

Recipes are stored as markdown files with YAML frontmatter:

```markdown
---
title: Classic Chocolate Chip Cookies
imported: '2026-12-25'
tags:
  - dessert
  - baking
---

# Classic Chocolate Chip Cookies

## Ingredients

- 2 1/4 cups all-purpose flour
- 1/2 tsp baking soda
- 1 tsp salt
- 1 cup butter, softened
...

## Instructions

1. Heat oven to 375°F.
2. Place flour, baking soda and salt in a bowl.
...
```

## Architecture

```
src/
  config.ts          # Configuration management
  types.ts           # Recipe types and zod schemas
  ingredients.ts     # Ingredient parsing and scaling
  search.ts          # Full-text search
  scale.ts           # Recipe scaling logic
  server.ts          # Fastify server
  ingest/
    fetch.ts         # URL fetching and HTML extraction
    llm.ts           # OpenAI-compatible client
    parse.ts         # Recipe parsing orchestration
    schema.ts        # JSON schema for structured output
  store/
    writer.ts        # Save recipes to disk
    reader.ts        # Read recipes from disk

web/
  src/
    App.tsx          # Main Preact component
    api.ts           # API client
    components/      # UI components
    styles.css       # Styling
```

