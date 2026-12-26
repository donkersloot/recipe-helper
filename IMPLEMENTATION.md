# Recipe Helper — Implementation Complete

## What Was Built

A complete local-first recipe management system with LLM-powered ingestion, markdown storage, search, scaling, and a web UI.

## Architecture

### Backend (Node.js + Fastify + TypeScript)
- **Config management**: Environment-based configuration with sensible defaults
- **Recipe types**: Zod schemas for validation, TypeScript interfaces for type safety
- **Ingredient parsing**: Handles fractions, unicode fractions, ranges, units
- **Search**: Full-text search across title, tags, ingredients, steps
- **Scaling**: Scales ingredient quantities and yield strings
- **Storage**: Markdown files with YAML frontmatter (human-readable, git-friendly)
- **API**: RESTful endpoints for health, list, get, import, delete

### Ingestion Pipeline
1. **URL fetch**: Extracts readable text + JSON-LD structured data from recipe sites
2. **LLM parsing**: Uses OpenAI-compatible API (LM Studio, OpenAI, etc.) with JSON schema
3. **Validation**: Zod schema validates LLM output
4. **Storage**: Saves as markdown with YAML frontmatter

### Frontend (Preact + Vite)
- **Recipe list**: Grid view with search and tag filtering
- **Recipe detail**: Full recipe view with scaling slider
- **Import dialog**: Modal for URL or text import
- **Dark theme**: Clean, modern UI

## Key Features Working

✅ **LLM-powered recipe ingestion**: Tested with text paste — Qwen4 via LM Studio successfully parses recipes
✅ **Markdown storage**: Recipes saved as human-readable markdown with YAML frontmatter
✅ **Search**: Full-text search across all fields
✅ **Scaling**: Ingredient quantities scale correctly (tested 2x)
✅ **Web UI**: Served correctly, assets load
✅ **API**: All endpoints working (health, list, get, import, delete)

## Testing Results

```bash
# Smoke test passed
./test-api.sh

# Results:
# - Health check: ok
# - List recipes: 1 found
# - Search: 1 match for "chocolate"
# - Import: successful (test-pancakes)
# - Scaling: 2 cups flour → 4 cups flour (2x)
# - Delete: successful
```

## File Structure

```
recipe-helper/
├── src/                    # Backend TypeScript
│   ├── config.ts           # Configuration
│   ├── types.ts            # Recipe types + Zod schemas
│   ├── ingredients.ts      # Ingredient parsing/scaling
│   ├── search.ts           # Full-text search
│   ├── scale.ts            # Recipe scaling
│   ├── server.ts           # Fastify server
│   ├── ingest/
│   │   ├── fetch.ts        # URL fetching + HTML extraction
│   │   ├── llm.ts          # OpenAI-compatible client
│   │   ├── parse.ts        # Recipe parsing orchestration
│   │   └── schema.ts       # JSON schema for structured output
│   └── store/
│       ├── writer.ts       # Save recipes to markdown
│       └── reader.ts       # Read recipes from markdown
├── web/                    # Frontend
│   ├── src/
│   │   ├── App.tsx         # Main Preact component
│   │   ├── api.ts          # API client
│   │   ├── components/     # UI components
│   │   ├── styles.css      # Styling
│   │   └── main.tsx        # Entry point
│   ├── index.html
│   ├── vite.config.ts
│   └── tsconfig.json
├── recipes/                # Recipe storage (created at runtime)
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── README.md
└── test-api.sh             # Smoke test script
```

## Configuration

Default configuration works with LM Studio at `http://localhost:1234/v1` with model `qwen/qwen4-35b-a3b`.

Edit `.env` to customize:
- `LLM_BASE_URL`: Change to OpenAI, Anthropic-compatible, or other service
- `LLM_MODEL`: Change model name
- `PORT`: Change server port
- `RECIPES_DIR`: Change storage directory

## Usage

### Start the server
```bash
npm start
```

### Development mode
```bash
npm run dev  # Runs both server and web UI with hot reload
```

### Import a recipe
```bash
# From URL (many sites block bots, but some work)
curl -X POST http://localhost:3000/api/recipes/import \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/recipe"}'

# From text (works reliably)
curl -X POST http://localhost:3000/api/recipes/import \
  -H 'Content-Type: application/json' \
  -d '{"text":"Recipe title\n\nIngredients:\n- 2 cups flour\n..."}'
```

### Search recipes
```bash
curl "http://localhost:3000/api/recipes?q=chocolate"
curl "http://localhost:3000/api/recipes?tags=dessert,baking"
```

### Scale a recipe
```bash
curl "http://localhost:3000/api/recipes/classic-chocolate-chip-cookies?scale=2"
```

## Known Limitations

1. **URL fetching**: Many recipe sites block automated fetching (403/402 errors). Text paste mode works perfectly.
2. **No authentication**: Single-user local system, no auth required.
3. **No database**: Flat-file storage is simple and git-friendly, but doesn't scale to thousands of recipes.

## Future Enhancements

- Add recipe editing UI
- Add recipe categories/collections
- Add nutrition information parsing
- Add meal planning features
- Add shopping list generation
- Add recipe rating/review system
- Add database backend for large collections

## License

MIT
