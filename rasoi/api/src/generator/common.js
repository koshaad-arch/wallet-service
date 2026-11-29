'use strict';
const { Invalid, veganText } = require('./recipe');
const { ing } = require('../data/ingredients');

const list = (arr) => {
  const a = arr.filter(Boolean);
  if (a.length <= 1) return a.join('');
  return `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Reject Jain when the main ingredient is a root/tuber/mushroom/onion-garlic. */
function guardMain(ctx, keys) {
  if (ctx.diet !== 'jain') return;
  for (const k of keys) {
    const t = ing(k).tags;
    if (t.includes('R') || t.includes('M') || t.includes('O')) throw new Invalid(`jain main ${k}`);
  }
}

function fat(r, key, qty = 2, unit = 'tbsp') {
  return r.add(key, qty, unit);
}

function temper(r, region) {
  r.addAll(region.tempering);
  if (r.ctx.diet === 'jain' && !region.tempering.some((t) => t[0] === 'hing')) {
    r.add('hing', 0.25, 'tsp');
    return `${region.temperText}, plus a pinch of hing`;
  }
  return region.temperText;
}

/** onion / ginger / garlic / chilli step, diet-aware. Returns a sentence or ''. */
function aromatics(r, type, { gravy = false } = {}) {
  const d = r.ctx.diet;
  const noOG = d === 'jain' || d === 'nog';
  const want = {
    onion_ginger_garlic: ['onion', 'gg'], ginger_only: ['ginger'], ginger_garlic_only: ['gg'],
    ginger_chili: ['ginger', 'chili'], onion_chili: ['onion', 'chili'], onion_garlic: ['onion', 'garlic'],
    onion_only: ['onion'], shallot_ginger: ['onion', 'ginger', 'chili'], garlic_only: ['garlic'], none: [],
  }[type] || [];
  const parts = [];
  let onionText = '';
  if (want.includes('onion') && !noOG) {
    r.add('onion', gravy ? 2 : 1, 'pcs', 'finely chopped');
    onionText = type === 'shallot_ginger' ? 'Add the sliced onion (or shallots) and sauté until soft' : `Add the chopped onion and sauté until ${gravy ? 'deep golden' : 'translucent'}`;
  }
  if (want.includes('gg')) {
    if (d === 'jain') parts.push(r.add('dry_ginger', 0.5, 'tsp'));
    else if (d === 'nog') parts.push(`${r.add('ginger', 1, 'tbsp', 'grated')}`);
    else parts.push(r.add('ginger_garlic_paste', 1, 'tbsp'));
  }
  if (want.includes('ginger')) {
    if (d === 'jain') parts.push(r.add('dry_ginger', 0.5, 'tsp'));
    else parts.push(r.add('ginger', 1, 'tsp', 'grated'));
  }
  if (want.includes('garlic') && !noOG) parts.push(r.add('garlic', 6, 'pcs', 'crushed'));
  if (want.includes('chili')) parts.push(r.add('green_chili', 2, 'pcs', 'slit'));
  const tail = parts.length ? `${onionText ? ', then add ' : 'Add '}${list(parts)} and sauté for a minute until the raw smell goes` : '';
  const s = `${onionText}${tail}`;
  return s ? `${cap(s)}.` : '';
}

function powders(r, list_) {
  const names = r.addAll(list_);
  r.add('salt', 1, 'tsp', 'or to taste');
  return names.length ? list(names) : 'salt';
}

/** gravy base. Paste preparation goes into r.pre(); returns sentence for adding it to the pan. */
function gravyBase(r, base) {
  const d = r.ctx.diet;
  const noOG = d === 'jain' || d === 'nog';
  switch (base) {
    case 'onion_tomato':
      r.add('tomato', 3, 'pcs', 'puréed');
      return 'Pour in the tomato purée and cook, stirring, until the masala thickens and oil separates at the sides (8–10 minutes).';
    case 'tomato':
      r.add('tomato', 2, 'pcs', 'finely chopped');
      return 'Add the chopped tomatoes and cook until completely soft and mushy.';
    case 'yogurt': {
      const y = r.add('curd', 1, 'cup', 'whisked');
      r.add('besan', 1, 'tsp');
      r.pre(`Whisk the ${y} with 1 tsp besan until completely smooth (the besan stops it from splitting).`);
      return `Take the pan off the heat and stir in the whisked ${y}; return to low heat and stir continuously for 3–4 minutes until it comes to a gentle simmer.`;
    }
    case 'peanut_coconut':
      r.add('peanuts', 3, 'tbsp', 'coarsely ground'); r.add('coconut', 3, 'tbsp');
      r.add('tomato', 1, 'pcs', 'chopped');
      return 'Add the chopped tomato, ground peanuts and coconut, and sauté for 3 minutes.';
    case 'roasted_coconut':
      r.add('coconut', 0.5, 'cup');
      if (!noOG) r.add('onion', 1, 'pcs', 'sliced, for the masala');
      r.add('tomato', 1, 'pcs', 'chopped');
      r.pre(`Make the masala: dry-roast the coconut${noOG ? '' : ' with the sliced onion'} in a pan until deep brown, cool, and grind with the tomato and a little water to a smooth paste.`);
      return 'Add the roasted coconut masala and fry for 5 minutes until it darkens and smells toasty.';
    case 'tamarind':
      r.add('tamarind', 1, 'tbsp', 'soaked in ½ cup warm water');
      r.add('tomato', 1, 'pcs', 'chopped');
      r.add('jaggery', 1, 'tsp');
      r.pre('Soak the tamarind in ½ cup warm water for 10 minutes, squeeze and strain the extract.');
      return 'Add the tomato and cook till soft, then pour in the tamarind extract and jaggery and simmer until the raw taste of tamarind disappears.';
    case 'coconut_milk':
      r.add('coconut_milk', 1, 'cup');
      return 'Stir in the coconut milk and bring to a gentle simmer — do not boil hard or it may split.';
    case 'coconut':
      r.add('coconut', 0.5, 'cup'); r.add('green_chili', 2, 'pcs');
      r.add('cumin', 0.5, 'tsp');
      r.pre('Grind the coconut with the green chillies and cumin to a fine paste.');
      return 'Add the coconut paste and simmer for 5 minutes.';
    case 'poppy':
      r.add('poppy_seeds', 3, 'tbsp', 'soaked 30 minutes'); r.add('green_chili', 2, 'pcs');
      r.pre('Grind the soaked poppy seeds with the green chillies and a splash of water into a thick, smooth paste.');
      return 'Stir in the poppy-seed paste.';
    case 'mustard':
      r.add('mustard_seeds', 1, 'tbsp', 'soaked and ground to a paste'); r.add('tomato', 1, 'pcs', 'chopped');
      r.pre('Soak the mustard seeds for 15 minutes and grind them with a pinch of salt to a smooth paste.');
      return 'Add the tomato, then stir in the mustard paste and cook on low heat for 3 minutes so it loses its bitterness.';
    case 'cashew_cream': {
      r.add('cashew', 15, 'pcs', 'soaked 20 minutes');
      if (!noOG) r.add('onion', 1, 'pcs', 'boiled, for the paste');
      const y = r.add('curd', 0.5, 'cup', 'whisked');
      r.pre(`Blend the soaked cashews${noOG ? '' : ' with the boiled onion'} into a silky paste.`);
      return `Add the cashew paste and cook on low heat for 4 minutes, then stir in the ${y}.`;
    }
    case 'kootu':
      r.add('moong_dal', 0.33, 'cup'); r.add('coconut', 0.33, 'cup'); r.add('cumin', 0.5, 'tsp'); r.add('green_chili', 2, 'pcs');
      r.pre('Pressure-cook the moong dal with 1 cup water for 2 whistles until soft. Grind the coconut, cumin and green chillies to a smooth paste.');
      return 'Stir in the cooked moong dal and the coconut-cumin paste and simmer for 5 minutes until thick and creamy.';
    case 'patia':
      r.add('tomato', 3, 'pcs', 'puréed'); r.add('jaggery', 1, 'tbsp'); r.add('vinegar', 1, 'tbsp');
      return 'Add the tomato purée and cook until thick, then stir in the jaggery and vinegar for the classic Parsi sweet-sour-hot balance.';
    case 'peanut_sesame':
      r.add('peanuts', 3, 'tbsp'); r.add('sesame', 2, 'tbsp'); r.add('desiccated_coconut', 2, 'tbsp');
      r.pre('Dry-roast the peanuts, sesame and coconut, then grind them to a smooth paste with a little water.');
      return 'Add the peanut-sesame paste and cook until oil surfaces.';
    default:
      return '';
  }
}

/** lighter base for dry dishes */
function dryBase(r, base) {
  switch (base) {
    case 'onion_tomato':
    case 'tomato':
      r.add('tomato', 1, 'pcs', 'chopped');
      return 'Add the chopped tomato and cook until soft.';
    case 'poppy':
      r.add('poppy_seeds', 4, 'tbsp', 'soaked 30 minutes');
      r.pre('Grind the soaked poppy seeds with a splash of water to a thick paste.');
      return '';
    case 'peanut_coconut':
      r.add('peanuts', 3, 'tbsp', 'coarsely crushed');
      return '';
    case 'peanut_sesame':
      r.add('peanuts', 2, 'tbsp', 'roasted and crushed'); r.add('sesame', 1, 'tbsp', 'roasted');
      return '';
    case 'mustard':
      return '';
    default:
      return '';
  }
}

function finish(r, region) {
  r.addAll(region.finish);
  return dietText(r, region.finishText);
}

/** strip / swap dairy words in static text for vegan versions */
function dietText(r, text) {
  return veganText(r.ctx.diet, text);
}

function spiceAdj(level) {
  return ['very mild', 'mild', 'medium-spiced', 'spicy', 'fiery'][Math.max(0, Math.min(4, level - 1))];
}

/** filter pairing suggestions for the current diet */
function pairs(r, arr) {
  const d = r.ctx.diet;
  return arr.filter((p) => !(d === 'vegan' && /butter|ghee|curd|naan|paneer|malai|raita|lassi|kheer|chaas/i.test(p))
    && !((d === 'jain' || d === 'nog') && /biryani|onion|garlic|pyaz/i.test(p))
    && !(d === 'jain' && /aloo|potato/i.test(p)));
}

function serve(r, arr, prefix = 'Serve hot') {
  const p = pairs(r, arr);
  return { text: p.length ? `${prefix} with ${list(p.slice(0, 2))}.` : `${prefix}.`, pairs: p };
}

module.exports = { list, cap, guardMain, fat, temper, aromatics, powders, gravyBase, dryBase, finish, dietText, spiceAdj, pairs, serve };
