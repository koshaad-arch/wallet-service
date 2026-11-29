'use strict';
const { INGREDIENTS, ing } = require('../data/ingredients');

class Invalid extends Error {}

// Diet substitutions applied whenever an ingredient is added
const VEGAN_SWAP = {
  ghee: 'oil', butter: 'oil', cream: 'cashew_cream', curd: 'plant_yogurt', hung_curd: 'plant_yogurt',
  milk: 'plant_milk', paneer: 'tofu', buttermilk: 'plant_yogurt', cheese: null,
};
const VEGAN_IMPOSSIBLE = new Set(['khoya', 'condensed_milk', 'pav']);
const JAIN_SWAP = { ginger: 'dry_ginger', ginger_garlic_paste: null, onion: null, garlic: null, spring_onion: null, potato: 'raw_banana', chili_sauce: null, schezwan_sauce: null };
const NOG_SWAP = { ginger_garlic_paste: 'ginger', onion: null, garlic: null, spring_onion: null, chili_sauce: null, schezwan_sauce: null };

const FRACTIONS = { 0.25: '¼', 0.5: '½', 0.75: '¾', 0.33: '⅓', 0.67: '⅔' };
function fmtQty(q) {
  if (q == null) return '';
  const whole = Math.floor(q);
  const frac = Math.round((q - whole) * 100) / 100;
  const f = FRACTIONS[frac];
  if (f) return whole ? `${whole}${f}` : f;
  return String(Math.round(q * 100) / 100);
}

const PLURAL = { 'Bay leaf': 'Bay leaves', 'Green cardamom': 'Green cardamom pods', 'Black cardamom': 'Black cardamom pods', 'Cloves': 'Cloves', 'Star anise': 'Star anise', 'Dried red chillies': 'Dried red chillies', 'Green chillies': 'Green chillies', 'Garlic cloves': 'Garlic cloves', 'Curry leaves': 'Curry leaves', 'Kokum petals': 'Kokum petals', 'Mint leaves': 'Mint leaves', 'Dates (seedless)': 'Dates (seedless)', 'Cashews': 'Cashews', 'Almonds': 'Almonds', 'Bread slices': 'Bread slices', 'Ice cubes': 'Ice cubes', 'Pani puri shells': 'Pani puri shells', 'Papdi / flat puris': 'Papdi / flat puris' };
function plural(name) {
  if (PLURAL[name]) return PLURAL[name];
  const m = name.match(/^([^(,]+?)(\s*\(.*)?$/);
  let w = m[1];
  const rest = m[2] || '';
  if (/s$/.test(w)) return name;
  if (/(o)$/.test(w)) w += 'es'; else if (/[^aeiou]y$/.test(w)) w = w.slice(0, -1) + 'ies'; else w += 's';
  return w + rest;
}

function shortName(key) {
  return ing(key).name.replace(/\s*\(.*?\)\s*/g, ' ').trim().toLowerCase();
}

function veganText(diet, text) {
  if (diet !== 'vegan' || !text) return text;
  return text
    .replace(/,? (and )?a (spoon|knob) of (ghee|butter)/g, '')
    .replace(/\bghee\b|\bbutter\b/g, 'oil')
    .replace(/(?<!cashew )\bcream\b/g, 'cashew cream')
    .replace(/\bcurd\b/g, 'plant-based yoghurt')
    .replace(/\bpaneer\b/gi, 'tofu')
    .replace(/(?<!(coconut|plant|almond|oat) )\bmilk\b/g, 'plant milk');
}

class Recipe {
  constructor(ctx) {
    ctx._r = this;
    this.ctx = ctx; // { diet: 'regular'|'jain'|'nog'|'vegan', method, region, ... }
    this.lines = [];
    this.steps = [];
    this.preSteps = [];
    this.tips = [];
  }

  /** resolve a key under the current diet; returns null if dropped */
  resolve(key) {
    const d = this.ctx.diet;
    if (d === 'vegan') {
      if (VEGAN_IMPOSSIBLE.has(key)) throw new Invalid(`vegan: ${key}`);
      if (key in VEGAN_SWAP) return VEGAN_SWAP[key];
    }
    if (d === 'jain') {
      const i = ing(key);
      if (key in JAIN_SWAP) return JAIN_SWAP[key];
      if (i.tags.includes('R') || i.tags.includes('M') || i.tags.includes('O')) throw new Invalid(`jain: ${key}`);
    }
    if (d === 'nog' && key in NOG_SWAP) return NOG_SWAP[key];
    return key;
  }

  /** add an ingredient; returns its short display name (or '' if dropped) */
  add(key, qty, unit, note) {
    const k = this.resolve(key);
    if (!k) return '';
    if (k === 'dry_ginger' && key === 'ginger') { qty = 0.5; unit = 'tsp'; note = undefined; }
    const i = ing(k);
    if (unit && !(unit in i.units)) throw new Error(`Unit ${unit} not defined for ${k}`);
    const existing = this.lines.find((l) => l.key === k && l.unit === unit && !l.note && !note);
    if (existing && qty != null) existing.qty += qty;
    else this.lines.push({ key: k, qty, unit, note: veganText(this.ctx.diet, note) });
    return shortName(k);
  }

  addAll(list) { return list.map(([k, q, u, n]) => this.add(k, q, u, n)).filter(Boolean); }

  /** name of key after diet substitution, without adding */
  n(key) { const k = this.resolve(key); return k ? shortName(k) : ''; }
  has(key) { return this.lines.some((l) => l.key === key); }
  step(text) { if (text) this.steps.push(veganText(this.ctx.diet, text).replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim()); return this; }
  /** preparation step that should come before cooking starts */
  pre(text) { if (text) this.preSteps.push(veganText(this.ctx.diet, text).replace(/\s{2,}/g, ' ').trim()); return this; }
  tip(text) { if (text) this.tips.push(veganText(this.ctx.diet, text)); return this; }

  finalize(meta) {
    const { diet } = this.ctx;
    this.steps = [...this.preSteps, ...this.steps];
    this.preSteps = [];
    // QA: make sure diet promises hold in text as well
    if (diet === 'jain' || diet === 'nog') {
      const bad = this.steps.find((s) => /\b(onions?|garlic|shallots?)\b/i.test(s));
      if (bad) throw new Error(`Template bug (${meta.name}): onion/garlic mentioned in ${diet} step: ${bad}`);
    }
    if (diet === 'vegan') {
      const bad = this.steps.find((s) => /\b(ghee|paneer|butter|cream|curd|milk)\b/i.test(s) && !/(plant|cashew|coconut|plant-based)/i.test(s));
      if (bad) throw new Error(`Template bug (${meta.name}): dairy word in vegan step: ${bad}`);
    }

    const servings = meta.servings || 4;
    const nut = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    const tagSet = new Set();
    const allergens = new Set();
    const ingredients = this.lines.map((l) => {
      const i = ing(l.key);
      const grams = l.qty != null && l.unit ? l.qty * i.units[l.unit] : 0;
      for (const k of Object.keys(nut)) nut[k] += (i.per100g[k] * grams) / 100;
      i.tags.forEach((t) => tagSet.add(t));
      i.allergens.forEach((a) => allergens.add(a));
      return {
        key: l.key,
        name: i.name,
        quantity: l.qty == null ? null : Math.round(l.qty * 100) / 100,
        unit: l.unit || null,
        display: l.qty == null ? `${i.name}${l.note ? `, ${l.note}` : ''}` :
          `${fmtQty(l.qty)}${l.unit && l.unit !== 'pcs' ? ` ${l.unit}` : ''} ${l.unit === 'pcs' && l.qty > 1 ? plural(i.name) : i.name}${l.note ? `, ${l.note}` : ''}`,
        note: l.note || null,
        grams: Math.round(grams),
      };
    });
    const per = {};
    for (const [k, v] of Object.entries(nut)) per[k] = Math.round((v / servings) * 10) / 10;
    per.kcal = Math.round(per.kcal);

    const vratOK = ingredients.every((x) => INGREDIENTS[x.key].tags.includes('V') || ['oil', 'water', 'rock_salt'].includes(x.key));

    return {
      ...meta,
      servings,
      ingredients,
      steps: this.steps.map((text, idx) => ({ step: idx + 1, text })),
      tips: this.tips,
      nutrition_per_serving: { ...per, estimated: true },
      allergens: [...allergens].sort(),
      diet: {
        vegetarian: true,
        vegan: !tagSet.has('D'),
        jain: !tagSet.has('O') && !tagSet.has('R') && !tagSet.has('M'),
        no_onion_garlic: !tagSet.has('O'),
        gluten_free: !tagSet.has('G'),
        dairy_free: !tagSet.has('D'),
        nut_free: !allergens.has('tree_nuts') && !allergens.has('peanut'),
        vrat_friendly: vratOK && ingredients.some((x) => x.key === 'rock_salt' || meta.course === 'Dessert' || meta.course === 'Beverage'),
      },
    };
  }
}

module.exports = { Recipe, Invalid, fmtQty, shortName, veganText, plural };
