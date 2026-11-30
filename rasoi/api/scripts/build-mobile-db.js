#!/usr/bin/env node
'use strict';
/**
 * Builds a compact, read-only SQLite file for apps that run fully offline (e.g. the Rasoi Android app).
 *   node scripts/build-mobile-db.js [out.db]     (default: exports/recipes_mobile.db)
 *
 * - Integer ids for ingredients and tags (small indexes)
 * - Recipe documents stored in zlib (raw deflate) chunks of 32, grouped with their base recipe,
 *   because variants share most of their text: ~16 MB for all 100,000 recipes
 * - A lowercase `search` column for LIKE-based search (no FTS needed on the phone)
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const { open, decode } = require('../src/api/store');

const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'exports', 'recipes_mobile.db'));
const CHUNK = 32;

const src = open();
fs.mkdirSync(path.dirname(OUT), { recursive: true });
if (fs.existsSync(OUT)) fs.unlinkSync(OUT);
const db = new Database(OUT);
db.pragma('page_size = 4096');
db.pragma('journal_mode = OFF');
db.pragma('synchronous = OFF');

db.exec(`
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE ingredients (id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, name TEXT, category TEXT, aliases TEXT, allergens TEXT, per100g TEXT, is_pantry INTEGER, recipe_count INTEGER);
CREATE TABLE ingredient_aliases (alias TEXT NOT NULL, ingredient_id INTEGER NOT NULL, PRIMARY KEY (alias, ingredient_id)) WITHOUT ROWID;
CREATE TABLE tags (id INTEGER PRIMARY KEY, tag TEXT NOT NULL UNIQUE);
CREATE TABLE recipes (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, search TEXT NOT NULL,
  cuisine TEXT, zone TEXT, course TEXT, category TEXT, total_time INTEGER, difficulty TEXT, spice_level INTEGER, cooking_method TEXT,
  kind INTEGER, base_id INTEGER,
  is_vegan INTEGER, is_jain INTEGER, is_no_onion_garlic INTEGER, is_gluten_free INTEGER, is_dairy_free INTEGER, is_nut_free INTEGER, is_vrat INTEGER,
  calories INTEGER, protein REAL, ingredient_count INTEGER, core_count INTEGER, no_wait INTEGER,
  chunk INTEGER NOT NULL, pos INTEGER NOT NULL, home_role TEXT
);
CREATE TABLE recipe_ingredients (ingredient_id INTEGER NOT NULL, recipe_id INTEGER NOT NULL, PRIMARY KEY (ingredient_id, recipe_id)) WITHOUT ROWID;
CREATE TABLE recipe_tags (tag_id INTEGER NOT NULL, recipe_id INTEGER NOT NULL, PRIMARY KEY (tag_id, recipe_id)) WITHOUT ROWID;
CREATE TABLE chunks (id INTEGER PRIMARY KEY, data BLOB NOT NULL);
`);

const ingId = new Map();
const tagId = new Map();
db.transaction(() => {
  const insI = db.prepare('INSERT INTO ingredients VALUES (?,?,?,?,?,?,?,?,?)');
  src.prepare('SELECT * FROM ingredients ORDER BY recipe_count DESC').all().forEach((r, i) => {
    ingId.set(r.key, i + 1);
    insI.run(i + 1, r.key, r.name, r.category, r.aliases, r.allergens, r.per100g, r.is_pantry, r.recipe_count);
  });
  const insA = db.prepare('INSERT OR IGNORE INTO ingredient_aliases VALUES (?, ?)');
  for (const a of src.prepare('SELECT alias, key FROM ingredient_aliases').iterate()) insA.run(a.alias, ingId.get(a.key));
  const insT = db.prepare('INSERT INTO tags VALUES (?, ?)');
  src.prepare('SELECT tag, COUNT(*) c FROM recipe_tags GROUP BY tag ORDER BY c DESC').all().forEach((t, i) => { tagId.set(t.tag, i + 1); insT.run(i + 1, t.tag); });
})();

const rows = src.prepare(`SELECT id, slug, name, cuisine, zone, course, category, total_time, difficulty, spice_level, cooking_method, kind, base_id,
  is_vegan, is_jain, is_no_onion_garlic, is_gluten_free, is_dairy_free, is_nut_free, is_vrat, calories, protein, ingredient_count, core_ingredient_count,
  soak_time, ferment_time, data FROM recipes ORDER BY COALESCE(base_id, id), id`).all();

const insR = db.prepare(`INSERT INTO recipes VALUES (@id,@slug,@name,@search,@cuisine,@zone,@course,@category,@total_time,@difficulty,@spice_level,@cooking_method,
  @kind,@base_id,@is_vegan,@is_jain,@is_no_onion_garlic,@is_gluten_free,@is_dairy_free,@is_nut_free,@is_vrat,@calories,@protein,@ingredient_count,@core_count,@no_wait,@chunk,@pos,@home_role)`);
const insRI = db.prepare('INSERT OR IGNORE INTO recipe_ingredients VALUES (?, ?)');
const insRT = db.prepare('INSERT OR IGNORE INTO recipe_tags VALUES (?, ?)');
const insC = db.prepare('INSERT INTO chunks VALUES (?, ?)');

db.transaction(() => {
  let buf = [];
  let chunk = 1;
  const flush = () => { if (buf.length) { insC.run(chunk, zlib.deflateRawSync(buf.join('\n'), { level: 9 })); chunk++; buf = []; } };
  for (const r of rows) {
    const doc = decode(r.data);
    const search = [r.name, doc.english_name, r.category, r.cuisine, r.main_ingredient || doc.main_ingredient].join(' ').toLowerCase();
    insR.run({
      ...r, search, kind: r.kind === 'variant' ? 1 : 0, core_count: r.core_ingredient_count, no_wait: r.soak_time === 0 && r.ferment_time === 0 ? 1 : 0,
      chunk, pos: buf.length, home_role: ((doc.tags || []).find((t) => t.startsWith('role-')) || '').slice(5) || null,
    });
    buf.push(JSON.stringify(doc));
    for (const k of new Set(doc.ingredients.map((i) => i.key))) insRI.run(ingId.get(k), r.id);
    for (const t of doc.tags) if (tagId.has(t)) insRT.run(tagId.get(t), r.id);
    if (buf.length === CHUNK) flush();
  }
  flush();
  const m = db.prepare('INSERT INTO meta VALUES (?, ?)');
  for (const row of src.prepare("SELECT key, value FROM meta WHERE key != 'zlib_dictionary'").all()) m.run(row.key, row.value);
  m.run('chunk_size', String(CHUNK));
})();

db.exec(`
CREATE INDEX r_course ON recipes(course);
CREATE INDEX r_category ON recipes(category);
CREATE INDEX r_cuisine ON recipes(cuisine);
CREATE INDEX r_base ON recipes(base_id);
CREATE INDEX r_time ON recipes(total_time);
CREATE INDEX r_home ON recipes(home_role);
ANALYZE;
`);
db.close();
const buildId = crypto.createHash('md5').update(fs.readFileSync(OUT)).digest('hex').slice(0, 12);
fs.writeFileSync(OUT.replace(/\.db$/, '.version'), buildId);
console.log(`Wrote ${rows.length} recipes to ${OUT} (${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB), build ${buildId}`);
