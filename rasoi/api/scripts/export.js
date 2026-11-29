#!/usr/bin/env node
'use strict';
/**
 * Export the dataset for use outside this API.
 *   node scripts/export.js ndjson   -> exports/recipes.ndjson   (one JSON recipe per line; Mongo/Firestore/Elastic friendly)
 *   node scripts/export.js json     -> exports/recipes.json     (single JSON array)
 *   node scripts/export.js mysql    -> exports/recipes_mysql.sql (MySQL 8 / MariaDB 10.5+ schema + inserts)
 *   node scripts/export.js csv      -> exports/recipes.csv      (flat summary table, one row per recipe)
 */
const fs = require('fs');
const path = require('path');
const { open, decode } = require('../src/api/store');

const format = (process.argv[2] || 'ndjson').toLowerCase();
const dir = path.join(__dirname, '..', 'exports');
fs.mkdirSync(dir, { recursive: true });
const db = open();
const rows = db.prepare('SELECT data FROM recipes ORDER BY id').iterate();

const esc = (v) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? (v ? '1' : '0') : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`);
const csvCell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

let n = 0;
if (format === 'ndjson' || format === 'json') {
  const out = fs.createWriteStream(path.join(dir, `recipes.${format}`));
  if (format === 'json') out.write('[\n');
  for (const r of rows) { const d = decode(r.data); out.write((format === 'json' && n ? ',\n' : '') + JSON.stringify(d) + (format === 'ndjson' ? '\n' : '')); n++; }
  if (format === 'json') out.write('\n]\n');
  out.end();
} else if (format === 'mysql') {
  const out = fs.createWriteStream(path.join(dir, 'recipes_mysql.sql'));
  out.write(`-- Indian Vegetarian Recipes dataset (MySQL 8 / MariaDB 10.5+)
SET NAMES utf8mb4;
DROP TABLE IF EXISTS recipe_ingredients; DROP TABLE IF EXISTS recipes;
CREATE TABLE recipes (
  id INT PRIMARY KEY, slug VARCHAR(191) NOT NULL UNIQUE, name VARCHAR(255) NOT NULL, english_name VARCHAR(255), description TEXT,
  cuisine VARCHAR(100), zone VARCHAR(30), course VARCHAR(50), category VARCHAR(80), main_ingredient VARCHAR(150),
  servings TINYINT, prep_minutes SMALLINT, cook_minutes SMALLINT, total_minutes SMALLINT, difficulty VARCHAR(10), spice_level TINYINT, cooking_method VARCHAR(40),
  is_vegan TINYINT(1), is_jain TINYINT(1), is_no_onion_garlic TINYINT(1), is_gluten_free TINYINT(1), is_dairy_free TINYINT(1), is_nut_free TINYINT(1), is_vrat TINYINT(1),
  calories SMALLINT, protein DECIMAL(6,1), carbs DECIMAL(6,1), fat DECIMAL(6,1), fiber DECIMAL(6,1),
  kind VARCHAR(10), base_id INT NULL, ingredients JSON, steps JSON, tips JSON, tags JSON, allergens JSON,
  INDEX (course), INDEX (category), INDEX (cuisine), INDEX (total_minutes), FULLTEXT (name, english_name, main_ingredient)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE recipe_ingredients (recipe_id INT NOT NULL, ingredient_key VARCHAR(60) NOT NULL, PRIMARY KEY (ingredient_key, recipe_id)) ENGINE=InnoDB;
`);
  let batch = []; let ib = [];
  const flush = () => {
    if (batch.length) out.write(`INSERT INTO recipes VALUES\n${batch.join(',\n')};\n`);
    if (ib.length) out.write(`INSERT INTO recipe_ingredients VALUES ${ib.join(',')};\n`);
    batch = []; ib = [];
  };
  for (const r of rows) {
    const d = decode(r.data); n++;
    const nu = d.nutrition_per_serving;
    batch.push(`(${[d.id, d.slug, d.name, d.english_name, d.description, d.cuisine, d.region.zone, d.course, d.category, d.main_ingredient, d.servings,
      d.time.prep_minutes, d.time.cook_minutes, d.time.total_minutes, d.difficulty, d.spice_level, d.cooking_method,
      d.diet.vegan, d.diet.jain, d.diet.no_onion_garlic, d.diet.gluten_free, d.diet.dairy_free, d.diet.nut_free, d.diet.vrat_friendly,
      nu.kcal, nu.protein, nu.carbs, nu.fat, nu.fiber, d.variant.kind, d.variant.base_id,
      JSON.stringify(d.ingredients), JSON.stringify(d.steps), JSON.stringify(d.tips), JSON.stringify(d.tags), JSON.stringify(d.allergens)].map(esc).join(',')})`);
    for (const k of new Set(d.ingredients.map((i) => i.key))) ib.push(`(${d.id},${esc(k)})`);
    if (batch.length >= 500) flush();
  }
  flush();
  out.end();
} else if (format === 'csv') {
  const out = fs.createWriteStream(path.join(dir, 'recipes.csv'));
  const cols = ['id', 'slug', 'name', 'english_name', 'cuisine', 'zone', 'course', 'category', 'main_ingredient', 'total_minutes', 'difficulty', 'spice_level', 'cooking_method', 'vegan', 'jain', 'no_onion_garlic', 'gluten_free', 'calories', 'protein', 'kind', 'base_id', 'ingredients', 'steps'];
  out.write(cols.join(',') + '\n');
  for (const r of rows) {
    const d = decode(r.data); n++;
    out.write([d.id, d.slug, d.name, d.english_name, d.cuisine, d.region.zone, d.course, d.category, d.main_ingredient, d.time.total_minutes, d.difficulty, d.spice_level, d.cooking_method,
      d.diet.vegan, d.diet.jain, d.diet.no_onion_garlic, d.diet.gluten_free, d.nutrition_per_serving.kcal, d.nutrition_per_serving.protein, d.variant.kind, d.variant.base_id,
      d.ingredients.map((i) => i.display).join(' | '), d.steps.map((s) => `${s.step}. ${s.text}`).join(' ')].map(csvCell).join(',') + '\n');
  }
  out.end();
} else {
  console.error('Usage: node scripts/export.js [ndjson|json|mysql|csv]');
  process.exit(1);
}
console.log(`Exported ${n} recipes as ${format} to ${dir}`);
