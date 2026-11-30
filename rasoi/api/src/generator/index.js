'use strict';
const { Invalid } = require('./recipe');
const { spiceAdj } = require('./common');

const FAMILY_FILES = ['sabzi', 'restaurant', 'dal', 'rice', 'breads', 'tiffin', 'snacks', 'sweets', 'sides', 'drinks', 'street', 'home'];
const FAMILIES = FAMILY_FILES.flatMap((f) => {
  try { return require(`./families/${f}`); } catch (e) { if (e.code === 'MODULE_NOT_FOUND' && e.message.includes(`families/${f}`)) return []; throw e; }
});

const METHOD_LABEL = {
  stovetop: null, kadai: null, tawa: null, deep_fried: null, steamed: null, no_cook: null, baked_default: null,
  low_oil: '(Low Oil)', air_fryer: '(Air Fryer)', instant_pot: '(Instant Pot)', pressure_cooker: '(Pressure Cooker)',
  baked: '(Baked)', appe_pan: '(Appe Pan)', open_pot: '(Open Pot)', microwave: '(Microwave)', jaggery: '(with Jaggery)',
  dates: '(Refined-Sugar-Free)', millet: '(Millet Version)', kids: '(Kid-Friendly)', blender: null, chilled: null,
};
const METHOD_NAME = {
  stovetop: 'Stovetop', kadai: 'Kadai', tawa: 'Tawa', deep_fried: 'Deep-fried', steamed: 'Steamed', no_cook: 'No-cook',
  low_oil: 'Low-oil stovetop', air_fryer: 'Air fryer', instant_pot: 'Instant Pot', pressure_cooker: 'Pressure cooker',
  baked: 'Oven-baked', appe_pan: 'Appe pan', open_pot: 'Open pot', microwave: 'Microwave', blender: 'Blender',
  jaggery: 'Stovetop', dates: 'Stovetop', millet: 'Stovetop', kids: 'Stovetop', chilled: 'Chilled', baked_default: 'Oven-baked',
};
const DIET_PREFIX = { regular: '', jain: 'Jain ', vegan: 'Vegan ', nog: '' };

function decorate(name, diet, method, defaultMethod) {
  let n = `${DIET_PREFIX[diet]}${name}`;
  if (diet === 'nog') n += ' (No Onion No Garlic)';
  if (method !== defaultMethod && METHOD_LABEL[method]) n += ` ${METHOD_LABEL[method]}`;
  return n;
}

function slugify(s) {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function describe(rec, diet, method) {
  const total = rec.prep_time + rec.cook_time;
  const what = rec.category.toLowerCase().replace('restaurant curry', 'curry');
  const cuisine = rec.cuisine.replace(/\s*\((.*)\)/, (m, x) => (/style/i.test(x) ? ` ${x.toLowerCase()}` : ''));
  const dietBit = {
    jain: ' This Jain version skips onion, garlic and root vegetables.',
    nog: ' Made without onion or garlic, so it suits satvik and festive cooking.',
    vegan: ' This version is fully plant-based, with dairy swapped for plant alternatives.',
    regular: '',
  }[diet];
  const methodBit = {
    instant_pot: ' Cooked in an Instant Pot for a quicker, hands-off method.',
    pressure_cooker: ' Uses a pressure cooker to save time.',
    air_fryer: ' Made in the air fryer with a fraction of the usual oil.',
    low_oil: ' A lighter, low-oil take on the classic.',
    baked: ' Baked instead of fried.',
    appe_pan: ' Made in an appe (paniyaram) pan with minimal oil.',
    jaggery: ' Sweetened with jaggery instead of refined sugar.',
    dates: ' Sweetened with dates — no refined sugar.',
    millet: ' Made with millets for extra fibre.',
    kids: ' Toned down in spice for kids and lunchboxes.',
  }[method] || '';
  const flav = rec.flavour ? `${rec.flavour} ` : '';
  const pair = rec.pairs_with && rec.pairs_with.length ? ` Pairs well with ${rec.pairs_with.slice(0, 2).join(' or ')}.` : '';
  const adj = rec.flavour && /\b(mild|hot|spicy|fiery)\b/i.test(rec.flavour) ? '' : `${spiceAdj(rec.spice_level)}, `;
  return `${rec.name} is a ${adj}${flav}${cuisine} ${what} featuring ${rec.main_ingredient.toLowerCase()}, ready in about ${total} minutes.${dietBit}${methodBit}${pair}`;
}

/**
 * Generate all candidate recipes. Each family enumerates base combinations; each base
 * is expanded across diet and method variants. Variants that do not change anything
 * (e.g. a "no onion" version of a dish that never had onion) are dropped.
 */
function* generateAll({ onError } = {}) {
  for (const fam of FAMILIES) {
    for (const b of fam.enumerate()) {
      const methods = fam.methods(b);
      const defaultMethod = methods[0];
      const regularSig = {};
      let base = null;
      for (const diet of fam.diets) {
        for (const method of methods) {
          if (method !== defaultMethod && !METHOD_LABEL[method]) continue; // would collide with the default name
          const ctx = { ...b, diet, method };
          let meta;
          try {
            meta = fam.build(ctx);
          } catch (e) {
            if (e instanceof Invalid) continue;
            if (onError) { onError(e, fam, ctx); continue; }
            throw e;
          }
          if (!meta) continue;
          let rec;
          try { rec = ctx._r.finalize(meta); } catch (e) { if (onError) { onError(e, fam, ctx); continue; } throw e; }
          const sig = rec.ingredients.map((i) => i.key).sort().join(',');
          if (diet === 'regular') regularSig[method] = sig;
          else if (regularSig[method] === sig) continue; // variant identical to regular
          if (!base && !(diet === 'regular' && method === defaultMethod)) break; // base must exist first
          const baseName = rec.name;
          rec.name = decorate(baseName, diet, method, defaultMethod);
          rec.slug = slugify(rec.name);
          rec.family = fam.id;
          rec.cooking_method = METHOD_NAME[method] || method;
          rec.diet_variant = diet === 'regular' ? null : { jain: 'jain', vegan: 'vegan', nog: 'no-onion-no-garlic' }[diet];
          rec.method_variant = method === defaultMethod ? null : method;
          rec.kind = diet === 'regular' && method === defaultMethod ? 'base' : 'variant';
          rec.base_slug = rec.kind === 'base' ? null : base.slug;
          rec.total_time = rec.prep_time + rec.cook_time;
          rec.description = describe(rec, diet, method);
          if (rec.diet.jain) rec.tags.push('jain');
          if (rec.diet.vegan) rec.tags.push('vegan');
          if (rec.diet.gluten_free) rec.tags.push('gluten-free');
          if (rec.total_time <= 30) rec.tags.push('quick');
          if (rec.diet.vrat_friendly) rec.tags.push('vrat');
          rec.tags = [...new Set(rec.tags)];
          delete rec.flavour;
          if (rec.kind === 'base') base = rec;
          yield rec;
        }
      }
    }
  }
}

module.exports = { generateAll, FAMILIES, slugify };
