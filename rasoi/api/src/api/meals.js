'use strict';
/**
 * Meal suggestions: builds complete meals (e.g. sabzi + dal + roti + raita for lunch) from what
 * the user has, scaled for a family of adults and kids, with combined nutrition.
 */
const { stmt, decode } = require('./store');
const { PANTRY } = require('../data/pantry');
const Q = require('./query');

const ROTI_RICE = ['Phulka', 'Ghee Phulka', 'Jowar Bhakri', 'Bajra Rotla', 'Missi Roti', 'Tandoori Roti', 'Ragi Rotti', 'Jeera Rice', 'Makki Ki Roti'];
const ROTI = ['Phulka', 'Ghee Phulka', 'Jowar Bhakri', 'Bajra Rotla', 'Missi Roti', 'Ragi Rotti', 'Makki Ki Roti', 'Tandoori Roti'];

const TEMPLATES = {
  lunch: [
    { title: 'Sabzi, Dal & Roti Thali', slots: [
      { role: 'Sabzi', categories: ['Dry Sabzi', 'Curry'], match: true },
      { role: 'Dal', categories: ['Dal', 'Kadhi', 'Legume Curry'], match: true },
      { role: 'Roti / Rice', names: ROTI_RICE },
      { role: 'Side', categories: ['Raita', 'Salad'] }] },
    { title: 'Curry & Pulao', slots: [
      { role: 'Curry', categories: ['Restaurant Curry', 'Curry', 'Legume Curry'], match: true },
      { role: 'Rice', categories: ['Pulao'], match: true },
      { role: 'Side', categories: ['Raita', 'Salad'] }] },
    { title: 'South Indian Meals', slots: [
      { role: 'Sambar / Rasam', categories: ['Sambar', 'Rasam'], match: true },
      { role: 'Poriyal', categories: ['Dry Sabzi'], zone: 'South', match: true },
      { role: 'Rice', categories: ['Variety Rice'] },
      { role: 'Side', categories: ['Pachadi', 'Raita'] }] },
    { title: 'Biryani Lunch', slots: [
      { role: 'Biryani', categories: ['Biryani'], match: true },
      { role: 'Raita', categories: ['Raita'] }] },
  ],
  dinner: [
    { title: 'Light Sabzi & Roti', slots: [
      { role: 'Sabzi', categories: ['Dry Sabzi', 'Curry', 'Restaurant Curry'], match: true },
      { role: 'Roti', names: ROTI },
      { role: 'Dal / Soup', categories: ['Dal', 'Soup', 'Shorba'] }] },
    { title: 'One-Pot Comfort', slots: [
      { role: 'One-pot', categories: ['Khichdi', 'Pulao'], match: true },
      { role: 'Side', categories: ['Raita', 'Kadhi', 'Soup'] }] },
    { title: 'Paratha Night', slots: [
      { role: 'Paratha', categories: ['Stuffed Paratha', 'Paratha', 'Thepla'], match: true },
      { role: 'Side', categories: ['Raita', 'Chutney', 'Pickle'] }] },
    { title: 'Dosa / Idli Night', slots: [
      { role: 'Tiffin', categories: ['Dosa', 'Uttapam', 'Idli'], match: true },
      { role: 'Sambar', categories: ['Sambar'] },
      { role: 'Chutney', categories: ['Chutney'] }] },
  ],
  breakfast: [
    { title: 'Breakfast & a Drink', slots: [
      { role: 'Breakfast', courses: ['Breakfast'], match: true },
      { role: 'Drink', categories: ['Chai', 'Coffee', 'Lassi', 'Smoothie', 'Milkshake', 'Hot Milk'] }] },
  ],
  snack: [
    { title: 'Evening Snack & Chai', slots: [
      { role: 'Snack', courses: ['Snack', 'Starter'], match: true },
      { role: 'Drink', categories: ['Chai', 'Coffee', 'Sharbat & Cooler', 'Lassi'] }] },
  ],
};

function seedOf(s) { return [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17) || 1; }

const EXOTIC = "(r.name LIKE '%Millet%' OR r.name LIKE '%Quinoa%' OR r.name LIKE '%Brown%' OR r.name LIKE '%Dalia %' OR r.name LIKE '%Samak%')";

/**
 * Rank candidates for a slot: fewest missing (non-pantry) ingredients first, everyday grains before
 * millet/quinoa versions (unless the user has them), base recipes before variants, then a seeded shuffle.
 */
function pool(slot, have, q, seed, { requireMatch = false, size = 40 } = {}) {
  const fq = { ...q, q: undefined, _categories: slot.categories, _courses: slot.courses, _names: slot.names, _zone: slot.zone, kind: q.kind };
  const { where, params } = Q.buildFilters(fq);
  const mult = (seed % 9973) + 7;
  const ph = have.map((k, i) => { params[`h${i}`] = k; return `@h${i}`; });
  const exoticOk = have.some((k) => /millet|quinoa|brown_rice|dalia|samak/.test(k));
  const m = have.length ? `LEFT JOIN (SELECT recipe_id, COUNT(*) matched FROM recipe_ingredients WHERE ingredient_key IN (${ph.join(',')})
      AND ingredient_key NOT IN (SELECT key FROM ingredients WHERE is_pantry = 1) GROUP BY recipe_id) m ON m.recipe_id = r.id` : '';
  const matched = have.length ? 'COALESCE(m.matched, 0)' : '0';
  const extra = requireMatch && have.length ? `${where ? `${where} AND` : 'WHERE'} m.matched >= 1` : where;
  const rows = stmt(`SELECT r.data, ${matched} matched, r.core_ingredient_count core FROM recipes r ${m} ${extra}
    ORDER BY (r.core_ingredient_count - ${matched}), ${exoticOk ? '0' : EXOTIC}, (r.kind = 'variant'), ${matched} DESC, ((r.id * ${mult}) % 10007) LIMIT ${size}`).all(params);
  return rows.map((r) => ({ doc: decode(r.data), matched: r.matched, core: r.core }));
}

function suggestMeals(q) {
  const meal = String(q.meal || 'lunch').toLowerCase();
  if (!TEMPLATES[meal]) throw new Q.HttpError(400, `meal must be one of ${Object.keys(TEMPLATES).join(', ')}`);
  const fam = Q.parseFamily({ adults: q.adults ?? 2, kids: q.kids ?? 0 });
  const count = Q.int(q.count, 'count', { min: 1, max: 12 }) || 6;
  const resolved = Q.resolveTerms(Q.csv(q.have), { strict: false });
  const have = [...new Set(resolved.groups.flat())];
  const haveSet = new Set(have);
  const filters = { ...q };
  delete filters.have; delete filters.meal; delete filters.count; delete filters.adults; delete filters.kids; delete filters.seed;
  if (Q.bool(q.kid_friendly) && fam.kids > 0) filters.spice_max = Math.min(Number(filters.spice_max || 5), 2);
  if (meal === 'dinner' && !filters.max_calories) filters.max_calories = 550;
  if (!filters.kind) filters.kind = 'base';
  const seed = seedOf(q.seed ?? `${Date.now()}`);
  let rnd = seed;
  const next = () => { rnd = (rnd * 1664525 + 1013904223) >>> 0; return rnd / 4294967296; };

  const templates = TEMPLATES[meal];
  const pools = new Map();
  const used = new Set();
  const out = [];
  for (let i = 0; i < count * 3 && out.length < count; i++) {
    const t = templates[(i + Math.floor(seed % templates.length)) % templates.length];
    const items = [];
    let ok = true;
    for (const slot of t.slots) {
      const key = `${t.title}|${slot.role}`;
      if (!pools.has(key)) {
        const req = slot.match && have.length > 0;
        let p = pool(slot, have, filters, seed + i, { requireMatch: req });
        if (!p.length && filters.kind === 'base') p = pool(slot, have, { ...filters, kind: undefined }, seed + i, { requireMatch: req });
        if (!p.length && req) p = pool(slot, have, filters, seed + i);
        pools.set(key, p);
      }
      const p = pools.get(key).filter((c) => !used.has(c.doc.id));
      if (!p.length) { if (slot.match) { ok = false; break; } continue; }
      // best matches first, with a little randomness among the top few
      const topN = have.length ? Math.min(p.length, slot.match ? 4 : 6) : Math.min(p.length, 12);
      const c = p[Math.floor(next() * topN)];
      items.push({ ...c, slot });
    }
    if (!ok || !items.length) continue;
    const mainUsed = items.filter((c) => c.slot.match).map((c) => c.doc.id);
    mainUsed.forEach((id) => used.add(id));
    const per = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    const missing = new Set();
    let have_count = 0;
    let core_count = 0;
    items.forEach((c) => {
      for (const k of Object.keys(per)) per[k] += c.doc.nutrition_per_serving[k] || 0;
      c.doc.ingredients.forEach((ing) => { if (!PANTRY.has(ing.key)) { if (haveSet.has(ing.key)) have_count++; else missing.add(ing.name); core_count++; } });
    });
    out.push({
      id: `${meal}-${i + 1}`,
      title: t.title,
      meal,
      items: items.map((c) => ({
        role: c.slot.role,
        recipe: Q.summary(c.doc),
        servings: fam.servings,
        missing: [...new Set(c.doc.ingredients.filter((ing) => !PANTRY.has(ing.key) && !haveSet.has(ing.key)).map((ing) => ing.name))],
        uses_your: [...new Set(c.doc.ingredients.filter((ing) => haveSet.has(ing.key)).map((ing) => ing.name))],
      })),
      total_minutes_estimate: Math.max(...items.map((c) => c.doc.time.total_minutes)) + (items.length > 1 ? 10 : 0),
      family: { ...fam, nutrition: Q.familyNutrition(per, fam.adults, fam.kids) },
      missing_ingredients: [...missing],
      uses_your_ingredients: have_count,
    });
  }
  return {
    data: out,
    meta: { meal, ...fam, have, unrecognized: resolved.unknown, kid_friendly: Q.bool(q.kid_friendly) && fam.kids > 0, note: 'Servings assume a child eats about 60% of an adult portion. Pantry staples (salt, spices, oil, chillies, ginger, garlic, herbs, sugar, lemon) are assumed available.' },
  };
}

module.exports = { suggestMeals, MEALS: Object.keys(TEMPLATES) };
