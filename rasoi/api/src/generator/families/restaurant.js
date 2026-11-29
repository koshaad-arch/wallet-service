'use strict';
const { Recipe, Invalid, fmtQty } = require('../recipe');
const C = require('../common');

// Mains used in restaurant-style North & South Indian curries
const MAINS = [
  { key: 'paneer', n: 'Paneer', lines: [['paneer', 250, 'g', 'cut into cubes']], prep: 'Soak the paneer cubes in hot salted water for 10 minutes to keep them soft', cook: 5, kinds: ['cube', 'scramble', 'keema', 'fry'] },
  { key: 'tofu', n: 'Tofu', lines: [['tofu', 300, 'g', 'pressed and cubed']], prep: 'Press the tofu between kitchen towels for 15 minutes, then cube', cook: 5, kinds: ['cube', 'scramble', 'fry'] },
  { key: 'mushroom', n: 'Mushroom', lines: [['mushroom', 400, 'g', 'halved']], prep: 'Wipe the mushrooms clean and halve or quarter them', cook: 8, kinds: ['cube', 'keema', 'fry'] },
  { key: 'mixed_veg', n: 'Veg', lines: [['carrot', 1, 'pcs', 'diced'], ['french_beans', 0.75, 'cup', 'chopped'], ['peas', 0.5, 'cup'], ['cauliflower', 1, 'cup', 'small florets'], ['capsicum', 1, 'pcs', 'diced']], prep: 'Blanch the carrots, beans and cauliflower in salted boiling water for 4 minutes and drain', cook: 8, kinds: ['cube'] },
  { key: 'potato', n: 'Aloo', lines: [['potato', 500, 'g', 'baby potatoes, boiled and peeled']], prep: 'Prick the boiled baby potatoes with a fork and shallow-fry until golden', cook: 6, kinds: ['cube'] },
  { key: 'cauliflower', n: 'Gobi', lines: [['cauliflower', 450, 'g', 'florets']], prep: 'Blanch the florets for 3 minutes and pat dry', cook: 8, kinds: ['cube', 'fry'] },
  { key: 'baby_corn', n: 'Baby Corn', lines: [['baby_corn', 250, 'g', 'cut diagonally']], prep: 'Blanch the baby corn for 3 minutes and drain', cook: 6, kinds: ['cube', 'fry'] },
  { key: 'sweet_corn', n: 'Corn', lines: [['sweet_corn', 1.5, 'cup', 'boiled']], prep: 'Boil the corn kernels for 5 minutes and drain', cook: 5, kinds: ['cube'] },
  { key: 'soya_chunks', n: 'Soya Chunk', lines: [['soya_chunks', 1.5, 'cup']], prep: 'Boil the soya chunks in salted water for 5 minutes, rinse in cold water and squeeze dry', cook: 8, kinds: ['cube', 'keema', 'fry'] },
  { key: 'chickpeas', n: 'Chana', lines: [['chickpeas', 1, 'cup', 'soaked overnight and boiled']], prep: 'Soak the chickpeas overnight and pressure-cook with salt for 5–6 whistles until soft', cook: 10, kinds: ['cube'] },
  { key: 'makhana', n: 'Makhana', lines: [['makhana', 2, 'cup']], prep: 'Roast the makhana in 1 tsp ghee until crisp', cook: 3, kinds: ['cube'], roastFat: true },
  { key: 'raw_jackfruit', n: 'Kathal', lines: [['raw_jackfruit', 400, 'g', 'cubed and boiled']], prep: 'Pressure-cook the jackfruit cubes with salt and turmeric for 2 whistles; shallow-fry until golden', cook: 10, kinds: ['cube'] },
  { key: 'capsicum', n: 'Shimla Mirch', lines: [['capsicum', 3, 'pcs', 'diced']], prep: 'Cut the capsicum into 2 cm squares', cook: 4, kinds: ['cube'] },
  { key: 'paneer_peas', n: 'Matar Paneer', lines: [['paneer', 200, 'g', 'cubed'], ['peas', 1, 'cup']], prep: 'Soak the paneer in hot water; boil the peas for 3 minutes', cook: 6, kinds: ['cube'], fixed: true },
  { key: 'mushroom_peas', n: 'Matar Mushroom', lines: [['mushroom', 250, 'g', 'sliced'], ['peas', 1, 'cup']], prep: 'Slice the mushrooms; boil the peas for 3 minutes', cook: 8, kinds: ['cube'], fixed: true },
  { key: 'malai_kofta', n: 'Malai Kofta', lines: [['paneer', 150, 'g', 'grated'], ['potato', 2, 'pcs', 'boiled and mashed'], ['cornflour', 2, 'tbsp'], ['cashew', 10, 'pcs', 'chopped, for stuffing'], ['raisins', 1, 'tbsp']], prep: 'Mix the paneer, mashed potato, cornflour and salt into a dough; stuff each ball with cashew and raisins and deep-fry until golden', cook: 3, kinds: ['kofta'], fry: true },
  { key: 'lauki_kofta', n: 'Lauki Kofta', lines: [['bottle_gourd', 400, 'g', 'grated and squeezed'], ['besan', 0.5, 'cup']], prep: 'Squeeze the grated lauki, mix with besan, salt and chilli, shape into balls and deep-fry', cook: 3, kinds: ['kofta'], fry: true },
  { key: 'veg_kofta', n: 'Veg Kofta', lines: [['mixed_veg', 2, 'cup', 'finely grated'], ['besan', 0.33, 'cup'], ['cornflour', 2, 'tbsp']], prep: 'Steam the grated vegetables, squeeze dry, bind with besan and cornflour, shape into balls and deep-fry', cook: 3, kinds: ['kofta'], fry: true },
  { key: 'palak_kofta', n: 'Palak Kofta', lines: [['spinach', 250, 'g', 'blanched and chopped'], ['besan', 0.5, 'cup']], prep: 'Bind the chopped spinach with besan, salt and spices, shape into balls and deep-fry', cook: 3, kinds: ['kofta'], fry: true },
];

// Preparation styles. tpl uses {m} for main name.
const PREPS = [
  { id: 'makhani', tpl: '{m} Makhani', kinds: ['cube', 'kofta'], spice: 2, needsOnion: false, fat: 'butter', base: 'makhani' },
  { id: 'butter_masala', tpl: '{m} Butter Masala', kinds: ['cube', 'kofta'], spice: 2, fat: 'butter', base: 'butter_masala', notVegan: true },
  { id: 'kadai', tpl: 'Kadai {m}', kinds: ['cube'], spice: 3, base: 'kadai' },
  { id: 'do_pyaza', tpl: '{m} Do Pyaza', kinds: ['cube'], spice: 3, base: 'do_pyaza', needsOnion: true },
  { id: 'lababdar', tpl: '{m} Lababdar', kinds: ['cube'], spice: 2, base: 'lababdar' },
  { id: 'jalfrezi', tpl: '{m} Jalfrezi', kinds: ['cube'], spice: 3, base: 'jalfrezi' },
  { id: 'tikka_masala', tpl: '{m} Tikka Masala', kinds: ['cube'], spice: 3, base: 'tikka_masala', grill: true },
  { id: 'handi', tpl: 'Handi {m}', kinds: ['cube', 'kofta'], spice: 3, base: 'handi' },
  { id: 'shahi', tpl: 'Shahi {m}', kinds: ['cube', 'kofta'], spice: 1, base: 'shahi', fat: 'ghee' },
  { id: 'methi_malai', tpl: 'Methi Malai {m}', kinds: ['cube', 'kofta'], spice: 1, base: 'methi_malai' },
  { id: 'palak', tpl: 'Palak {m}', kinds: ['cube', 'kofta'], spice: 2, base: 'palak' },
  { id: 'achari', tpl: 'Achari {m}', kinds: ['cube'], spice: 4, base: 'achari', fat: 'mustard_oil' },
  { id: 'hariyali', tpl: 'Hariyali {m}', kinds: ['cube', 'kofta'], spice: 2, base: 'hariyali' },
  { id: 'kali_mirch', tpl: 'Kali Mirch {m}', kinds: ['cube'], spice: 2, base: 'kali_mirch' },
  { id: 'tawa', tpl: 'Tawa {m}', kinds: ['cube', 'fry'], spice: 3, base: 'tawa', dry: true },
  { id: 'angara', tpl: '{m} Angara', kinds: ['cube'], spice: 4, base: 'angara', smoke: true },
  { id: 'saag', tpl: 'Saag {m}', kinds: ['cube'], spice: 2, base: 'saag' },
  { id: 'dhaniya', tpl: 'Dhaniya {m}', kinds: ['cube'], spice: 2, base: 'dhaniya' },
  { id: 'khurchan', tpl: '{m} Khurchan', kinds: ['cube', 'scramble'], spice: 3, base: 'khurchan', dry: true },
  { id: 'bhurji', tpl: '{m} Bhurji', kinds: ['scramble'], spice: 2, base: 'bhurji', dry: true },
  { id: 'keema', tpl: '{m} Keema Matar', kinds: ['keema'], spice: 3, base: 'keema' },
  { id: 'kurma', tpl: 'Hotel-Style {m} Kurma', kinds: ['cube'], spice: 2, base: 'kurma', fat: 'oil', south: true },
  { id: 'pepper_fry', tpl: '{m} Pepper Fry', kinds: ['cube', 'fry'], spice: 3, base: 'pepper_fry', dry: true, south: true },
  { id: 'ghee_roast', tpl: '{m} Ghee Roast', kinds: ['cube', 'fry'], spice: 4, base: 'ghee_roast', dry: true, fat: 'ghee', notVegan: true, south: true },
  { id: 'chettinad_semi', tpl: '{m} Chukka', kinds: ['fry'], spice: 4, base: 'chukka', dry: true, south: true },
  { id: 'nawabi', tpl: 'Nawabi {m} Curry', kinds: ['cube', 'kofta'], spice: 1, base: 'nawabi', fat: 'ghee' },
  { id: 'kolhapuri', tpl: '{m} Kolhapuri', kinds: ['cube'], spice: 5, base: 'kolhapuri' },
  { id: 'rara', tpl: 'Rara {m}', kinds: ['keema'], spice: 3, base: 'rara' },
];

function build(ctx) {
  const { main, prep, method } = ctx;
  if (prep.notVegan && ctx.diet === 'vegan') throw new Invalid('prep not vegan');
  if (prep.needsOnion && (ctx.diet === 'jain' || ctx.diet === 'nog')) throw new Invalid('needs onion');
  if (ctx.diet === 'vegan' && main.lines.some((l) => ['paneer', 'curd', 'cream'].includes(l[0]))) throw new Invalid('dairy main');
  C.guardMain(ctx, main.lines.map((l) => l[0]));
  const d = ctx.diet;
  const noOG = d === 'jain' || d === 'nog';
  const r = new Recipe(ctx);
  const mn = main.n;
  const name = prep.tpl.replace('{m}', mn);
  main.lines.forEach(([k, q, u, n]) => r.add(k, q, u, n));
  const mainName = mn.toLowerCase();
  r.pre(C.dietText(r, `${main.prep}.`));
  if (main.fry) {
    r.add('oil', null, null, 'for deep-frying'); r.add('oil', 3, 'tbsp', 'absorbed while frying');
    r.step('Drain the koftas on kitchen paper and keep aside — add them to the gravy only just before serving so they stay soft but intact.');
  }
  if (prep.grill) {
    const y = r.add('hung_curd', 0.5, 'cup');
    r.add('tandoori_masala', 1, 'tbsp');
    r.pre(`Marinate the ${mainName} in the ${y}, tandoori masala, a pinch of salt and 1 tsp oil for 30 minutes. Grill, air fry (200°C, 10 min) or char in a hot pan until lightly blackened at the edges.`);
  }
  const fatKey = prep.fat || 'oil';
  if (method === 'air_fryer' && (main.fry || !main.kinds.includes('fry') && !main.kinds.includes('cube'))) throw new Invalid('air');
  const lowOil = method === 'low_oil';
  const fat = r.add(fatKey, lowOil ? 1 : 3, 'tbsp');
  if (lowOil) r.tip('Low-oil tip: use a heavy non-stick pan and sprinkle water whenever the masala sticks; skip or halve the cream.');
  if (method === 'air_fryer') r.pre(`Toss the ${main.n.toLowerCase()} with ½ tsp oil, salt and a pinch of chilli, and air fry at 200°C for 8–10 minutes until golden at the edges before adding to the masala.`);
  const ip = method === 'instant_pot';
  r.step(`${ip ? 'Set the Instant Pot to Sauté. ' : ''}Heat the ${fat} in a ${prep.dry ? 'wide kadai or tawa' : 'heavy-bottomed pan'}, add ${r.add('cumin', 1, 'tsp')}${prep.dry ? '' : `, ${r.add('bay_leaf', 1, 'pcs')} and ${r.add('green_cardamom', 2, 'pcs')}`} and let them sizzle.`);
  if (d === 'jain') r.add('hing', 0.25, 'tsp');

  const onion = (q, note) => (noOG ? '' : r.add('onion', q, 'pcs', note));
  const gg = () => (d === 'jain' ? (r.add('dry_ginger', 0.5, 'tsp'), '') : d === 'nog' ? r.add('ginger', 1, 'tbsp', 'grated') : r.add('ginger_garlic_paste', 1, 'tbsp'));
  const sauteOnion = (q, how = 'golden brown') => {
    const o = onion(q, 'finely chopped');
    const g = gg();
    if (o) r.step(`Add the chopped onion and sauté until ${how}, then add the ${g} and cook for a minute.`);
    else if (g) r.step(`Add the ${g}${d === 'jain' ? '' : ''} and sauté for 30 seconds.`);
    else r.step('Add a pinch of hing and the dry ginger powder and stir for a few seconds.');
  };
  const powders = (list) => C.list(r.addAll(list));
  const simmer = (mins, water = 1) => {
    r.add('water', water, 'cup');
    if (ip) r.step(`Add the ${mainName} and ${fmtQty(water)} cup water, close the lid (vent Sealing) and pressure cook on High for ${Math.max(1, Math.round(mins / 3))} minutes; quick-release, then switch to Sauté and simmer until thick.`);
    else r.step(`Add the ${mainName} and ${fmtQty(water)} cup hot water. Cover and simmer for ${mins} minutes.`);
  };
  const tomatoCashew = (strain) => {
    r.add('tomato', 4, 'pcs', 'roughly chopped');
    const c = r.add('cashew', 12, 'pcs');
    r.pre(`Simmer the tomatoes and ${c} in ½ cup water for 10 minutes, cool and blend to a smooth purée${strain ? ' (strain it for a silky, restaurant-style finish)' : ''}.`);
  };
  const salt = () => r.add('salt', 1, 'tsp', 'or to taste');
  const cook = main.cook;

  switch (prep.base) {
    case 'makhani':
    case 'butter_masala': {
      tomatoCashew(true);
      if (prep.base === 'butter_masala') sauteOnion(1, 'soft');
      else { const g = gg(); r.step(g ? `Add the ${g} and sauté for 30 seconds.` : 'Stir in the dry ginger powder.'); }
      const p = powders([['kashmiri_chili', 1.5, 'tsp'], ['coriander_powder', 1, 'tsp']]); salt();
      r.step(`Add ${p} and the tomato-cashew purée. Cook on low heat, stirring, until glossy and deep red (8 minutes).`);
      r.add('sugar', 1, 'tsp'); r.add('garam_masala', 0.5, 'tsp');
      simmer(cook, 0.5);
      r.add('kasuri_methi', 1, 'tsp');
      const cr = r.add('cream', 3, 'tbsp');
      r.step(`Add the sugar and garam masala, crush in the kasuri methi and stir in the ${cr}. Switch off the heat.`);
      break;
    }
    case 'kadai': {
      r.add('coriander_powder', 1, 'tbsp', 'or 1 tbsp coriander seeds, coarsely crushed'); r.add('dry_red_chili', 3, 'pcs', 'crushed');
      r.pre('Dry-roast the coriander and dried red chillies for a minute and crush coarsely — this is your kadai masala.');
      sauteOnion(1);
      r.add('tomato', 3, 'pcs', 'finely chopped');
      r.add('capsicum', 1, 'pcs', 'cut into squares');
      const p = powders([['turmeric', 0.25, 'tsp'], ['kashmiri_chili', 1, 'tsp']]); salt();
      r.step(`Add the tomatoes, ${p} and half the kadai masala; cook until the tomatoes break down and oil separates.`);
      r.step(`Toss in the capsicum${noOG ? '' : ' and a handful of onion petals'} and stir-fry on high heat for 2 minutes so they stay crunchy.`);
      simmer(cook, 0.5);
      r.add('garam_masala', 0.5, 'tsp'); r.add('kasuri_methi', 1, 'tsp');
      r.step('Finish with the remaining kadai masala, garam masala and kasuri methi.');
      break;
    }
    case 'do_pyaza': {
      r.add('onion', 2, 'pcs', 'one finely chopped, one cut into petals');
      r.step('Sauté the onion petals in 1 tbsp of the oil until just charred at the edges; remove and keep aside.');
      r.add('ginger_garlic_paste', 1, 'tbsp');
      r.step('In the same pan, sauté the chopped onion until golden brown, then add the ginger-garlic paste.');
      r.add('tomato', 2, 'pcs', 'chopped');
      const p = powders([['turmeric', 0.25, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1.5, 'tsp']]); salt();
      r.step(`Add the tomatoes and ${p}; cook until mushy.`);
      simmer(cook, 0.5);
      r.add('garam_masala', 0.5, 'tsp');
      r.step('Fold in the charred onion petals and garam masala; cook for 2 more minutes.');
      break;
    }
    case 'lababdar':
    case 'handi':
    case 'angara':
    case 'tikka_masala':
    case 'nawabi':
    case 'kolhapuri': {
      tomatoCashew(prep.base === 'nawabi');
      sauteOnion(1);
      const extra = {
        lababdar: [['kashmiri_chili', 1.5, 'tsp'], ['coriander_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']],
        handi: [['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1.5, 'tsp'], ['kitchen_king', 1, 'tsp']],
        angara: [['kashmiri_chili', 2, 'tsp'], ['coriander_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']],
        tikka_masala: [['kashmiri_chili', 1.5, 'tsp'], ['coriander_powder', 1, 'tsp'], ['garam_masala', 0.75, 'tsp']],
        nawabi: [['turmeric', 0.25, 'tsp'], ['cardamom_powder', 0.25, 'tsp'], ['black_pepper', 0.25, 'tsp']],
        kolhapuri: [['kolhapuri_masala', 2, 'tbsp'], ['red_chili_powder', 1, 'tsp']],
      }[prep.base];
      if (prep.base === 'kolhapuri') { r.add('coconut', 0.25, 'cup', 'dry, roasted'); r.add('sesame', 1, 'tbsp', 'roasted'); }
      const p = powders(extra); salt();
      r.step(`Add ${p}${prep.base === 'kolhapuri' ? ', the roasted coconut and sesame (ground to a paste)' : ''} and the tomato-cashew purée; cook until oil separates.`);
      if (prep.base === 'lababdar') { const g = r.add('paneer', 50, 'g', 'grated'); if (g) r.step(`Stir in the grated ${g} to thicken the gravy.`); }
      simmer(cook, 0.75);
      if (prep.base === 'nawabi') { const cr = r.add('cream', 0.25, 'cup'); r.add('kewra', 0.25, 'tsp'); r.add('saffron', 1, 'pinch', 'soaked in 1 tbsp warm milk'); r.step(`Finish with the ${cr}, saffron and a few drops of kewra water.`); }
      else if (prep.base !== 'kolhapuri') { r.add('kasuri_methi', 1, 'tsp'); const cr = r.add('cream', 2, 'tbsp'); r.step(`Crush in the kasuri methi and swirl in the ${cr}.`); }
      if (prep.smoke) {
        r.step(`For the smoky "angara" flavour: place a small steel bowl in the centre of the curry, add a red-hot piece of charcoal, drizzle ½ tsp ${C.dietText(r, 'ghee')} over it and cover tightly for 3 minutes. Remove the bowl before serving.`);
        r.tip('Always light charcoal on an open flame with good ventilation, and never leave it unattended.');
      }
      break;
    }
    case 'shahi': {
      r.add('cashew', 15, 'pcs', 'soaked'); r.add('almond', 8, 'pcs', 'blanched'); r.add('melon_seeds', 1, 'tbsp');
      if (!noOG) r.add('onion', 1, 'pcs', 'boiled');
      r.pre(`Blend the soaked cashews, almonds and melon seeds${noOG ? '' : ' with the boiled onion'} into a smooth white paste.`);
      const g = gg(); if (g) r.step(`Add the ${g} and sauté briefly.`);
      const p = powders([['turmeric', 0.25, 'tsp'], ['cardamom_powder', 0.25, 'tsp'], ['black_pepper', 0.25, 'tsp']]); salt();
      const y = r.add('curd', 0.33, 'cup', 'whisked');
      r.step(`Add the nut paste and ${p}; cook on low heat for 5 minutes without browning. Stir in the ${y} off the heat, then return to low heat.`);
      simmer(cook, 0.75);
      const cr = r.add('cream', 0.25, 'cup'); r.add('saffron', 1, 'pinch'); r.add('sugar', 0.5, 'tsp');
      r.step(`Finish with the ${cr}, saffron and a pinch of sugar for a delicate, royal gravy.`);
      break;
    }
    case 'methi_malai': {
      r.add('methi_leaves', 2, 'cup', 'chopped'); r.add('cashew', 12, 'pcs', 'soaked');
      sauteOnion(1, 'soft but not coloured');
      r.pre('Blend the soaked cashews with ½ cup water to a smooth paste.');
      const p = powders([['turmeric', 0.25, 'tsp'], ['black_pepper', 0.25, 'tsp'], ['garam_masala', 0.25, 'tsp']]); salt();
      r.step(`Add the chopped methi and cook until wilted, then add ${p} and the cashew paste.`);
      r.add('milk', 0.5, 'cup');
      simmer(cook, 0.5);
      const cr = r.add('cream', 0.25, 'cup'); r.add('sugar', 1, 'tsp');
      r.step(`Stir in the ${r.n('milk')}, ${cr} and a teaspoon of sugar to balance the bitterness of the methi.`);
      break;
    }
    case 'palak':
    case 'saag':
    case 'hariyali':
    case 'dhaniya': {
      if (prep.base === 'palak') { r.add('spinach', 500, 'g'); r.pre('Blanch the spinach in boiling water for 2 minutes, plunge into ice water and blend to a smooth purée with 2 green chillies.'); }
      if (prep.base === 'saag') { r.add('mustard_greens', 400, 'g'); r.add('spinach', 150, 'g'); r.add('makki_flour', 1, 'tbsp'); r.pre('Pressure-cook the mustard greens and spinach with a splash of water for 2 whistles, then mash coarsely with the maize flour.'); }
      if (prep.base === 'hariyali') { r.add('coriander_leaves', 1, 'cup'); r.add('mint', 0.5, 'cup'); r.add('spinach', 1, 'cup'); r.pre('Blend the coriander, mint, spinach and 2 green chillies with a little water into a bright green paste.'); }
      if (prep.base === 'dhaniya') { r.add('coriander_leaves', 2, 'cup'); r.add('coconut', 2, 'tbsp'); r.pre('Grind the coriander leaves (with tender stems), coconut and 2 green chillies to a fine paste.'); }
      r.add('green_chili', 2, 'pcs');
      sauteOnion(1);
      r.add('tomato', 1, 'pcs', 'chopped');
      const p = powders([['turmeric', 0.25, 'tsp'], ['coriander_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']]); salt();
      r.step(`Add the tomato and ${p}; cook until soft, then stir in the green purée and cook for 3–4 minutes${prep.base === 'saag' ? ' (saag likes a longer, slower simmer of 10 minutes)' : ' — no longer, or it will lose its colour'}.`);
      simmer(Math.min(cook, 5), 0.5);
      const cr = ctx.diet === 'vegan' && prep.base === 'saag' ? '' : r.add(prep.base === 'saag' ? 'butter' : 'cream', 1, 'tbsp');
      if (cr) r.step(`Finish with a spoon of ${cr}.`);
      break;
    }
    case 'achari': {
      r.add('fennel', 1, 'tsp'); r.add('mustard_seeds', 0.5, 'tsp'); r.add('methi_seeds', 0.25, 'tsp'); r.add('nigella', 0.5, 'tsp');
      r.step('Add the fennel, mustard, fenugreek and nigella seeds to the hot mustard oil — these "achari" pickling spices are the soul of the dish.');
      sauteOnion(1);
      r.add('tomato', 2, 'pcs', 'puréed');
      const p = powders([['turmeric', 0.25, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1, 'tsp'], ['amchur', 1, 'tsp']]); salt();
      const y = r.add('curd', 0.33, 'cup', 'whisked');
      r.step(`Add the tomato purée with ${p}; cook until thick, then lower the heat and stir in the ${y}.`);
      simmer(cook, 0.5);
      break;
    }
    case 'kali_mirch': {
      r.add('black_pepper', 1.5, 'tsp', 'freshly crushed'); r.add('cashew', 15, 'pcs', 'soaked');
      sauteOnion(1, 'soft but not coloured');
      r.pre('Blend the cashews with ½ cup water to a smooth paste.');
      const p = powders([['turmeric', 0.25, 'tsp'], ['garam_masala', 0.25, 'tsp']]); salt();
      const y = r.add('curd', 0.25, 'cup', 'whisked');
      r.step(`Add the cashew paste, ${p} and the ${y}; cook on low heat for 4 minutes, then add the crushed black pepper.`);
      simmer(cook, 0.5);
      const cr = r.add('cream', 2, 'tbsp'); r.step(`Finish with the ${cr}.`);
      break;
    }
    case 'tawa':
    case 'khurchan': {
      sauteOnion(1, 'light golden');
      r.add('tomato', 2, 'pcs', 'finely chopped'); r.add('capsicum', 1, 'pcs', 'thinly sliced');
      const p = powders([['turmeric', 0.25, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['pav_bhaji_masala', 1, 'tsp'], ['amchur', 0.5, 'tsp']]); salt();
      r.step(`Add the tomatoes and ${p}; cook on high heat until thick and jammy. Add the capsicum and stir-fry for 2 minutes.`);
      r.step(`Add the ${mainName} and toss on high heat for ${cook} minutes${prep.base === 'khurchan' ? ', scraping the bits that stick to the pan — that "khurchan" is the flavour' : ''}.`);
      r.add('lemon', 1, 'tbsp'); r.step('Squeeze over lemon juice before serving.');
      break;
    }
    case 'jalfrezi': {
      const o = noOG ? '' : r.add('onion', 1, 'pcs', 'cut into thick slices');
      r.add('capsicum', 1, 'pcs', 'cut into strips'); r.add('carrot', 0.5, 'pcs', 'cut into batons');
      r.add('tomato', 2, 'pcs', 'one puréed, one cut into wedges');
      const g = gg();
      r.step(`Stir-fry the ${C.list([o && 'sliced onion', 'capsicum strips', r.n('carrot') && 'carrot batons'])} on high heat for 2–3 minutes until just tender-crisp; remove and keep aside.${g ? ` Add the ${g} to the pan and sauté briefly.` : ''}`);
      const p = powders([['turmeric', 0.25, 'tsp'], ['kashmiri_chili', 1, 'tsp'], ['coriander_powder', 1, 'tsp'], ['cumin_powder', 0.5, 'tsp']]); salt();
      r.add('vinegar', 1, 'tsp'); r.add('tomato_ketchup', 1, 'tbsp');
      r.step(`Add the tomato purée and ${p}; cook until thick. Stir in the vinegar and ketchup for the signature tangy-sweet Jalfrezi finish.`);
      r.step(`Return the stir-fried vegetables to the pan with the tomato wedges and the ${mainName}; toss on high heat for ${cook} minutes.`);
      break;
    }
    case 'bhurji': {
      sauteOnion(1, 'translucent');
      r.add('tomato', 2, 'pcs', 'finely chopped'); r.add('capsicum', 0.5, 'pcs', 'finely chopped');
      const p = powders([['turmeric', 0.5, 'tsp'], ['red_chili_powder', 0.75, 'tsp'], ['pav_bhaji_masala', 1, 'tsp']]); salt();
      r.step(`Add the tomatoes, capsicum and ${p}; cook until soft.`);
      r.step(`Crumble the ${mainName} into the pan with your fingers and toss for 3–4 minutes until well coated. Do not overcook or it turns rubbery.`);
      break;
    }
    case 'keema':
    case 'rara': {
      r.pre(`Pulse the ${mainName} in a food processor to a coarse mince.`);
      r.add('peas', 0.75, 'cup');
      sauteOnion(2, 'deep golden');
      r.add('tomato', 3, 'pcs', 'puréed');
      const p = powders([['turmeric', 0.25, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1.5, 'tsp'], ['garam_masala', 0.75, 'tsp']]); salt();
      r.step(`Add the tomato purée and ${p}; bhuno until oil separates.`);
      r.step(`Add the minced ${mainName} and peas and cook on medium heat for ${cook + 4} minutes, stirring often.`);
      if (prep.base === 'rara') { r.add('soya_chunks', 0.5, 'cup', 'whole, boiled'); r.add('water', 0.75, 'cup'); r.step('Add the whole soya chunks and ¾ cup water to make a thick "rara" gravy around the mince; simmer 5 minutes.'); }
      break;
    }
    case 'kurma': {
      r.add('coconut', 0.5, 'cup'); r.add('cashew', 8, 'pcs'); r.add('fennel', 1, 'tsp'); r.add('green_chili', 2, 'pcs');
      r.pre('Grind the coconut, cashews, fennel and green chillies with a little water into a fine paste.');
      sauteOnion(1, 'soft');
      r.add('tomato', 1, 'pcs', 'chopped');
      const p = powders([['turmeric', 0.25, 'tsp'], ['coriander_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']]); salt();
      r.add('mint', 2, 'tbsp');
      r.step(`Add the tomato, mint and ${p}; cook until soft, then add the coconut paste.`);
      simmer(cook, 1);
      break;
    }
    case 'pepper_fry':
    case 'ghee_roast':
    case 'chukka': {
      r.add('curry_leaves', 2, 'sprig');
      if (prep.base === 'ghee_roast') {
        r.add('dry_red_chili', 8, 'pcs', 'Byadgi, soaked'); r.add('coriander_powder', 1, 'tbsp'); r.add('tamarind', 1, 'tsp'); r.add('jaggery', 1, 'tsp');
        r.pre('Grind the soaked Byadgi chillies with coriander, tamarind and jaggery to a smooth red paste.');
        if (!noOG) { r.add('garlic', 6, 'pcs'); r.step('Add the garlic to the paste while grinding.'); }
        r.step('Roast the paste in the ghee on low heat for 8–10 minutes until deep red and fragrant.');
      } else {
        sauteOnion(1, 'golden');
        r.add('tomato', 1, 'pcs', 'chopped');
        const p = powders([['turmeric', 0.25, 'tsp'], ['red_chili_powder', 0.5, 'tsp'], ['coriander_powder', 1, 'tsp'], ['fennel_powder', 1, 'tsp']]);
        r.step(`Add the curry leaves, tomato and ${p}; cook until dry.`);
      }
      salt();
      r.add('black_pepper', prep.base === 'pepper_fry' ? 2 : 1, 'tsp', 'freshly crushed');
      r.step(`Add the ${mainName} and toss on high heat for ${cook} minutes until every piece is coated and slightly crisp; finish with the crushed pepper and curry leaves.`);
      break;
    }
    default: throw new Error(`no base ${prep.base}`);
  }
  if (main.fry) r.step('Place the koftas in a serving bowl and pour the hot gravy over them just before serving.');
  const garnish = !r.has('coriander_leaves');
  if (garnish) r.add('coriander_leaves', 2, 'tbsp', 'chopped');
  const s = C.serve(r, prep.south ? ['Malabar Parotta', 'Appam', 'Ghee Rice'] : ['Butter Naan', 'Tandoori Roti', 'Jeera Rice', 'Lachha Paratha'].slice(prep.dry ? 1 : 0));
  r.step(`${garnish ? 'Garnish with coriander. ' : ''}${s.text}`);
  r.tip(`${mn} ${prep.dry ? 'stays best when tossed on high heat at the end' : 'gravy can be made a day ahead; add the main ingredient when reheating'}.`);
  return {
    name,
    english_name: `${mn} in ${prep.id.replace(/_/g, ' ')} style`,
    cuisine: prep.south ? 'South Indian (Restaurant-style)' : 'North Indian (Restaurant-style)',
    zone: prep.south ? 'South' : 'North', state: null,
    course: 'Main Course', category: prep.dry ? 'Semi-dry Curry' : 'Restaurant Curry', main_ingredient: mn,
    prep_time: main.fry ? 30 : prep.grill ? 40 : 15, cook_time: 20 + cook + (main.fry ? 15 : 0),
    difficulty: main.fry || prep.grill || prep.smoke ? 'Hard' : 'Medium', spice_level: prep.spice,
    pairs_with: s.pairs, flavour: { makhani: 'buttery, mildly sweet tomato', shahi: 'rich, nutty and delicate', kadai: 'bold, coarse-spiced', achari: 'tangy pickle-spiced' }[prep.base] || null,
    tags: ['restaurant-style', prep.id, main.key, ...(main.fry ? ['kofta'] : []), ...(prep.dry ? ['semi-dry'] : ['gravy'])],
  };
}

const family = {
  id: 'restaurant_curry',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: (b) => (b.prep.dry ? ['stovetop', 'low_oil', 'air_fryer'] : ['stovetop', 'instant_pot', 'low_oil']),
  *enumerate() {
    for (const main of MAINS) for (const prep of PREPS) {
      if (!prep.kinds.some((k) => main.kinds.includes(k))) continue;
      if (main.fixed && ['palak', 'saag', 'keema', 'rara', 'bhurji'].includes(prep.id)) continue;
      yield { main, prep };
    }
  },
  build,
};

module.exports = [family];
