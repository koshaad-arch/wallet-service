'use strict';
const { stmt, decode } = require('./store');
const { fmtQty, plural } = require('../generator/recipe');
const { PANTRY } = require('../data/pantry');

class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}

const DIET_COLUMNS = {
  vegan: 'is_vegan', jain: 'is_jain', no_onion_garlic: 'is_no_onion_garlic', gluten_free: 'is_gluten_free',
  dairy_free: 'is_dairy_free', nut_free: 'is_nut_free', vrat: 'is_vrat',
};
const ALLERGENS = ['dairy', 'gluten', 'tree_nuts', 'peanut', 'sesame', 'soy'];
const SORTS = {
  relevance: null, id: 'r.id', name: 'r.name', total_time: 'r.total_time', calories: 'r.calories',
  protein: 'r.protein', spice_level: 'r.spice_level', ingredient_count: 'r.ingredient_count',
};
const DIFFICULTY = ['Easy', 'Medium', 'Hard'];

const csv = (v) => (v == null || v === '' ? [] : String(v).split(',').map((x) => x.trim()).filter(Boolean));
function int(v, name, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (v == null || v === '') return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new HttpError(400, `Invalid value for "${name}": ${v}`);
  return n;
}
function bool(v) { return v === true || v === 'true' || v === '1' || v === 'yes'; }

/** Escape user text for FTS5 and turn it into a prefix query: "paneer tik" -> "paneer"* "tik"* */
function ftsQuery(q) {
  const terms = String(q).toLowerCase().replace(/["*^():]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 8);
  if (!terms.length) return null;
  return terms.map((t) => `"${t.replace(/"/g, '')}"*`).join(' ');
}

/**
 * Resolve ingredient terms (keys, English names, Hindi/regional names like "aloo", "pyaz") to groups of keys.
 * A term like "rice" or "dal" resolves to several keys (any of them counts).
 */
function resolveTerms(list, { strict = true } = {}) {
  const groups = [];
  const unknown = [];
  for (const raw of list) {
    const t = raw.toLowerCase().trim();
    if (!t) continue;
    const k = t.replace(/[\s-]+/g, '_');
    let keys = stmt('SELECT key FROM ingredients WHERE key = ?').all(k).map((r) => r.key);
    if (!keys.length) keys = stmt('SELECT key FROM ingredient_aliases WHERE alias = ?').all(t).map((r) => r.key);
    if (!keys.length && t.endsWith('s')) keys = stmt('SELECT key FROM ingredient_aliases WHERE alias = ?').all(t.slice(0, -1)).map((r) => r.key);
    if (!keys.length) keys = stmt("SELECT key FROM ingredients WHERE LOWER(name) LIKE ? ORDER BY recipe_count DESC LIMIT 1").all(`%${t}%`).map((r) => r.key);
    if (!keys.length && t.length >= 3) keys = stmt("SELECT a.key FROM ingredient_aliases a JOIN ingredients i ON i.key = a.key WHERE a.alias LIKE ? ORDER BY i.recipe_count DESC LIMIT 1").all(`${t}%`).map((r) => r.key);
    if (keys.length) groups.push([...new Set(keys)]);
    else if (strict) throw new HttpError(400, `Unknown ingredient "${raw}". See GET /api/v1/ingredients for valid names.`);
    else unknown.push(raw);
  }
  return { groups, unknown };
}
function resolveIngredients(list) { return [...new Set(resolveTerms(list).groups.flat())]; }

/** Build WHERE clause + params from query-string filters (shared by list, random, count). */
function buildFilters(q) {
  const where = [];
  const params = {};
  const eqList = (field, col) => {
    const vals = csv(q[field]);
    if (!vals.length) return;
    const ph = vals.map((v, i) => { params[`${field}${i}`] = v; return `@${field}${i}`; });
    where.push(`${col} COLLATE NOCASE IN (${ph.join(',')})`);
  };
  eqList('course', 'r.course');
  eqList('category', 'r.category');
  eqList('cuisine', 'r.cuisine');
  eqList('zone', 'r.zone');
  eqList('family', 'r.family');
  eqList('cooking_method', 'r.cooking_method');
  if (q.difficulty) {
    const d = csv(q.difficulty).map((x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase());
    d.forEach((x) => { if (!DIFFICULTY.includes(x)) throw new HttpError(400, `difficulty must be one of ${DIFFICULTY.join(', ')}`); });
    q.difficulty = d.join(',');
    eqList('difficulty', 'r.difficulty');
  }
  for (const d of csv(q.diet)) {
    const col = DIET_COLUMNS[d.toLowerCase()];
    if (!col) throw new HttpError(400, `Unknown diet "${d}". Use: ${Object.keys(DIET_COLUMNS).join(', ')}`);
    where.push(`r.${col} = 1`);
  }
  const allergenCols = { dairy: 'is_dairy_free', gluten: 'is_gluten_free' };
  for (const a of csv(q.exclude_allergens)) {
    if (!ALLERGENS.includes(a)) throw new HttpError(400, `Unknown allergen "${a}". Use: ${ALLERGENS.join(', ')}`);
    if (allergenCols[a]) where.push(`r.${allergenCols[a]} = 1`);
    else if (a === 'tree_nuts' || a === 'peanut') where.push('r.is_nut_free = 1');
    else {
      const keys = { sesame: ['sesame', 'sesame_oil', 'goda_masala', 'kolhapuri_masala'], soy: ['tofu', 'soya_chunks', 'soy_sauce'] }[a];
      where.push(`r.id NOT IN (SELECT recipe_id FROM recipe_ingredients WHERE ingredient_key IN (${keys.map((k) => `'${k}'`).join(',')}))`);
    }
  }
  const maxTime = int(q.max_time, 'max_time', { min: 1 });
  if (maxTime) { where.push('r.total_time <= @maxTime'); params.maxTime = maxTime; }
  const maxCal = int(q.max_calories, 'max_calories', { min: 1 });
  if (maxCal) { where.push('r.calories <= @maxCal'); params.maxCal = maxCal; }
  const minCal = int(q.min_calories, 'min_calories', { min: 0 });
  if (minCal != null) { where.push('r.calories >= @minCal'); params.minCal = minCal; }
  const minProt = int(q.min_protein, 'min_protein', { min: 0 });
  if (minProt != null) { where.push('r.protein >= @minProt'); params.minProt = minProt; }
  const spiceMax = int(q.spice_max, 'spice_max', { min: 1, max: 5 });
  if (spiceMax) { where.push('r.spice_level <= @spiceMax'); params.spiceMax = spiceMax; }
  const spiceMin = int(q.spice_min, 'spice_min', { min: 1, max: 5 });
  if (spiceMin) { where.push('r.spice_level >= @spiceMin'); params.spiceMin = spiceMin; }
  const maxIng = int(q.max_ingredients, 'max_ingredients', { min: 1 });
  if (maxIng) { where.push('r.ingredient_count <= @maxIng'); params.maxIng = maxIng; }
  if (q.no_soaking && bool(q.no_soaking)) where.push('r.soak_time = 0 AND r.ferment_time = 0');
  if (q.kind) {
    if (!['base', 'variant'].includes(q.kind)) throw new HttpError(400, 'kind must be "base" or "variant"');
    where.push('r.kind = @kind'); params.kind = q.kind;
  }
  if (csv(q.include_ingredients).length) {
    resolveTerms(csv(q.include_ingredients)).groups.forEach((g, i) => {
      const ph = g.map((k, j) => { params[`inc${i}_${j}`] = k; return `@inc${i}_${j}`; });
      where.push(`r.id IN (SELECT recipe_id FROM recipe_ingredients WHERE ingredient_key IN (${ph.join(',')}))`);
    });
  }
  if (csv(q.exclude_ingredients).length) {
    const ex = resolveIngredients(csv(q.exclude_ingredients));
    ex.forEach((k, i) => { params[`exc${i}`] = k; });
    where.push(`r.id NOT IN (SELECT recipe_id FROM recipe_ingredients WHERE ingredient_key IN (${ex.map((_, i) => `@exc${i}`).join(',')}))`);
  }
  csv(q.tags).forEach((t, i) => { params[`tag${i}`] = t.toLowerCase(); where.push(`r.id IN (SELECT recipe_id FROM recipe_tags WHERE tag = @tag${i})`); });
  if (q._categories) { const ph = q._categories.map((c, i) => { params[`_cat${i}`] = c; return `@_cat${i}`; }); where.push(`r.category IN (${ph.join(',')})`); }
  if (q._courses) { const ph = q._courses.map((c, i) => { params[`_crs${i}`] = c; return `@_crs${i}`; }); where.push(`r.course IN (${ph.join(',')})`); }
  if (q._names) { const ph = q._names.map((c, i) => { params[`_nm${i}`] = c; return `@_nm${i}`; }); where.push(`r.name IN (${ph.join(',')})`); }
  if (q._zone) { params._zone = q._zone; where.push('r.zone = @_zone'); }
  if (q._exclude_ids && q._exclude_ids.length) where.push(`r.id NOT IN (${q._exclude_ids.map(Number).join(',')})`);
  let fts = null;
  if (q.q) {
    fts = ftsQuery(q.q);
    if (fts) { params.fts = fts; where.push('r.id IN (SELECT rowid FROM recipes_fts WHERE recipes_fts MATCH @fts)'); }
  }
  return { where: where.length ? `WHERE ${where.join(' AND ')}` : '', params, fts };
}

function summary(doc) {
  return {
    id: doc.id, slug: doc.slug, name: doc.name, english_name: doc.english_name, description: doc.description,
    cuisine: doc.cuisine, region: doc.region, course: doc.course, category: doc.category, main_ingredient: doc.main_ingredient,
    total_minutes: doc.time.total_minutes, difficulty: doc.difficulty, spice_level: doc.spice_level, cooking_method: doc.cooking_method,
    calories_per_serving: doc.nutrition_per_serving.kcal, nutrition_per_serving: doc.nutrition_per_serving, servings: doc.servings, diet: doc.diet, allergens: doc.allergens, tags: doc.tags,
    variant: doc.variant, image_url: doc.image_url,
  };
}

function listRecipes(q) {
  const page = int(q.page, 'page', { min: 1 }) || 1;
  const limit = int(q.limit, 'limit', { min: 1, max: 100 }) || 20;
  const { where, params, fts } = buildFilters(q);
  const sortKey = q.sort || (fts ? 'relevance' : 'id');
  if (!(sortKey in SORTS)) throw new HttpError(400, `sort must be one of ${Object.keys(SORTS).join(', ')}`);
  const order = (q.order || (['protein'].includes(sortKey) ? 'desc' : 'asc')).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const total = stmt(`SELECT COUNT(*) c FROM recipes r ${where}`).get(params).c;
  let rows;
  if (sortKey === 'relevance' && fts) {
    rows = stmt(`SELECT r.data FROM recipes r JOIN (SELECT rowid, bm25(recipes_fts, 10.0, 4.0, 2.0, 8.0, 3.0, 1.0, 1.0) AS score FROM recipes_fts WHERE recipes_fts MATCH @fts) f ON f.rowid = r.id
      ${where} ORDER BY (r.kind = 'variant'), f.score LIMIT @limit OFFSET @offset`).all({ ...params, limit, offset: (page - 1) * limit });
  } else {
    const col = SORTS[sortKey] || 'r.id';
    rows = stmt(`SELECT r.data FROM recipes r ${where} ORDER BY ${col} ${order}, r.id LIMIT @limit OFFSET @offset`).all({ ...params, limit, offset: (page - 1) * limit });
  }
  const full = q.fields === 'full';
  return {
    data: rows.map((x) => { const d = decode(x.data); return full ? d : summary(d); }),
    meta: { page, limit, total, total_pages: Math.ceil(total / limit), sort: sortKey, order },
  };
}

function getRecipe(idOrSlug, { servings } = {}) {
  const row = /^\d+$/.test(String(idOrSlug)) ? stmt('SELECT data FROM recipes WHERE id = ?').get(Number(idOrSlug)) : stmt('SELECT data FROM recipes WHERE slug = ?').get(String(idOrSlug));
  if (!row) throw new HttpError(404, `Recipe "${idOrSlug}" not found`);
  const doc = decode(row.data);
  const s = int(servings, 'servings', { min: 1, max: 100 });
  return s ? scale(doc, s) : doc;
}

const KID_PORTION = 0.6;
/** Servings to cook for a family: a child eats roughly 60% of an adult portion. */
function familyServings(adults, kids) { return Math.max(1, Math.ceil(adults + kids * KID_PORTION)); }
function familyNutrition(per, adults, kids) {
  const f = (m) => Object.fromEntries(['kcal', 'protein', 'carbs', 'fat', 'fiber'].map((k) => [k, Math.round((per[k] || 0) * m * 10) / 10]));
  return { per_adult: f(1), per_kid: f(KID_PORTION), total: f(adults + kids * KID_PORTION), estimated: true };
}
function parseFamily(q) {
  if (q.adults == null && q.kids == null) return null;
  const adults = int(q.adults, 'adults', { min: 0, max: 50 }) ?? 0;
  const kids = int(q.kids, 'kids', { min: 0, max: 50 }) ?? 0;
  if (adults + kids === 0) throw new HttpError(400, 'adults + kids must be at least 1');
  return { adults, kids, servings: familyServings(adults, kids) };
}

function getRecipeForFamily(idOrSlug, q) {
  const fam = parseFamily(q);
  if (!fam) return getRecipe(idOrSlug, q);
  const doc = getRecipe(idOrSlug, { servings: fam.servings });
  return { ...doc, family: { ...fam, kid_portion: KID_PORTION, nutrition: familyNutrition(doc.nutrition_per_serving, fam.adults, fam.kids) } };
}

/** Scale ingredient quantities to a different number of servings. */
function scale(doc, servings) {
  const f = servings / doc.servings;
  if (f === 1) return doc;
  const round = (q, unit) => {
    if (unit === 'pcs' || unit === 'sprig' || unit === 'pinch') return Math.max(0.5, Math.round(q * 2) / 2);
    if (unit === 'g' || unit === 'ml') return Math.round(q / 5) * 5 || 5;
    return Math.round(q * 4) / 4 || 0.25;
  };
  return {
    ...doc,
    servings,
    scaled_from_servings: doc.servings,
    ingredients: doc.ingredients.map((i) => {
      if (i.quantity == null) return i;
      const qn = round(i.quantity * f, i.unit);
      const nm = i.unit === 'pcs' && qn > 1 ? plural(i.name) : i.name;
      return { ...i, quantity: qn, approx_grams: Math.round(i.approx_grams * f), display: `${fmtQty(qn)}${i.unit && i.unit !== 'pcs' ? ` ${i.unit}` : ''} ${nm}${i.note ? `, ${i.note}` : ''}` };
    }),
  };
}

function variantsOf(idOrSlug) {
  const doc = getRecipe(idOrSlug);
  const baseId = doc.variant.base_id || doc.id;
  const rows = stmt('SELECT data FROM recipes WHERE id = ? OR base_id = ? ORDER BY id').all(baseId, baseId);
  return { base_id: baseId, data: rows.map((r) => summary(decode(r.data))) };
}

function randomRecipes(q) {
  const count = int(q.count, 'count', { min: 1, max: 50 }) || 1;
  const { where, params } = buildFilters(q);
  const total = stmt(`SELECT COUNT(*) c FROM recipes r ${where}`).get(params).c;
  if (!total) return { data: [], meta: { total: 0 } };
  const picks = new Set();
  const want = Math.min(count, total);
  // Seeded selection lets clients build a stable "recipe of the day"
  let seed = q.seed != null ? [...String(q.seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) : null;
  const rnd = () => { if (seed == null) return Math.random(); seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  while (picks.size < want) picks.add(Math.floor(rnd() * total));
  const s = stmt(`SELECT r.data FROM recipes r ${where} ORDER BY r.id LIMIT 1 OFFSET @off`);
  const full = q.fields === 'full';
  return { data: [...picks].map((off) => { const d = decode(s.get({ ...params, off }).data); return full ? d : summary(d); }), meta: { total_matching: total } };
}

function byIngredients(q) {
  const resolved = resolveTerms(csv(q.have), { strict: false });
  const have = [...new Set(resolved.groups.flat())];
  if (!have.length) throw new HttpError(400, resolved.unknown.length ? `Could not recognise: ${resolved.unknown.join(', ')}` : 'Provide ingredients you have, e.g. ?have=potato,peas,paneer');
  const maxMissing = int(q.max_missing, 'max_missing', { min: 0, max: 10 }) ?? 2;
  const limit = int(q.limit, 'limit', { min: 1, max: 100 }) || 20;
  const page = int(q.page, 'page', { min: 1 }) || 1;
  const { where, params } = buildFilters({ ...q, q: q.q });
  const ph = have.map((k, i) => { params[`h${i}`] = k; return `@h${i}`; });
  const base = `FROM (SELECT recipe_id, COUNT(*) matched FROM recipe_ingredients WHERE ingredient_key IN (${ph.join(',')})
      AND ingredient_key NOT IN (SELECT key FROM ingredients WHERE is_pantry = 1) GROUP BY recipe_id) m
    JOIN recipes r ON r.id = m.recipe_id ${where ? `${where} AND` : 'WHERE'} (r.core_ingredient_count - m.matched) <= @maxMissing`;
  const total = stmt(`SELECT COUNT(*) c ${base}`).get({ ...params, maxMissing }).c;
  const rows = stmt(`SELECT r.data, m.matched, r.core_ingredient_count core ${base}
    ORDER BY (r.core_ingredient_count - m.matched), (r.kind = 'variant'), m.matched DESC, r.id LIMIT @limit OFFSET @offset`)
    .all({ ...params, maxMissing, limit, offset: (page - 1) * limit });
  const haveSet = new Set(have);
  return {
    data: rows.map((r) => {
      const d = decode(r.data);
      const missing = [...new Set(d.ingredients.filter((i) => !PANTRY.has(i.key) && !haveSet.has(i.key)).map((i) => i.name))];
      return { ...summary(d), match: { matched_core_ingredients: r.matched, core_ingredients: r.core, missing } };
    }),
    meta: { page, limit, total, have, unrecognized: resolved.unknown, max_missing: maxMissing, note: 'Pantry staples (salt, spices, oil, water, chillies, ginger, garlic, herbs, sugar, lemon) are assumed available.' },
  };
}

function suggest(q) {
  const fts = ftsQuery(q.q || '');
  if (!fts) return { data: [] };
  const limit = int(q.limit, 'limit', { min: 1, max: 20 }) || 10;
  const rows = stmt(`SELECT r.id, r.slug, r.name, r.course FROM recipes_fts f JOIN recipes r ON r.id = f.rowid
    WHERE recipes_fts MATCH @fts ORDER BY (r.kind = 'variant'), bm25(recipes_fts, 20.0, 1.0, 1.0, 1.0, 2.0, 0.1, 0.1) LIMIT @limit`).all({ fts: `{name english_name} : ${fts}`, limit });
  return { data: rows };
}

function ingredients(q) {
  const where = [];
  const params = {};
  if (q.q) { where.push('(LOWER(name) LIKE @q OR key LIKE @q OR aliases LIKE @q)'); params.q = `%${String(q.q).toLowerCase()}%`; }
  if (q.category) { where.push('category = @cat'); params.cat = q.category; }
  const rows = stmt(`SELECT key, name, category, allergens, per100g, is_pantry, aliases, recipe_count FROM ingredients ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY recipe_count DESC`).all(params);
  return { data: rows.map((r) => ({ ...r, allergens: JSON.parse(r.allergens), aliases: JSON.parse(r.aliases || '[]'), nutrition_per_100g: JSON.parse(r.per100g), per100g: undefined, is_pantry: !!r.is_pantry })) };
}

let taxonomyCache;
function taxonomy() {
  if (taxonomyCache) return taxonomyCache;
  const facet = (col) => stmt(`SELECT ${col} AS value, COUNT(*) AS count FROM recipes WHERE ${col} IS NOT NULL GROUP BY ${col} ORDER BY count DESC`).all();
  taxonomyCache = {
    courses: facet('course'), categories: facet('category'), cuisines: facet('cuisine'), zones: facet('zone'),
    cooking_methods: facet('cooking_method'), difficulty: facet('difficulty'), spice_levels: facet('spice_level'),
    diets: Object.keys(DIET_COLUMNS), allergens: ALLERGENS,
    top_tags: stmt('SELECT tag AS value, COUNT(*) AS count FROM recipe_tags GROUP BY tag ORDER BY count DESC LIMIT 100').all(),
  };
  return taxonomyCache;
}

let statsCache;
function stats() {
  if (statsCache) return statsCache;
  const m = Object.fromEntries(stmt('SELECT key, value FROM meta WHERE key != ?').all('zlib_dictionary').map((r) => [r.key, r.value]));
  const counts = stmt(`SELECT COUNT(*) total, SUM(kind='base') base, SUM(kind='variant') variants, SUM(is_vegan) vegan, SUM(is_jain) jain,
    SUM(is_no_onion_garlic) no_onion_garlic, SUM(is_gluten_free) gluten_free, SUM(is_vrat) vrat, COUNT(DISTINCT cuisine) cuisines,
    COUNT(DISTINCT category) categories, ROUND(AVG(total_time)) avg_total_minutes FROM recipes`).get();
  statsCache = { ...counts, ingredients: stmt('SELECT COUNT(*) c FROM ingredients').get().c, dataset_version: m.dataset_version, generated_at: m.generated_at };
  return statsCache;
}

module.exports = { listRecipes, getRecipe, getRecipeForFamily, familyServings, familyNutrition, parseFamily, buildFilters, resolveTerms, summary, int, csv, bool, variantsOf, randomRecipes, byIngredients, suggest, ingredients, taxonomy, stats, HttpError };
