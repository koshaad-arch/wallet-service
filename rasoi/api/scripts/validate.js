#!/usr/bin/env node
'use strict';
/** Data-quality checks over every recipe in the built database. Exits non-zero on failure. */
const { open, decode } = require('../src/api/store');
const db = open();
const problems = {};
const flag = (k, r) => { (problems[k] = problems[k] || []).push(`${r.id} ${r.name}`); };
const names = new Set();
let n = 0;
for (const row of db.prepare('SELECT data FROM recipes').iterate()) {
  const r = decode(row.data); n++;
  if (names.has(r.name.toLowerCase())) flag('duplicate name', r); names.add(r.name.toLowerCase());
  if (r.ingredients.length < 2) flag('fewer than 2 ingredients', r);
  if (r.steps.length < 2) flag('fewer than 2 steps', r);
  const text = r.steps.map((s) => s.text).join(' ');
  const keys = r.ingredients.map((i) => i.key);
  if (r.diet.jain && (/\b(onions?|garlic|potato(es)?)\b/i.test(text) || keys.some((k) => ['onion', 'garlic', 'potato', 'carrot', 'beetroot', 'mushroom'].includes(k)))) flag('jain flag but onion/garlic/root present', r);
  if (r.diet.no_onion_garlic && keys.some((k) => ['onion', 'garlic', 'ginger_garlic_paste', 'spring_onion'].includes(k))) flag('no-onion flag but onion/garlic present', r);
  if (r.diet.vegan && keys.some((k) => ['paneer', 'ghee', 'butter', 'cream', 'curd', 'milk', 'khoya', 'cheese'].includes(k))) flag('vegan flag but dairy present', r);
  if (r.variant.diet_variant === 'jain' && !r.diet.jain) flag('jain variant not jain-safe', r);
  if (r.variant.diet_variant === 'vegan' && !r.diet.vegan) flag('vegan variant not vegan', r);
  if (/\bundefined\b|\bNaN\b|\[object/.test(JSON.stringify(r))) flag('undefined/NaN in output', r);
  if (/\s[,.]|,,|\.\./.test(text)) flag('punctuation glitch in steps', r);
  if (!(r.nutrition_per_serving.kcal > 0) || r.nutrition_per_serving.kcal > 2000) flag('implausible calories', r);
  if (r.variant.kind === 'variant' && !r.variant.base_id) flag('variant without base', r);
}
console.log(`Checked ${n} recipes.`);
let bad = 0;
for (const [k, v] of Object.entries(problems)) { bad += v.length; console.log(`✗ ${k}: ${v.length}  e.g. ${v.slice(0, 3).join(' | ')}`); }
if (!bad) console.log('✓ All checks passed.');
process.exit(bad ? 1 : 0);
