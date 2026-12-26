#!/bin/bash
# Quick smoke test for Recipe Helper API

set -e

BASE_URL="${1:-http://localhost:3000}"

echo "=== Recipe Helper API Smoke Test ==="
echo "Base URL: $BASE_URL"
echo ""

# Health check
echo "1. Health check..."
curl -s "$BASE_URL/api/health" | jq -r '.status'
echo ""

# List recipes
echo "2. List recipes..."
RECIPE_COUNT=$(curl -s "$BASE_URL/api/recipes" | jq '.recipes | length')
echo "Found $RECIPE_COUNT recipes"
echo ""

# Search
echo "3. Search for 'chocolate'..."
SEARCH_COUNT=$(curl -s "$BASE_URL/api/recipes?q=chocolate" | jq '.recipes | length')
echo "Found $SEARCH_COUNT matching recipes"
echo ""

# Import a test recipe
echo "4. Import test recipe..."
IMPORT_RESULT=$(curl -s -X POST "$BASE_URL/api/recipes/import" \
  -H 'Content-Type: application/json' \
  -d '{"text":"Test Pancakes\n\nIngredients:\n- 2 cups flour\n- 2 eggs\n- 1 cup milk\n\nInstructions:\n1. Mix dry ingredients\n2. Add wet ingredients\n3. Cook on griddle"}')
RECIPE_ID=$(echo "$IMPORT_RESULT" | jq -r '.recipe.id')
echo "Imported recipe ID: $RECIPE_ID"
echo ""

# Get recipe with scaling
echo "5. Get recipe with scale=2..."
curl -s "$BASE_URL/api/recipes/$RECIPE_ID?scale=2" | jq '.recipe.ingredients[0]'
echo ""

# Delete test recipe
echo "6. Delete test recipe..."
curl -s -X DELETE "$BASE_URL/api/recipes/$RECIPE_ID" | jq -r '.ok'
echo ""

echo "=== Smoke test complete ==="
