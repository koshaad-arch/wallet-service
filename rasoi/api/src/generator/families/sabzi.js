'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');
const { REGIONS } = require('../../data/regions');
const { VEGETABLES, localName, vegLines } = require('../../data/vegetables');

const AIR_FRY_OK = new Set(['potato', 'cauliflower', 'okra', 'brinjal', 'raw_banana', 'yam', 'colocasia', 'sweet_potato',
  'bitter_gourd', 'baby_corn', 'mushroom', 'ivy_gourd', 'capsicum', 'broccoli', 'french_beans', 'potato+cauliflower',
  'potato+capsicum', 'potato+okra', 'raw_banana+potato', 'potato+brinjal', 'potato+colocasia', 'capsicum+sweet_corn']);
const LEAFY = new Set(['spinach', 'methi_leaves', 'amaranth_leaves', 'moringa_leaves']);

function prepText(veg) {
  return veg.parts ? `${veg.prep}.` : `Prep the ${veg.en.toLowerCase()}: ${veg.prep.charAt(0).toLowerCase()}${veg.prep.slice(1)}.`;
}

function vegKeys(veg) { return veg.parts || [veg.key]; }
function guard(ctx, veg, region) {
  C.guardMain(ctx, vegKeys(veg));
  if (ctx.diet === 'vegan' && vegKeys(veg).includes('paneer')) throw new Invalid('paneer');
  if (region.requiresOG && (ctx.diet === 'jain' || ctx.diet === 'nog')) throw new Invalid('needs onion/garlic');
}

function pairs(r, arr) {
  const d = r.ctx.diet;
  return arr.filter((p) => !(d === 'vegan' && /butter|ghee|curd|naan|paneer|malai/i.test(p))
    && !((d === 'jain' || d === 'nog') && /biryani|onion|garlic/i.test(p)));
}

function serveLine(r, region, rice = false) {
  const p = pairs(r, rice ? [...region.rice, ...region.breads] : [...region.breads, ...region.rice]);
  return { text: p.length ? `Serve hot with ${C.list(p.slice(0, 2))}.` : 'Serve hot.', pairs: p };
}

const dry = {
  id: 'regional_dry_sabzi',
  category: 'Dry Sabzi',
  course: 'Main Course',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: (b) => ['stovetop', 'low_oil', ...(AIR_FRY_OK.has(b.veg.key) ? ['air_fryer'] : [])],
  *enumerate() {
    for (const region of REGIONS) {
      if (!region.dry) continue;
      for (const veg of VEGETABLES) {
        if (veg.only && !veg.only.includes(region.id)) continue;
        if (veg.noDry) continue;
        if (veg.key === 'mixed_veg' && region.id === 'bengali_posto') continue;
        yield { region, veg };
      }
    }
  },
  build(ctx) {
    const { region, veg, method } = ctx;
    const r = new Recipe(ctx);
    guard(ctx, veg, region);
    const local = localName(veg, region.lang);
    const name = region.dry.replace('{v}', local);
    r.pre(prepText(veg));
    const lines = vegLines(veg);
    lines.forEach(([k, q, u]) => r.add(k, q, u));
    let oilQty = method === 'low_oil' ? 1 : 2;
    let fat;
    if (method === 'air_fryer') {
      fat = r.add(region.fat, 1, 'tbsp', 'divided');
      const pw = C.powders(r, region.powders);
      r.step(`Toss the prepared vegetables with half the ${fat}, ${pw}. Air fry at 190°C for ${veg.cook + 2} minutes, shaking the basket halfway, until tender and lightly charred.`);
      r.step(`Meanwhile, heat the remaining ${fat} in a small pan and ${C.temper(r, region)}.`);
      const a = C.aromatics(r, region.aromatics);
      if (a) r.step(a);
      const b = C.dryBase(r, region.base);
      if (b) r.step(b);
      r.step(`Tip the air-fried vegetables into the pan, add ${C.finish(r, region)} and toss for a minute.`);
    } else {
      fat = r.add(region.fat, oilQty, 'tbsp');
      r.step(`Heat the ${fat} in a ${method === 'low_oil' ? 'non-stick ' : ''}kadai over medium heat and ${C.temper(r, region)}.`);
      const a = C.aromatics(r, region.aromatics);
      if (a) r.step(a);
      const b = C.dryBase(r, region.base);
      if (b) r.step(b);
      const pw = C.powders(r, region.powders);
      r.step(`Add ${pw}. Stir for 30 seconds on low heat${method === 'low_oil' ? ', sprinkling a little water so the spices do not burn' : ''}.`);
      const water = LEAFY.has(veg.key) ? 'no water — the leaves release their own moisture' : (method === 'low_oil' ? '3–4 tbsp water' : '2 tbsp water');
      r.step(`Add the vegetables and mix well to coat. Cover and cook on low heat for ${veg.cook} minutes with ${water}, stirring every few minutes, until tender.`);
      if (region.base === 'poppy') r.step('Stir in the poppy-seed paste and cook for 3 more minutes until it coats every piece.');
      if (region.base === 'mustard') { r.add('mustard_seeds', 2, 'tsp', 'ground with a green chilli'); r.step('Stir in the ground mustard paste and cook for 2 more minutes.'); }
      r.step(`Uncover, add ${C.finish(r, region)}, and toss on high heat for a minute to dry out any moisture.`);
    }
    if (!['karnataka', 'kerala', 'bengali_posto'].includes(region.id) && !r.has('coriander_leaves')) r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = serveLine(r, region);
    r.step(`${r.has('coriander_leaves') ? 'Garnish with coriander. ' : ''}${s.text}`);
    if (veg.tip) r.tip(veg.tip);
    if (method === 'low_oil') r.tip('A heavy non-stick or cast-iron pan lets you cook with very little oil without sticking.');
    const spice = Math.max(1, region.spice);
    return {
      name,
      english_name: `${region.cuisine.split(' (')[0]}-style ${veg.en} Stir-fry`,
      cuisine: region.cuisine, zone: region.zone, state: region.state,
      course: 'Main Course', category: 'Dry Sabzi', main_ingredient: veg.en,
      prep_time: 10 + (veg.parts ? 5 : 0), cook_time: veg.cook + 8 + (method === 'air_fryer' ? 2 : 0),
      difficulty: veg.cook > 16 ? 'Medium' : 'Easy', spice_level: spice,
      pairs_with: s.pairs, flavour: region.flavour,
      tags: ['sabzi', 'dry', region.id, veg.key, 'everyday'],
    };
  },
};

const gravy = {
  id: 'regional_curry',
  category: 'Curry',
  course: 'Main Course',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['stovetop', 'instant_pot', 'pressure_cooker', 'low_oil'],
  *enumerate() {
    for (const region of REGIONS) {
      if (!region.gravy) continue;
      for (const veg of VEGETABLES) {
        if (veg.only && !veg.only.includes(region.id)) continue;
        if (LEAFY.has(veg.key) && region.base !== 'onion_tomato' && region.base !== 'tomato') continue;
        yield { region, veg };
      }
    }
  },
  build(ctx) {
    const { region, veg, method } = ctx;
    const r = new Recipe(ctx);
    guard(ctx, veg, region);
    const local = localName(veg, region.lang);
    const name = region.gravy.replace('{v}', local);
    r.pre(prepText(veg));
    vegLines(veg).forEach(([k, q, u]) => r.add(k, q, u));
    const lowOil = method === 'low_oil';
    const fat = r.add(region.fat, lowOil ? 1 : 3, 'tbsp');
    const ip = method === 'instant_pot';
    const pc = method === 'pressure_cooker';
    r.step(ip ? `Set the Instant Pot to Sauté (normal). Heat the ${fat} and ${C.temper(r, region)}.`
      : pc ? `Heat the ${fat} in a pressure cooker (without the lid) over medium heat and ${C.temper(r, region)}.`
        : `Heat the ${fat} in a ${lowOil ? 'non-stick or heavy-bottomed' : 'heavy-bottomed'} pan over medium heat and ${C.temper(r, region)}.`);
    if (lowOil) r.tip('To cook with less oil, add a splash of water whenever the masala starts sticking instead of adding more oil.');
    const a = C.aromatics(r, region.aromatics, { gravy: true });
    if (a) r.step(a);
    const pw = C.powders(r, region.powders);
    const baseText = C.gravyBase(r, region.base);
    if (['yogurt', 'coconut_milk'].includes(region.base)) {
      r.step(`Lower the heat, add ${pw} and stir for 30 seconds.`);
      r.step(`Add the vegetables and toss for 2 minutes. ${baseText}`);
    } else {
      r.step(`Add ${pw} and stir for 30 seconds.`);
      if (baseText) r.step(baseText);
      r.step('Add the vegetables and stir to coat them in the masala.');
    }
    r.add('water', 1.25, 'cup');
    if (ip) {
      const pcm = Math.max(2, Math.round(veg.cook / 4));
      r.step(`Pour in 1¼ cups water and deglaze the bottom well. Close the lid, set the vent to Sealing and pressure cook on High for ${pcm} minutes. Let the pressure release naturally for 5 minutes, then quick-release.`);
      r.step(`Switch back to Sauté, add ${C.finish(r, region)}, and simmer for 2–3 minutes until the gravy reaches your preferred consistency.`);
    } else if (pc) {
      const wh = veg.cook >= 15 ? 2 : 1;
      r.step(`Pour in 1¼ cups water, close the lid and cook on medium heat for ${wh} whistle${wh > 1 ? 's' : ''}. Let the pressure drop on its own.`);
      r.step(`Open the cooker, add ${C.finish(r, region)}, and simmer uncovered for 2–3 minutes to adjust the consistency.`);
    } else {
      r.step(`Pour in 1¼ cups hot water, cover and simmer for ${veg.cook} minutes until the vegetables are tender and the gravy has thickened.`);
      r.step(`Stir in ${C.finish(r, region)} and simmer for 2 more minutes.`);
    }
    if (!lowOil && region.finishFat && region.finishFat !== region.fat && !(ctx.diet === 'vegan' && ['butter', 'ghee'].includes(region.finishFat))) {
      const ff = r.add(region.finishFat, 1, 'tbsp');
      if (ff) r.step(`Finish with a spoonful of ${ff} stirred through just before serving.`);
    }
    const garnish = !r.has('coriander_leaves');
    if (garnish) r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = serveLine(r, region, true);
    r.step(`${garnish ? 'Garnish with coriander. ' : ''}${s.text}`);
    if (veg.tip) r.tip(veg.tip);
    r.tip('The curry thickens as it stands; loosen with a splash of hot water when reheating.');
    return {
      name,
      english_name: `${region.cuisine.split(' (')[0]} ${veg.en} Curry`,
      cuisine: region.cuisine, zone: region.zone, state: region.state,
      course: 'Main Course', category: 'Curry', main_ingredient: veg.en,
      prep_time: 15, cook_time: ip ? 12 + Math.round(veg.cook / 4) : pc ? 18 : veg.cook + 15,
      difficulty: ['roasted_coconut', 'peanut_sesame', 'cashew_cream'].includes(region.base) ? 'Medium' : 'Easy',
      spice_level: region.spice, pairs_with: s.pairs, flavour: region.flavour,
      tags: ['curry', 'gravy', region.id, veg.key],
    };
  },
};

module.exports = [dry, gravy];
