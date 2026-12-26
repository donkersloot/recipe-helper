# Quick Start Guide

## 1. Install Node.js

If you don't have Node.js 20+ installed:

```bash
# Using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 22
nvm use 22

# Or using system package manager (Ubuntu/Debian)
sudo apt-get install nodejs npm
```

## 2. Install Dependencies

```bash
cd /home/donkers/Desktop/src/recipe-helper
npm install
```

## 3. Configure LLM Endpoint

Copy the example config and edit if needed:

```bash
cp .env.example .env
```

Default settings work with LM Studio at `http://localhost:1234/v1` with model `qwen/qwen4-35b-a3b`.

To use OpenAI instead:
```bash
# Edit .env
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4
LLM_API_KEY=sk-your-key-here
```

## 4. Build and Start

```bash
# Build the application
npm run build

# Start the server
npm start
```

The server will start on http://localhost:3000

## 5. Use the Application

### Web UI
Open http://localhost:3000 in your browser.

### API
```bash
# Health check
curl http://localhost:3000/api/health

# List recipes
curl http://localhost:3000/api/recipes

# Search recipes
curl "http://localhost:3000/api/recipes?q=chocolate"

# Import a recipe (from text)
curl -X POST http://localhost:3000/api/recipes/import \
  -H 'Content-Type: application/json' \
  -d '{"text":"Your recipe text here..."}'

# Import a recipe (from URL)
curl -X POST http://localhost:3000/api/recipes/import \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/recipe"}'

# Get a recipe with scaling
curl "http://localhost:3000/api/recipes/my-recipe?scale=2"

# Delete a recipe
curl -X DELETE http://localhost:3000/api/recipes/my-recipe
```

### Run Smoke Test
```bash
./test-api.sh
```

## 6. Development Mode

For development with hot reload:

```bash
# Run both server and web UI with hot reload
npm run dev

# Or run separately
npm run dev:server  # Terminal 1
npm run dev:web     # Terminal 2
```

## 7. Storage

Recipes are stored as markdown files in the `recipes/` directory:

```
recipes/
  classic-chocolate-chip-cookies.md
  test-pancakes.md
  ...
```

Each file contains YAML frontmatter + markdown body:

```markdown
---
title: Classic Chocolate Chip Cookies
imported: '2026-12-25'
tags: []
---

# Classic Chocolate Chip Cookies

## Ingredients

- 2 1/4 cups all-purpose flour
...

## Instructions

1. Heat oven to 375°F.
...
```

## Troubleshooting

### "Cannot find module" errors
```bash
rm -rf node_modules package-lock.json
npm install
```

### LLM connection errors
- Check that LM Studio is running and the server is enabled
- Verify the endpoint in `.env` matches your LM Studio settings
- Test with: `curl http://localhost:1234/v1/models`

### Port already in use
```bash
# Change PORT in .env
PORT=3001
```

### Recipes not saving
- Check that the `recipes/` directory exists and is writable
- Check server logs for errors

## Next Steps

- Import your recipe collection
- Customize the UI styling in `web/src/styles.css`
- Add more LLM models or switch to cloud APIs
- Set up a database backend for large collections
- Add authentication if needed
