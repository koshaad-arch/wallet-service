'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');

// ---------------- Lassi / Chaas ----------------
const LASSI = [['sweet', 'Sweet Lassi', [['sugar', 3, 'tbsp']]], ['salted', 'Namkeen Lassi', [['cumin_powder', 0.5, 'tsp'], ['black_salt', 0.25, 'tsp']]], ['mango', 'Mango Lassi', [['mango', 1, 'cup', 'pulp'], ['sugar', 2, 'tbsp']]],
  ['rose', 'Rose Lassi', [['rose_water', 1, 'tsp'], ['sugar', 2, 'tbsp']]], ['strawberry', 'Strawberry Lassi', [['strawberry', 1, 'cup'], ['sugar', 2, 'tbsp']]], ['banana', 'Banana Lassi', [['banana', 2, 'pcs'], ['jaggery', 1, 'tbsp']]],
  ['kesar_pista', 'Kesar Pista Lassi', [['saffron', 1, 'pinch'], ['pistachio', 2, 'tbsp'], ['sugar', 3, 'tbsp']]], ['mint', 'Pudina Lassi', [['mint', 0.25, 'cup'], ['cumin_powder', 0.5, 'tsp']]], ['chikoo', 'Chikoo Lassi', [['chikoo', 2, 'pcs'], ['sugar', 1, 'tbsp']]],
  ['dry_fruit', 'Dry Fruit Lassi', [['dates', 4, 'pcs'], ['almond', 8, 'pcs'], ['cashew', 6, 'pcs']]], ['chocolate', 'Chocolate Lassi', [['cocoa', 2, 'tbsp'], ['sugar', 3, 'tbsp']]], ['papaya', 'Papaya Lassi', [['papaya', 1, 'cup'], ['sugar', 1, 'tbsp']]],
  ['pineapple', 'Pineapple Lassi', [['pineapple', 1, 'cup'], ['sugar', 2, 'tbsp']]], ['dates', 'Khajur Lassi', [['dates', 6, 'pcs']]], ['coconut', 'Tender Coconut Lassi', [['coconut', 0.5, 'cup', 'tender malai'], ['sugar', 1, 'tbsp']]],
  ['punjabi_malai', 'Punjabi Malai Lassi', [['cream', 3, 'tbsp'], ['sugar', 3, 'tbsp']]], ['gulkand', 'Gulkand Lassi', [['rose_water', 0.5, 'tsp'], ['jaggery', 2, 'tbsp', 'or 2 tbsp gulkand']]], ['masala_chaas', 'Masala Chaas', [['cumin_powder', 1, 'tsp'], ['mint', 2, 'tbsp'], ['ginger', 0.5, 'tsp'], ['green_chili', 1, 'pcs'], ['black_salt', 0.25, 'tsp']], 'chaas'],
  ['neer_mor', 'Neer Mor (Spiced Buttermilk)', [['curry_leaves', 1, 'sprig'], ['ginger', 0.5, 'tsp'], ['green_chili', 1, 'pcs'], ['hing', 1, 'pinch']], 'chaas'], ['jeera_chaas', 'Jeera Chaas', [['cumin_powder', 1, 'tsp'], ['black_salt', 0.25, 'tsp']], 'chaas'],
  ['cucumber_chaas', 'Cucumber Chaas', [['cucumber', 0.5, 'pcs', 'grated'], ['mint', 1, 'tbsp'], ['cumin_powder', 0.5, 'tsp']], 'chaas'], ['ajwain_chaas', 'Ajwain Chaas', [['carom', 0.5, 'tsp', 'roasted and crushed'], ['black_salt', 0.25, 'tsp']], 'chaas']];
const lassi = {
  id: 'lassi',
  diets: ['regular', 'vegan'],
  methods: () => ['blender'],
  *enumerate() { for (const l of LASSI) yield { l }; },
  build(ctx) {
    const { l, diet } = ctx;
    if (diet === 'vegan' && l[0] === 'punjabi_malai') throw new Invalid('malai');
    const r = new Recipe(ctx);
    const chaas = l[3] === 'chaas';
    const y = r.add('curd', chaas ? 1 : 2, 'cup', 'chilled');
    r.add('water', chaas ? 3 : 0.5, 'cup', 'chilled'); r.add('ice', 0.5, 'cup');
    if (chaas) r.add('salt', 0.5, 'tsp');
    const fl = r.addAll(l[2]);
    r.step(`Blend the ${y} with ${C.list(fl)}${chaas ? ', salt' : ''} and ${chaas ? '3 cups' : '½ cup'} chilled water until frothy${chaas ? ' — it should be thin and pourable' : ' and smooth'}.`);
    if (l[0] === 'neer_mor') { r.add('mustard_seeds', 0.5, 'tsp'); r.step('Temper mustard seeds and curry leaves in a drop of oil and stir into the buttermilk.'); }
    r.step('Pour over ice into tall glasses and serve immediately.');
    r.tip(chaas ? 'Chaas is a natural digestive — serve it after a heavy lunch.' : 'Use thick, chilled, fresh curd for a creamy lassi.');
    return {
      name: l[1], english_name: `${l[1]} (yoghurt drink)`, cuisine: chaas ? 'Gujarati' : 'Punjabi', zone: chaas ? 'West' : 'North', state: null, course: 'Beverage', category: chaas ? 'Chaas' : 'Lassi', main_ingredient: 'Curd',
      prep_time: 5, cook_time: 0, difficulty: 'Easy', spice_level: chaas ? 2 : 1, servings: 2, pairs_with: [], flavour: 'chilled', tags: ['drink', 'summer', 'cooling', 'no-cook', l[0], chaas ? 'chaas' : 'lassi'],
    };
  },
};

// ---------------- Shakes & smoothies ----------------
const FRUITS = [['mango', 'Mango'], ['banana', 'Banana'], ['chikoo', 'Chikoo'], ['strawberry', 'Strawberry'], ['papaya', 'Papaya'], ['apple', 'Apple'], ['dates', 'Date'], ['pineapple', 'Pineapple'], ['guava', 'Guava'], ['watermelon', 'Watermelon']];
const SHAKE_BASES = [['milkshake', '{f} Milkshake', [['milk', 1.5, 'cup', 'chilled'], ['sugar', 2, 'tbsp']]], ['smoothie', '{f} Oats Smoothie', [['curd', 0.5, 'cup'], ['oats', 3, 'tbsp'], ['milk', 0.75, 'cup']]], ['protein', '{f} Peanut Protein Smoothie', [['milk', 1, 'cup'], ['peanuts', 2, 'tbsp', 'or peanut butter'], ['dates', 2, 'pcs']]], ['coconut', '{f} Coconut Milk Smoothie', [['coconut_milk', 1, 'cup'], ['jaggery', 1, 'tbsp']]], ['dry_fruit', '{f} Dry Fruit Shake', [['milk', 1.5, 'cup'], ['almond', 6, 'pcs'], ['cashew', 6, 'pcs'], ['dates', 2, 'pcs']]]];
const shake = {
  id: 'smoothie',
  diets: ['regular', 'vegan'],
  methods: () => ['blender'],
  *enumerate() { for (const f of FRUITS) for (const b of SHAKE_BASES) { if (f[0] === 'watermelon' && b[0] !== 'coconut') continue; if (f[0] === 'dates' && b[0] === 'dry_fruit') continue; yield { f, b }; } },
  build(ctx) {
    const { f, b } = ctx;
    const r = new Recipe(ctx);
    const name = b[1].replace('{f}', f[1]);
    const fr = r.add(f[0], f[0] === 'dates' ? 8 : f[0] === 'banana' ? 2 : 1, f[0] === 'dates' || f[0] === 'banana' ? 'pcs' : 'cup', 'chopped');
    const base = r.addAll(b[2]);
    r.add('ice', 0.5, 'cup'); r.add('cardamom_powder', 1, 'pinch');
    r.step(`Add the ${fr}, ${C.list(base)} and ice to a blender.`);
    r.step('Blend on high for 45 seconds until completely smooth and frothy. Adjust sweetness and thickness.');
    r.step('Pour into glasses and serve immediately.');
    r.tip('Freeze the fruit in chunks beforehand for a thicker, colder drink without diluting it with ice.');
    return {
      name, english_name: name, cuisine: 'Indian Café', zone: 'Pan-India', state: null, course: 'Beverage', category: b[0] === 'milkshake' ? 'Milkshake' : 'Smoothie', main_ingredient: f[1],
      prep_time: 5, cook_time: 0, difficulty: 'Easy', spice_level: 1, servings: 2, pairs_with: [], flavour: 'fruity, chilled', tags: ['drink', 'breakfast', 'kids', 'no-cook', f[0], b[0]],
    };
  },
};

// ---------------- Coolers & sharbat ----------------
const COOLERS = [['aam_panna', 'Aam Panna', [['raw_mango', 2, 'pcs', 'boiled and pulped'], ['sugar', 0.5, 'cup'], ['cumin_powder', 1, 'tsp'], ['black_salt', 0.5, 'tsp'], ['mint', 2, 'tbsp']]],
  ['jaljeera', 'Jaljeera', [['cumin_powder', 2, 'tsp'], ['mint', 0.5, 'cup'], ['tamarind', 1, 'tbsp'], ['black_salt', 1, 'tsp'], ['lemon', 2, 'tbsp'], ['boondi', 2, 'tbsp']]],
  ['kokum', 'Kokum Sharbat', [['kokum', 12, 'pcs'], ['sugar', 0.5, 'cup'], ['cumin_powder', 0.5, 'tsp']]], ['sol_kadhi', 'Sol Kadhi', [['kokum', 10, 'pcs', 'soaked'], ['coconut_milk', 2, 'cup'], ['green_chili', 1, 'pcs'], ['garlic', 2, 'pcs']], true],
  ['shikanji', 'Shikanji', [['lemon', 4, 'tbsp'], ['sugar', 4, 'tbsp'], ['cumin_powder', 1, 'tsp'], ['black_salt', 0.5, 'tsp']]], ['masala_soda', 'Masala Soda', [['lemon', 3, 'tbsp'], ['sugar', 3, 'tbsp'], ['chaat_masala', 1, 'tsp'], ['soda', 2, 'cup']]],
  ['mint_lemonade', 'Pudina Nimbu Pani', [['lemon', 3, 'tbsp'], ['mint', 0.5, 'cup'], ['sugar', 3, 'tbsp']]], ['sattu', 'Sattu Sharbat', [['besan', 4, 'tbsp', 'roasted chana sattu'], ['lemon', 2, 'tbsp'], ['cumin_powder', 1, 'tsp'], ['black_salt', 0.5, 'tsp']]],
  ['thandai', 'Thandai', [['milk', 3, 'cup'], ['almond', 15, 'pcs'], ['fennel', 1, 'tbsp'], ['melon_seeds', 1, 'tbsp'], ['poppy_seeds', 1, 'tsp'], ['black_pepper', 0.5, 'tsp'], ['sugar', 0.33, 'cup'], ['saffron', 1, 'pinch']]],
  ['rose_sharbat', 'Rose Sharbat', [['rose_water', 2, 'tbsp'], ['sugar', 0.5, 'cup'], ['lemon', 1, 'tbsp']]], ['panakam', 'Panakam', [['jaggery', 0.5, 'cup'], ['dry_ginger', 0.5, 'tsp'], ['cardamom_powder', 0.5, 'tsp'], ['black_pepper', 0.25, 'tsp']]],
  ['watermelon', 'Watermelon Cooler', [['watermelon', 3, 'cup'], ['mint', 2, 'tbsp'], ['lemon', 1, 'tbsp'], ['black_salt', 0.25, 'tsp']]], ['ginger_lemon', 'Adrak Nimbu Sharbat', [['ginger', 2, 'tbsp', 'juice'], ['lemon', 3, 'tbsp'], ['jaggery', 3, 'tbsp']]],
  ['tender_coconut', 'Tender Coconut Cooler', [['coconut', 0.5, 'cup', 'tender coconut malai'], ['lemon', 1, 'tbsp'], ['mint', 1, 'tbsp']]], ['orange', 'Masala Orange Juice', [['orange', 2, 'cup'], ['black_salt', 0.25, 'tsp'], ['cumin_powder', 0.5, 'tsp']]],
  ['bel', 'Bel Sharbat', [['jaggery', 0.33, 'cup'], ['cardamom_powder', 0.25, 'tsp'], ['lemon', 1, 'tbsp', 'or pulp of 1 wood apple']]], ['kanji', 'Kanji (Fermented Carrot Drink)', [['carrot', 3, 'pcs', 'black carrots'], ['beetroot', 1, 'pcs'], ['mustard_seeds', 2, 'tbsp', 'coarsely ground'], ['red_chili_powder', 1, 'tsp']]]];
const cooler = {
  id: 'cooler',
  diets: ['regular', 'nog', 'vegan'],
  methods: (b) => (b.c[0] === 'thandai' ? ['no_cook'] : ['no_cook', 'jaggery']),
  *enumerate() { for (const c of COOLERS) yield { c }; },
  build(ctx) {
    const { c, method, diet } = ctx;
    const r = new Recipe(ctx);
    const lines = method === 'jaggery' ? c[2].map((l) => (l[0] === 'sugar' ? ['jaggery', l[1], l[2], 'grated'] : l)) : c[2];
    if (method === 'jaggery' && !c[2].some((l) => l[0] === 'sugar')) throw new Invalid('no sugar to swap');
    const l = r.addAll(lines);
    r.add('water', 3, 'cup', 'chilled'); r.add('ice', 1, 'cup'); r.add('salt', 1, 'pinch');
    if (c[0] === 'thandai') { r.pre('Soak the almonds, fennel, melon seeds, poppy seeds and pepper for 2 hours; grind to a very fine paste.'); r.step(`Whisk the paste into chilled ${r.n('milk')} with sugar and saffron, strain, and chill for an hour.`); }
    else if (c[0] === 'kanji') { r.step('Combine everything with 6 cups water in a glass jar, cover with muslin and keep in the sun for 3–4 days, stirring daily, until tangy.'); }
    else if (c[0] === 'aam_panna') r.step(`Blend the boiled raw mango pulp with ${C.list(l.slice(1))} and a cup of water; dilute with chilled water to taste.`);
    else r.step(`Mix ${C.list(l)}${method === 'jaggery' ? ' (dissolve the jaggery in a little warm water first)' : ''} with chilled water and stir until dissolved.`);
    r.step('Serve over ice.');
    r.tip('Make a concentrate and refrigerate — dilute with chilled water when needed.');
    return {
      name: c[1], english_name: `${c[1]} (Indian summer cooler)`, cuisine: ['sol_kadhi', 'kokum'].includes(c[0]) ? 'Konkani' : c[0] === 'panakam' ? 'South Indian' : 'North Indian', zone: 'Pan-India', state: null,
      course: 'Beverage', category: 'Sharbat & Cooler', main_ingredient: l[0], prep_time: c[0] === 'thandai' ? 120 : 10, cook_time: c[0] === 'aam_panna' ? 15 : 0, ferment_time: c[0] === 'kanji' ? 4320 : 0,
      difficulty: 'Easy', spice_level: 1, servings: 4, pairs_with: [], flavour: 'refreshing', tags: ['drink', 'summer', 'cooler', c[0], ...(c[0] === 'thandai' ? ['holi'] : [])],
    };
  },
};

// ---------------- Hot drinks ----------------
const HOT = [['masala_chai', 'Masala Chai', [['tea_leaves', 2, 'tsp'], ['ginger', 1, 'inch', 'crushed'], ['green_cardamom', 2, 'pcs'], ['cloves', 2, 'pcs'], ['cinnamon', 1, 'pcs'], ['black_pepper', 2, 'pinch']], 'tea'],
  ['adrak_chai', 'Adrak Chai', [['tea_leaves', 2, 'tsp'], ['ginger', 1, 'inch', 'crushed']], 'tea'], ['elaichi_chai', 'Elaichi Chai', [['tea_leaves', 2, 'tsp'], ['green_cardamom', 3, 'pcs']], 'tea'],
  ['tulsi_chai', 'Tulsi Chai', [['tea_leaves', 2, 'tsp'], ['mint', 2, 'tbsp', 'or 10 tulsi leaves']], 'tea'], ['lemongrass_chai', 'Lemongrass Chai', [['tea_leaves', 2, 'tsp'], ['ginger', 0.5, 'inch']], 'tea'],
  ['gur_chai', 'Gur Wali Chai', [['tea_leaves', 2, 'tsp'], ['jaggery', 2, 'tbsp'], ['ginger', 0.5, 'inch']], 'tea'], ['irani_chai', 'Irani Chai', [['tea_leaves', 3, 'tsp'], ['condensed_milk', 2, 'tbsp']], 'tea'],
  ['kahwa', 'Kashmiri Kahwa', [['tea_leaves', 1, 'tsp', 'green tea'], ['saffron', 1, 'pinch'], ['cinnamon', 1, 'pcs'], ['green_cardamom', 3, 'pcs'], ['almond', 6, 'pcs', 'slivered']], 'kahwa'],
  ['sulaimani', 'Sulaimani Chai', [['tea_leaves', 1.5, 'tsp'], ['lemon', 1, 'tbsp'], ['green_cardamom', 2, 'pcs']], 'kahwa'], ['filter_coffee', 'South Indian Filter Coffee', [['coffee', 3, 'tbsp']], 'coffee'],
  ['jaggery_coffee', 'Karupatti (Jaggery) Coffee', [['coffee', 3, 'tbsp'], ['jaggery', 2, 'tbsp']], 'coffee'], ['haldi_doodh', 'Haldi Doodh (Turmeric Milk)', [['turmeric', 0.5, 'tsp'], ['black_pepper', 1, 'pinch'], ['jaggery', 1, 'tbsp']], 'milk'],
  ['kesar_doodh', 'Kesar Badam Doodh', [['saffron', 1, 'pinch'], ['almond', 10, 'pcs', 'ground'], ['sugar', 2, 'tbsp'], ['cardamom_powder', 0.25, 'tsp']], 'milk'], ['dates_milk', 'Khajur Doodh', [['dates', 6, 'pcs'], ['cardamom_powder', 0.25, 'tsp']], 'milk'],
  ['kadha', 'Ginger-Tulsi Kadha', [['ginger', 1, 'inch'], ['black_pepper', 0.5, 'tsp'], ['cinnamon', 1, 'pcs'], ['cloves', 3, 'pcs'], ['jaggery', 1, 'tbsp'], ['turmeric', 0.25, 'tsp']], 'kahwa'], ['hot_chocolate', 'Desi Hot Chocolate', [['cocoa', 2, 'tbsp'], ['sugar', 2, 'tbsp'], ['cinnamon', 1, 'pcs']], 'milk']];
const hot = {
  id: 'hot_drink',
  diets: ['regular', 'vegan'],
  methods: () => ['stovetop'],
  *enumerate() { for (const h of HOT) yield { h }; },
  build(ctx) {
    const { h, diet } = ctx;
    if (diet === 'vegan' && h[0] === 'irani_chai') throw new Invalid('condensed');
    if (diet === 'vegan' && h[3] === 'kahwa') throw new Invalid('already vegan');
    const r = new Recipe(ctx);
    const l = r.addAll(h[2]);
    const sweet = r.has('sugar') || r.has('jaggery') || r.has('condensed_milk') || r.has('dates');
    if (!sweet) r.add('sugar', 2, 'tsp', 'or to taste');
    if (h[3] === 'tea') {
      r.add('water', 1, 'cup'); r.add('milk', 1, 'cup');
      r.step(`Bring 1 cup water to a boil with the ${C.list(l.slice(1))}; simmer for 2 minutes to infuse.`);
      r.step(`Add the tea leaves and boil for 1 minute, then add the ${r.n('milk')}${sweet ? '' : ' and sugar'}.`);
      r.step('Bring to a rolling boil twice, letting it rise and lowering the heat each time. Strain into cups.');
    } else if (h[3] === 'coffee') {
      r.add('milk', 1.5, 'cup'); r.add('water', 0.5, 'cup', 'boiling');
      r.step('Add the coffee powder to the upper chamber of a filter, press lightly, pour boiling water over and let the decoction drip for 15 minutes.');
      r.step(`Boil the ${r.n('milk')} until frothy. Mix 3 tbsp decoction with sweetener in a tumbler and top with hot milk.`);
      r.step('Pour back and forth between the tumbler and dabarah from a height to make it frothy. Serve hot.');
    } else if (h[3] === 'milk') {
      r.add('milk', 2, 'cup');
      r.step(`Heat the ${r.n('milk')} with ${C.list(l)} and simmer on low heat for 5 minutes, whisking occasionally.`);
      r.step('Pour into mugs and serve hot.');
    } else {
      r.add('water', 2.5, 'cup');
      r.step(`Simmer ${C.list(l)} in 2½ cups water for 5–8 minutes until fragrant and slightly reduced.`);
      r.step('Strain and serve hot.');
    }
    r.tip(h[3] === 'tea' ? 'Crush the ginger and spices just before using for the strongest flavour.' : 'Best served immediately while hot.');
    return {
      name: h[1], english_name: h[1], cuisine: h[3] === 'coffee' ? 'South Indian' : h[0] === 'kahwa' ? 'Kashmiri' : 'North Indian', zone: 'Pan-India', state: null, course: 'Beverage', category: h[3] === 'tea' ? 'Chai' : h[3] === 'coffee' ? 'Coffee' : h[3] === 'milk' ? 'Hot Milk' : 'Kahwa & Kadha',
      main_ingredient: l[0], prep_time: 2, cook_time: h[3] === 'coffee' ? 18 : 8, difficulty: 'Easy', spice_level: 1, servings: 2, pairs_with: ['Biscuits', 'Pakora'], flavour: 'warming', tags: ['drink', 'hot', 'winter', h[0], h[3]],
    };
  },
};

module.exports = [lassi, shake, cooler, hot];
