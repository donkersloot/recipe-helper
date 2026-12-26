/**
 * JSON Schema for recipe structured output.
 * Used with LM Studio's json_schema response format.
 */
export const recipeJsonSchema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'The recipe title',
    },
    source: {
      type: ['string', 'null'],
      description: 'Source URL if available',
    },
    tags: {
      type: 'array',
      items: { type: 'string' },
      description: 'Lowercase tags (cuisine, meal type, diet)',
    },
    yield: {
      type: ['string', 'null'],
      description: 'Yield description (e.g., "4 servings", "2 dozen")',
    },
    servings: {
      type: ['number', 'null'],
      description: 'Number of servings',
    },
    prepTimeMin: {
      type: ['number', 'null'],
      description: 'Preparation time in minutes',
    },
    cookTimeMin: {
      type: ['number', 'null'],
      description: 'Cooking time in minutes',
    },
    ingredients: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          quantity: {
            type: ['number', 'null'],
            description: 'Quantity (null for "to taste")',
          },
          unit: {
            type: ['string', 'null'],
            description: 'Unit of measurement',
          },
          name: {
            type: 'string',
            description: 'Ingredient name',
          },
          note: {
            type: ['string', 'null'],
            description: 'Preparation note (e.g., "sifted", "chopped")',
          },
        },
        required: ['name'],
      },
    },
    steps: {
      type: 'array',
      minItems: 1,
      items: { type: 'string' },
      description: 'Instruction steps',
    },
    notes: {
      type: ['string', 'null'],
      description: 'Additional notes or tips',
    },
  },
  required: ['title', 'ingredients', 'steps'],
};
