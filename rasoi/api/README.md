# Indian Vegetarian Recipes API

A self-hosted REST API serving **100,000 Indian vegetarian recipes** that any app or website can use. Each recipe has structured ingredients (with quantities and units), step-by-step instructions, estimated nutrition, diet flags (vegan, Jain, no onion/garlic, gluten-free, vrat) and allergens.

- **58 regional cuisines and styles**: Punjabi, Gujarati, Kathiawadi, Surti, Rajasthani, Maharashtrian, Malvani, Kolhapuri, Khandeshi, Varhadi, Goan, Konkani, Tamil, Chettinad, Kongunadu, Tamil Brahmin, Kerala (Nadan, Sadya), Udupi, Mangalorean, Andhra, Telangana, Hyderabadi, Bengali, Odia, Bihari, Assamese, Kashmiri, Himachali, Kumaoni, Awadhi, Mughlai, Sindhi, Parsi, Indo-Chinese, Mumbai and Delhi street food, and more.
- **77 dish categories**: sabzis, curries, dals, sambar, rasam, kadhi, biryani, pulao, khichdi, variety rice, parathas, theplas, dosas, idlis, uttapams, upma, poha, chillas, pakoras, tikkis, tikkas, samosas, dhokla, chaat, pav bhaji, sandwiches, rolls, Indo-Chinese, halwa, kheer, payasam, ladoos, barfi, chikki, kulfi, shrikhand, raita, chutneys, pickles, soups, lassi, chai, sharbats, vrat food…
- **Built-in "what can I cook?"** search, full-text search with autocomplete, servings scaling, a "recipe of the day" based on a seed, and an OpenAPI 3 / Swagger UI page.
- **Easy to run**: Node.js + embedded SQLite, so there is no database server to set up. Runs on Windows, macOS, Linux, Docker or AWS.

> ### About the data — please read
> No public source has 100,000 genuinely distinct, hand-tested Indian vegetarian recipes, so this dataset is **generated** from a hand-curated culinary knowledge base: regional tempering and masala styles, dish-family templates, 230+ ingredients with local names (Hindi, Gujarati, Marathi, Tamil, Malayalam, Telugu, Kannada, Bengali) and cooking methods.
>
> - **14,680 recipes are `base` recipes**, such as *Cabbage Thoran* (Kerala), *Gujarati Ringan Nu Shaak*, *Hyderabadi Veg Dum Biryani* or *Pesarattu*.
> - **85,320 are `variants` of a base recipe**, such as Jain, vegan, no-onion-no-garlic, Instant Pot, pressure cooker, air fryer, low-oil, millet or jaggery-sweetened versions. Each variant links back to its base through `variant.base_id`.
> - Every recipe passes automated checks: no onion, garlic or root vegetables in anything flagged Jain, no dairy in anything flagged vegan, and no duplicate names (run `npm run validate`).
> - **Nutrition is estimated** from average ingredient values. It is fine to display, but not for medical use.
> - Recipes are **not kitchen-tested**. Review them before you present them as tested recipes, and consider using `kind=base` for curated feeds.
> - **No photos** are included (`image_url` is always `null`).
> - Most recipes are main courses (~87%), because curries, dals and rice dishes have the most regional and method variants. Use `GET /api/v1/taxonomy` to see exact counts.

---

## Quick start

Requirements: **Node.js 18+**.

```bash
npm install        # also builds data/recipes.db (≈25 s, ≈190 MB) on first install
npm start          # http://localhost:3000  →  Swagger docs at /docs
```

Rebuild the database at any time with `npm run build-db`. The build is deterministic: the same code always produces the same IDs and content.

Try it:

```bash
curl "http://localhost:3000/api/v1/recipes?q=paneer&diet=jain&max_time=30&limit=5"
curl "http://localhost:3000/api/v1/recipes/masala-dosa?servings=6"
curl "http://localhost:3000/api/v1/recipes/by-ingredients?have=potato,peas,tomato,onion&max_missing=1"
```

## Endpoints

Base path: `/api/v1`

| Method & path | What it does |
|---|---|
| `GET /recipes` | Search and filter with pagination (see filters below) |
| `GET /recipes/{id or slug}` | Full recipe. Add `?servings=N` to scale it, or `?adults=2&kids=1` to scale for a family and get nutrition per adult, per kid and in total |
| `GET /recipes/{id}/variants` | A base recipe and all its Jain, vegan, Instant Pot and other variants |
| `GET /recipes/random` | Random recipes (`count` up to 50). Add `seed=2026-11-29` for a stable "recipe of the day" |
| `GET /recipes/by-ingredients` | "What can I cook?" Pass `have=potato,paneer,...` (English or Hindi/regional names such as `aloo`, `pyaz`, `bhindi`) and `max_missing` (default 2) |
| `GET /meals/suggest` | Complete meals for `meal=breakfast\|lunch\|snack\|dinner`, for example sabzi + dal + roti + raita, built from `have`, scaled for `adults` and `kids`, with nutrition per adult, per kid and in total. Add `kid_friendly=true` for mild spice |
| `GET /search/suggest?q=` | Autocomplete on recipe names |
| `GET /ingredients` | Ingredient keys, nutrition per 100 g and recipe counts |
| `GET /taxonomy` | Every course, category, cuisine, zone, method and tag, with counts |
| `GET /stats` | Dataset statistics |
| `GET /health`, `/docs`, `/openapi.json` | Health check, Swagger UI and the OpenAPI spec |

### Filters (for `/recipes`, `/recipes/random` and `/recipes/by-ingredients`)

| Parameter | Example |
|---|---|
| `q` | `q=paneer tikka`: full-text search with prefix matching |
| `course` | `Main Course`, `Breakfast`, `Snack`, `Starter`, `Dessert`, `Soup`, `Beverage`, `Side Dish`, `Bread`, `Accompaniment` |
| `category` / `cuisine` / `zone` | `category=Dosa`, `cuisine=Gujarati,Kathiawadi`, `zone=South` |
| `diet` | `vegan`, `jain`, `no_onion_garlic`, `gluten_free`, `dairy_free`, `nut_free`, `vrat` (comma-separated; all must match) |
| `exclude_allergens` | `dairy,gluten,tree_nuts,peanut,sesame,soy` |
| `include_ingredients` / `exclude_ingredients` | `include_ingredients=paneer,spinach`, `exclude_ingredients=onion` (keys or names) |
| `max_time`, `no_soaking=true` | Total minutes; skip recipes that need soaking or fermenting |
| `max_calories`, `min_calories`, `min_protein` | Per serving (estimated) |
| `spice_min`, `spice_max` | 1 (very mild) to 5 (fiery) |
| `difficulty` | `Easy,Medium,Hard` |
| `cooking_method` | `Stovetop`, `Instant Pot`, `Pressure cooker`, `Air fryer`, `Tawa`, `Steamed`, `Oven-baked`, `No-cook`… |
| `tags` | `lunchbox`, `quick`, `high-protein`, `millet`, `festive`, `kids`, `street-food`… |
| `kind` | `base` (original recipes only) or `variant` |
| `sort` / `order` | `relevance` (default with `q`), `id`, `name`, `total_time`, `calories`, `protein`, `spice_level`, `ingredient_count` |
| `page`, `limit` | `limit` up to 100. `fields=full` returns complete recipes in lists |

### Response shape

```jsonc
// GET /api/v1/recipes/{id}
{
  "data": {
    "id": 4471, "slug": "urulakizhangu-thoran", "name": "Urulakizhangu Thoran",
    "english_name": "Kerala-style Potato Stir-fry",
    "description": "…", "cuisine": "Kerala", "region": { "zone": "South", "state": "Kerala" },
    "course": "Main Course", "category": "Dry Sabzi", "main_ingredient": "Potato", "servings": 4,
    "time": { "prep_minutes": 10, "cook_minutes": 23, "total_minutes": 33, "soak_minutes": 0, "marinate_minutes": 0, "ferment_minutes": 0 },
    "difficulty": "Easy", "spice_level": 2, "cooking_method": "Stovetop",
    "diet": { "vegetarian": true, "vegan": true, "jain": false, "no_onion_garlic": false, "gluten_free": true, "dairy_free": true, "nut_free": true, "vrat_friendly": false },
    "allergens": [],
    "ingredients": [{ "key": "potato", "name": "Potato", "quantity": 500, "unit": "g", "note": null, "display": "500 g Potato", "approx_grams": 500 }, "…"],
    "steps": [{ "step": 1, "text": "Prep the potato: peel and cut into 2 cm cubes…" }, "…"],
    "tips": ["…"],
    "nutrition_per_serving": { "kcal": 195, "protein": 3.3, "carbs": 26.2, "fat": 8.8, "fiber": 4.4, "estimated": true },
    "pairs_with": ["Appam", "Malabar Parotta"],
    "tags": ["sabzi", "dry", "kerala", "potato", "vegan", "gluten-free"],
    "variant": { "kind": "base", "base_id": null, "diet_variant": null, "method_variant": null },
    "image_url": null
  }
}
```

Lists return `{ data: [...summaries], meta: { page, limit, total, total_pages }, links: { self, next, prev, first, last } }`. Errors return `{ error: { status, message } }`.

## Configuration

Copy `.env.example` and set the variables in your environment. The server reads them from `process.env` and does not load `.env` files itself, so use your process manager, Docker `--env-file` or your shell.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `API_KEYS` | *(empty, so the API is open)* | Comma-separated keys. When set, clients must send an `x-api-key` header |
| `RATE_LIMIT_PER_MINUTE` | `120` | Limit per key (or per IP when there is no key) |
| `CORS_ORIGINS` | `*` | Allowed browser origins |
| `CACHE_SECONDS` | `3600` | `Cache-Control` max-age (the data is read-only, so caching is safe) |
| `TRUST_PROXY` | `0` | Set to `1` behind nginx or a load balancer so rate limiting sees real IPs |
| `DB_PATH` | `data/recipes.db` | Custom database location |

## Deploying

**Docker**

```bash
docker build -t veg-recipes-api .
docker run -p 3000:3000 -e API_KEYS=change-me veg-recipes-api
```

**AWS EC2 / any Linux server**

```bash
npm ci --omit=dev          # builds the DB
npm i -g pm2 && pm2 start src/server.js --name recipes-api && pm2 save
# Put nginx in front for TLS, and set TRUST_PROXY=1
```

The database is opened read-only, so you can run several instances (`pm2 start src/server.js -i max`) or put the API behind a CDN.

## Client examples

See `examples/` for JavaScript `fetch`, a React `useRecipes` hook, a Flutter/Dart client and Python.

## Using the data elsewhere

```bash
npm run export:ndjson   # exports/recipes.ndjson: one recipe per line (MongoDB, Firestore, Elasticsearch)
npm run export:json     # exports/recipes.json
npm run export:mysql    # exports/recipes_mysql.sql: MySQL 8 / MariaDB schema + inserts, with JSON columns
npm run export:csv      # exports/recipes.csv: flat summary table
```

## Project layout

```
src/
  data/           ingredients (nutrition, diet tags), regional styles, vegetables with local names, pantry staples
  generator/      recipe builder, diet/method variant engine, and one module per dish family
  api/            SQLite store + query layer (filters, FTS search, scaling, by-ingredients)
  app.js          Express app (CORS, compression, rate limit, API keys, routes)
  openapi.js      OpenAPI 3 spec served at /docs
scripts/
  build-db.js     generate → data/recipes.db (SQLite + FTS5, compressed JSON documents)
  validate.js     data-quality checks over all 100,000 recipes
  export.js       NDJSON / JSON / MySQL / CSV exports
test/             API tests (npm test)
```

### Extending the dataset

- **Add a regional style:** add an entry to `src/data/regions.js` (fat, tempering, masala base, local dish names). It automatically produces dry and gravy dishes for every compatible vegetable, plus all their variants.
- **Add a vegetable:** add it to `src/data/vegetables.js` (with local names) and to `src/data/ingredients.js` (nutrition and tags).
- **Add a dish family:** create a module in `src/generator/families/` that exports `{ id, diets, methods, enumerate(), build(ctx) }`.
- Then run `npm run build-db && npm run validate && npm test`. If more than 100,000 candidates exist, the builder keeps every base recipe and trims variants from the largest families. Use `TARGET=n npm run build-db` to change the total.

## License

Code: MIT. The generated dataset can be used freely in your apps. Recipes and nutrition values are provided as-is, without warranty; check allergens and diet suitability for your users.
