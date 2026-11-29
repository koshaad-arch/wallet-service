'use strict';

const p = (name, description, schema = { type: 'string' }, example) => ({ name, in: 'query', required: false, description, schema, ...(example !== undefined ? { example } : {}) });

const FILTERS = [
  p('q', 'Full-text search over name, cuisine, category, main ingredient, ingredients and tags. Prefix matching ("pan" matches "paneer").', { type: 'string' }, 'paneer tikka'),
  p('course', 'Comma-separated. e.g. Main Course, Breakfast, Snack, Starter, Dessert, Beverage, Soup, Side Dish, Bread, Accompaniment', { type: 'string' }, 'Breakfast'),
  p('category', 'Comma-separated. e.g. Dal, Dosa, Biryani, Pulao, Curry, Dry Sabzi, Kheer, Chaat… (see /taxonomy)', { type: 'string' }),
  p('cuisine', 'Comma-separated regional cuisine. e.g. Gujarati, Punjabi, Kerala, Chettinad, Bengali (see /taxonomy)', { type: 'string' }),
  p('zone', 'North, South, East, West, Central, Northeast, Pan-India', { type: 'string' }),
  p('diet', 'Comma-separated; all must match: vegan, jain, no_onion_garlic, gluten_free, dairy_free, nut_free, vrat', { type: 'string' }, 'jain'),
  p('exclude_allergens', 'Comma-separated: dairy, gluten, tree_nuts, peanut, sesame, soy', { type: 'string' }),
  p('include_ingredients', 'Comma-separated ingredient keys or names that must all be present', { type: 'string' }, 'paneer,spinach'),
  p('exclude_ingredients', 'Comma-separated ingredient keys or names to exclude', { type: 'string' }),
  p('max_time', 'Maximum total minutes (prep + cook, excluding soaking/fermenting)', { type: 'integer' }, 30),
  p('no_soaking', 'true = only recipes with no soaking or fermenting step', { type: 'boolean' }),
  p('max_calories', 'Maximum estimated kcal per serving', { type: 'integer' }),
  p('min_calories', 'Minimum estimated kcal per serving', { type: 'integer' }),
  p('min_protein', 'Minimum estimated protein (g) per serving', { type: 'integer' }),
  p('spice_min', 'Spice level 1 (very mild) – 5 (fiery)', { type: 'integer', minimum: 1, maximum: 5 }),
  p('spice_max', 'Spice level 1 (very mild) – 5 (fiery)', { type: 'integer', minimum: 1, maximum: 5 }),
  p('difficulty', 'Comma-separated: Easy, Medium, Hard', { type: 'string' }),
  p('cooking_method', 'e.g. Stovetop, Instant Pot, Pressure cooker, Air fryer, Tawa, Steamed, Oven-baked, No-cook', { type: 'string' }),
  p('max_ingredients', 'Maximum number of ingredient lines', { type: 'integer' }),
  p('tags', 'Comma-separated tags that must all be present, e.g. lunchbox, quick, high-protein, festive, millet', { type: 'string' }),
  p('kind', '"base" for original recipes only, "variant" for diet/method variants only', { type: 'string', enum: ['base', 'variant'] }),
];
const PAGING = [p('page', 'Page number (1-based)', { type: 'integer', minimum: 1, default: 1 }), p('limit', 'Results per page (max 100)', { type: 'integer', minimum: 1, maximum: 100, default: 20 })];
const FIELDS = p('fields', '"summary" (default) or "full" to include ingredients, steps and nutrition in list responses', { type: 'string', enum: ['summary', 'full'] });

const Diet = { type: 'object', properties: Object.fromEntries(['vegetarian', 'vegan', 'jain', 'no_onion_garlic', 'gluten_free', 'dairy_free', 'nut_free', 'vrat_friendly'].map((k) => [k, { type: 'boolean' }])) };
const Summary = {
  type: 'object',
  properties: {
    id: { type: 'integer', example: 1 }, slug: { type: 'string', example: 'punjabi-aloo-gobi-sabzi' }, name: { type: 'string' }, english_name: { type: 'string' }, description: { type: 'string' },
    cuisine: { type: 'string' }, region: { type: 'object', properties: { zone: { type: 'string' }, state: { type: 'string', nullable: true } } }, course: { type: 'string' }, category: { type: 'string' },
    main_ingredient: { type: 'string' }, total_minutes: { type: 'integer' }, difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] }, spice_level: { type: 'integer' }, cooking_method: { type: 'string' },
    calories_per_serving: { type: 'integer' }, diet: Diet, allergens: { type: 'array', items: { type: 'string' } }, tags: { type: 'array', items: { type: 'string' } },
    variant: { type: 'object', properties: { kind: { type: 'string', enum: ['base', 'variant'] }, base_id: { type: 'integer', nullable: true }, diet_variant: { type: 'string', nullable: true }, method_variant: { type: 'string', nullable: true } } },
    image_url: { type: 'string', nullable: true, description: 'Always null — the dataset ships without photos' },
  },
};
const Recipe = {
  allOf: [Summary, {
    type: 'object',
    properties: {
      servings: { type: 'integer' },
      time: { type: 'object', properties: Object.fromEntries(['prep_minutes', 'cook_minutes', 'total_minutes', 'soak_minutes', 'marinate_minutes', 'ferment_minutes'].map((k) => [k, { type: 'integer' }])) },
      ingredients: { type: 'array', items: { type: 'object', properties: { key: { type: 'string' }, name: { type: 'string' }, quantity: { type: 'number', nullable: true }, unit: { type: 'string', nullable: true }, note: { type: 'string', nullable: true }, display: { type: 'string', example: '2 tbsp Ghee' }, approx_grams: { type: 'integer' } } } },
      steps: { type: 'array', items: { type: 'object', properties: { step: { type: 'integer' }, text: { type: 'string' } } } },
      tips: { type: 'array', items: { type: 'string' } },
      nutrition_per_serving: { type: 'object', description: 'Estimated from ingredient averages — not lab-tested', properties: { kcal: { type: 'integer' }, protein: { type: 'number' }, carbs: { type: 'number' }, fat: { type: 'number' }, fiber: { type: 'number' }, estimated: { type: 'boolean' } } },
      pairs_with: { type: 'array', items: { type: 'string' } },
    },
  }],
};
const ListMeta = { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, total_pages: { type: 'integer' } } };
const ok = (schema, description = 'OK') => ({ 200: { description, content: { 'application/json': { schema } } }, 400: { $ref: '#/components/responses/BadRequest' }, 401: { $ref: '#/components/responses/Unauthorized' }, 429: { $ref: '#/components/responses/TooMany' } });

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Indian Vegetarian Recipes API',
    version: '1.0.0',
    description: [
      '100,000 Indian vegetarian recipes across 40+ regional cuisines, with structured ingredients, steps, estimated nutrition, diet flags (vegan, Jain, no-onion-no-garlic, gluten-free, vrat) and allergen info.',
      '',
      '**About the data:** recipes are generated from a hand-curated culinary knowledge base (regional tempering styles, dish templates, vegetables, local names and cooking methods). Each recipe is either a `base` recipe or a `variant` of one (Jain, vegan, no-onion-no-garlic, Instant Pot, air fryer, low-oil, millet…). Nutrition is estimated. Review recipes before publishing them as tested.',
      '',
      'Authentication: if the server sets `API_KEYS`, send your key in the `x-api-key` header.',
    ].join('\n'),
  },
  servers: [{ url: '/api/v1' }],
  security: [{ ApiKey: [] }, {}],
  tags: [{ name: 'Recipes' }, { name: 'Discovery' }, { name: 'Reference' }],
  paths: {
    '/recipes': { get: { tags: ['Recipes'], summary: 'Search and filter recipes', parameters: [...FILTERS, p('sort', 'relevance (default when q is set), id, name, total_time, calories, protein, spice_level, ingredient_count', { type: 'string' }), p('order', 'asc | desc', { type: 'string' }), FIELDS, ...PAGING], responses: ok({ type: 'object', properties: { data: { type: 'array', items: Summary }, meta: ListMeta, links: { type: 'object' } } }) } },
    '/recipes/{id}': { get: { tags: ['Recipes'], summary: 'Get one recipe by numeric id or slug', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'hyderabadi-veg-dum-biryani' }, p('servings', 'Scale ingredient quantities to this many servings', { type: 'integer', minimum: 1, maximum: 100 }, 6), p('adults', 'Cook for this many adults (overrides servings; adds a family nutrition block)', { type: 'integer' }, 2), p('kids', 'Number of children (a child portion is ~60% of an adult portion)', { type: 'integer' }, 1)], responses: { ...ok({ type: 'object', properties: { data: Recipe } }), 404: { $ref: '#/components/responses/NotFound' } } } },
    '/recipes/{id}/variants': { get: { tags: ['Recipes'], summary: 'Get the base recipe and all its diet/method variants', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: ok({ type: 'object', properties: { base_id: { type: 'integer' }, data: { type: 'array', items: Summary } } }) } },
    '/recipes/random': { get: { tags: ['Discovery'], summary: 'Random recipe(s), optionally filtered. Pass `seed` (e.g. today\'s date) for a stable "recipe of the day".', parameters: [p('count', '1–50', { type: 'integer', minimum: 1, maximum: 50, default: 1 }), p('seed', 'Any string; the same seed + filters returns the same picks', { type: 'string' }, '2026-11-29'), FIELDS, ...FILTERS], responses: ok({ type: 'object', properties: { data: { type: 'array', items: Summary } } }) } },
    '/recipes/by-ingredients': { get: { tags: ['Discovery'], summary: '"What can I cook?" — recipes you can make with what you have', description: 'Pantry staples (salt, spices, oil, water, chillies, ginger, garlic, fresh herbs, sugar, jaggery, lemon, tamarind) are assumed available.', parameters: [{ ...p('have', 'Comma-separated ingredient keys or names you have', { type: 'string' }, 'potato,peas,tomato,onion'), required: true }, p('max_missing', 'Max number of non-pantry ingredients you are allowed to be missing (default 2)', { type: 'integer', minimum: 0, maximum: 10, default: 2 }), ...FILTERS.filter((f) => f.name !== 'q'), ...PAGING], responses: ok({ type: 'object' }) } },
    '/meals/suggest': { get: { tags: ['Discovery'], summary: 'Complete meal suggestions (e.g. sabzi + dal + roti + raita) for breakfast, lunch, snack or dinner, scaled for a family', description: 'Uses what you have (`have`) to pick the main dishes, adds sides, and returns family-scaled servings plus nutrition per adult, per kid and in total. Accepts all recipe filters (diet, max_time, exclude_allergens…).', parameters: [p('meal', 'breakfast | lunch | snack | dinner', { type: 'string', default: 'lunch' }, 'dinner'), p('have', 'Ingredients you have (English or Hindi/regional names: aloo, pyaz, paneer, bhindi…)', { type: 'string' }, 'aloo,pyaz,tamatar,paneer'), p('adults', 'Adults', { type: 'integer', default: 2 }, 2), p('kids', 'Children', { type: 'integer', default: 0 }, 1), p('kid_friendly', 'true = keep spice mild (≤2) when kids > 0', { type: 'boolean' }), p('count', 'Number of meal options (1–12, default 6)', { type: 'integer' }), p('seed', 'Same seed returns the same suggestions; change it to shuffle', { type: 'string' }), ...FILTERS.filter((f) => !['q', 'course', 'category', 'kind'].includes(f.name))], responses: ok({ type: 'object' }) } },
    '/search/suggest': { get: { tags: ['Discovery'], summary: 'Autocomplete recipe names', parameters: [{ ...p('q', 'Partial text', { type: 'string' }, 'masala do'), required: true }, p('limit', 'Max 20', { type: 'integer', default: 10 })], responses: ok({ type: 'object' }) } },
    '/ingredients': { get: { tags: ['Reference'], summary: 'List ingredients (keys usable in filters) with nutrition per 100 g and recipe counts', parameters: [p('q', 'Filter by name or key'), p('category', 'e.g. vegetable, legume, grain, spice, dairy')], responses: ok({ type: 'object' }) } },
    '/taxonomy': { get: { tags: ['Reference'], summary: 'All filter values with counts (courses, categories, cuisines, zones, methods, tags…)', responses: ok({ type: 'object' }) } },
    '/stats': { get: { tags: ['Reference'], summary: 'Dataset statistics', responses: ok({ type: 'object' }) } },
  },
  components: {
    securitySchemes: { ApiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' } },
    schemas: { RecipeSummary: Summary, Recipe },
    responses: {
      BadRequest: { description: 'Invalid parameter', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
      Unauthorized: { description: 'Missing or invalid API key (only when the server requires keys)' },
      NotFound: { description: 'Not found' },
      TooMany: { description: 'Rate limit exceeded' },
    },
  },
};
module.exports.components.schemas.Error = { type: 'object', properties: { error: { type: 'object', properties: { status: { type: 'integer' }, message: { type: 'string' } } } } };
