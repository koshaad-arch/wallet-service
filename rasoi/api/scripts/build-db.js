#!/usr/bin/env node
'use strict';
/**
 * Builds data/recipes.db (SQLite) with exactly TARGET recipes.
 * Deterministic: running it twice produces the same IDs and content.
 *
 *   node scripts/build-db.js            # 100,000 recipes
 *   TARGET=5000 node scripts/build-db.js
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const Database = require('better-sqlite3');
const { generateAll } = require('../src/generator');
const { INGREDIENTS } = require('../src/data/ingredients');
const { PANTRY } = require('../src/data/pantry');
const { buildAliases } = require('../src/data/aliases');

const TARGET = Number(process.env.TARGET || 100000);
const OUT = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'recipes.db');

function hash(s) { return crypto.createHash('md5').update(s).digest().readUInt32BE(0); }

console.time('generate');
const seen = new Set();
const all = [];
let errors = 0;
for (const r of generateAll({ onError: () => { errors++; } })) {
  if (seen.has(r.slug)) continue;
  seen.add(r.slug);
  all.push(r);
}
console.timeEnd('generate');
console.log(`Generated ${all.length} unique candidates (${errors} invalid combinations skipped).`);
if (all.length < TARGET) { console.error(`Only ${all.length} candidates; cannot reach ${TARGET}.`); process.exit(1); }

// Trim to TARGET: always keep base recipes; drop variants from the most over-represented families first.
let selected = all;
if (all.length > TARGET) {
  const bases = all.filter((r) => r.kind === 'base');
  if (bases.length > TARGET) {
    selected = bases.sort((a, b) => hash(a.slug) - hash(b.slug)).slice(0, TARGET);
  } else {
    const variants = all.filter((r) => r.kind === 'variant');
    const famCount = {};
    for (const r of all) famCount[r.family] = (famCount[r.family] || 0) + 1;
    // rank variants: those from big families with a low hash are dropped first
    variants.sort((a, b) => (famCount[b.family] - famCount[a.family]) || (hash(a.slug) - hash(b.slug)));
    let excess = all.length - TARGET;
    const drop = new Set();
    // drop evenly within the largest families by round-robin over families sorted by size
    const byFam = {};
    for (const v of variants) (byFam[v.family] = byFam[v.family] || []).push(v);
    const fams = Object.keys(byFam).sort((a, b) => famCount[b] - famCount[a]);
    while (excess > 0) {
      const f = fams.find((x) => byFam[x].length && famCount[x] === Math.max(...fams.filter((y) => byFam[y].length).map((y) => famCount[y])));
      const v = byFam[f].shift();
      drop.add(v.slug); famCount[f]--; excess--;
    }
    selected = all.filter((r) => !drop.has(r.slug));
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
if (fs.existsSync(OUT)) fs.unlinkSync(OUT);
const db = new Database(OUT);
db.pragma('page_size = 16384');
db.pragma('journal_mode = OFF');
db.pragma('synchronous = OFF');

db.exec(`
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE recipes (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  cuisine TEXT, zone TEXT,
  course TEXT, category TEXT, family TEXT,
  main_ingredient TEXT,
  servings INTEGER,
  prep_time INTEGER, cook_time INTEGER, total_time INTEGER,
  soak_time INTEGER, marinate_time INTEGER, ferment_time INTEGER,
  difficulty TEXT, spice_level INTEGER,
  cooking_method TEXT,
  kind TEXT, base_id INTEGER, diet_variant TEXT, method_variant TEXT,
  is_vegan INTEGER, is_jain INTEGER, is_no_onion_garlic INTEGER, is_gluten_free INTEGER,
  is_dairy_free INTEGER, is_nut_free INTEGER, is_vrat INTEGER,
  calories INTEGER, protein REAL, carbs REAL, fat REAL, fiber REAL,
  ingredient_count INTEGER, core_ingredient_count INTEGER,
  data BLOB NOT NULL
);
CREATE TABLE recipe_ingredients (ingredient_key TEXT NOT NULL, recipe_id INTEGER NOT NULL, PRIMARY KEY (ingredient_key, recipe_id)) WITHOUT ROWID;
CREATE TABLE recipe_tags (tag TEXT NOT NULL, recipe_id INTEGER NOT NULL, PRIMARY KEY (tag, recipe_id)) WITHOUT ROWID;
CREATE TABLE ingredients (key TEXT PRIMARY KEY, name TEXT, category TEXT, allergens TEXT, per100g TEXT, is_pantry INTEGER, aliases TEXT, recipe_count INTEGER DEFAULT 0);
CREATE TABLE ingredient_aliases (alias TEXT NOT NULL, key TEXT NOT NULL, PRIMARY KEY (alias, key)) WITHOUT ROWID;
CREATE VIRTUAL TABLE recipes_fts USING fts5(name, english_name, cuisine, category, main_ingredient, ingredients, tags, content = '', tokenize = 'unicode61 remove_diacritics 2');
`);

const insRecipe = db.prepare(`INSERT INTO recipes VALUES (@id,@slug,@name,@cuisine,@zone,@course,@category,@family,@main_ingredient,@servings,
  @prep_time,@cook_time,@total_time,@soak_time,@marinate_time,@ferment_time,@difficulty,@spice_level,@cooking_method,@kind,@base_id,@diet_variant,@method_variant,
  @is_vegan,@is_jain,@is_no_onion_garlic,@is_gluten_free,@is_dairy_free,@is_nut_free,@is_vrat,@calories,@protein,@carbs,@fat,@fiber,@ingredient_count,@core_ingredient_count,@data)`);
const insIng = db.prepare('INSERT OR IGNORE INTO recipe_ingredients (recipe_id, ingredient_key) VALUES (?, ?)');
const insTag = db.prepare('INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) VALUES (?, ?)');
const insFts = db.prepare('INSERT INTO recipes_fts (rowid, name, english_name, cuisine, category, main_ingredient, ingredients, tags) VALUES (?,?,?,?,?,?,?,?)');

// Shared zlib dictionary: recipes share a lot of phrasing, so a 32 KB dictionary built from
// a sample of documents shrinks each compressed document dramatically.
const idBySlug0 = new Map(selected.map((r, i) => [r.slug, i + 1]));
const toDoc = (r, id) => {
  const base_id = r.base_slug ? idBySlug0.get(r.base_slug) || null : null;
  return {
    id, slug: r.slug, name: r.name, english_name: r.english_name, description: r.description,
    cuisine: r.cuisine, region: { zone: r.zone, state: r.state }, course: r.course, category: r.category, main_ingredient: r.main_ingredient,
    servings: r.servings, time: { prep_minutes: r.prep_time, cook_minutes: r.cook_time, total_minutes: r.total_time, soak_minutes: r.soak_time || 0, marinate_minutes: r.marinate_time || 0, ferment_minutes: r.ferment_time || 0 },
    difficulty: r.difficulty, spice_level: r.spice_level, cooking_method: r.cooking_method,
    diet: r.diet, allergens: r.allergens, ingredients: r.ingredients.map(({ grams, ...x }) => ({ ...x, approx_grams: grams })), steps: r.steps, tips: r.tips,
    nutrition_per_serving: r.nutrition_per_serving, pairs_with: r.pairs_with || [], tags: r.tags,
    variant: { kind: r.kind, base_id, diet_variant: r.diet_variant, method_variant: r.method_variant },
    image_url: null,
  };
};
const sample = [];
const stepN = Math.max(1, Math.floor(selected.length / 600));
for (let i = 0; i < selected.length; i += stepN) sample.push(JSON.stringify(toDoc(selected[i], i + 1)));
const DICT = Buffer.from(sample.join('').slice(-32768));
const compress = (s) => zlib.deflateRawSync(s, { level: 9, dictionary: DICT });

const idBySlug = new Map();
selected.forEach((r, i) => idBySlug.set(r.slug, i + 1));

console.time('insert');
db.transaction(() => {
  selected.forEach((r, i) => {
    const id = i + 1;
    const doc = toDoc(r, id);
    const base_id = doc.variant.base_id;
    const n = r.nutrition_per_serving;
    insRecipe.run({
      id, slug: r.slug, name: r.name, cuisine: r.cuisine, zone: r.zone,
      course: r.course, category: r.category, family: r.family, main_ingredient: r.main_ingredient, servings: r.servings,
      prep_time: r.prep_time, cook_time: r.cook_time, total_time: r.total_time, soak_time: r.soak_time || 0, marinate_time: r.marinate_time || 0, ferment_time: r.ferment_time || 0,
      difficulty: r.difficulty, spice_level: r.spice_level, cooking_method: r.cooking_method, kind: r.kind, base_id, diet_variant: r.diet_variant, method_variant: r.method_variant,
      is_vegan: +r.diet.vegan, is_jain: +r.diet.jain, is_no_onion_garlic: +r.diet.no_onion_garlic, is_gluten_free: +r.diet.gluten_free,
      is_dairy_free: +r.diet.dairy_free, is_nut_free: +r.diet.nut_free, is_vrat: +r.diet.vrat_friendly,
      calories: n.kcal, protein: n.protein, carbs: n.carbs, fat: n.fat, fiber: n.fiber, ingredient_count: r.ingredients.length, core_ingredient_count: new Set(r.ingredients.map((x) => x.key).filter((k) => !PANTRY.has(k))).size,
      data: compress(JSON.stringify(doc)),
    });
    const keys = new Set(r.ingredients.map((x) => x.key));
    for (const k of keys) insIng.run(id, k);
    for (const t of r.tags) insTag.run(id, t);
    insFts.run(id, r.name, r.english_name, r.cuisine, r.category, r.main_ingredient, r.ingredients.map((x) => x.name).join(' '), r.tags.join(' '));
  });
  const aliases = buildAliases();
  const byKey = {};
  const insA = db.prepare('INSERT OR IGNORE INTO ingredient_aliases VALUES (?, ?)');
  for (const [a, keys] of aliases) for (const k of keys) { insA.run(a, k); (byKey[k] = byKey[k] || []).push(a); }
  const insI = db.prepare('INSERT INTO ingredients (key, name, category, allergens, per100g, is_pantry, aliases) VALUES (?,?,?,?,?,?,?)');
  for (const i of Object.values(INGREDIENTS)) insI.run(i.key, i.name, i.category, JSON.stringify(i.allergens), JSON.stringify(i.per100g), +PANTRY.has(i.key), JSON.stringify([...new Set(byKey[i.key] || [])]));
  db.exec('UPDATE ingredients SET recipe_count = (SELECT COUNT(*) FROM recipe_ingredients ri WHERE ri.ingredient_key = ingredients.key)');
  const m = db.prepare('INSERT INTO meta VALUES (?, ?)');
  m.run('recipe_count', String(selected.length));
  m.run('base_recipe_count', String(selected.filter((r) => r.kind === 'base').length));
  m.run('generated_at', new Date().toISOString());
  m.run('dataset_version', '1.0.0');
  db.prepare('INSERT INTO meta VALUES (?, ?)').run('zlib_dictionary', DICT.toString('base64'));
})();
console.timeEnd('insert');

console.time('index');
db.exec(`
CREATE INDEX idx_course ON recipes(course);
CREATE INDEX idx_category ON recipes(category);
CREATE INDEX idx_cuisine ON recipes(cuisine);
CREATE INDEX idx_zone ON recipes(zone);
CREATE INDEX idx_total_time ON recipes(total_time);
CREATE INDEX idx_calories ON recipes(calories);
CREATE INDEX idx_kind ON recipes(kind);
CREATE INDEX idx_base ON recipes(base_id);
CREATE INDEX idx_diet ON recipes(is_vegan, is_jain, is_no_onion_garlic, is_gluten_free);
`);
db.exec("INSERT INTO recipes_fts(recipes_fts) VALUES('optimize'); ANALYZE; VACUUM;");
console.timeEnd('index');
db.close();
const size = fs.statSync(OUT).size;
console.log(`Wrote ${selected.length} recipes to ${OUT} (${(size / 1024 / 1024).toFixed(1)} MB).`);
