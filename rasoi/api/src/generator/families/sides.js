'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');

// ---------------- Raita / Pachadi ----------------
const RAITA = [['boondi', 'Boondi', [0.75, 'cup', 'soaked in warm water and squeezed']], ['cucumber', 'Kheera', [1, 'pcs', 'grated']], ['onion', 'Pyaz', [1, 'pcs', 'finely chopped'], true],
  ['tomato', 'Tamatar', [2, 'pcs', 'deseeded and chopped']], ['mint', 'Pudina', [0.5, 'cup', 'ground']], ['beetroot', 'Beetroot', [1, 'pcs', 'grated and steamed']], ['carrot', 'Gajar', [1, 'pcs', 'grated']],
  ['pineapple', 'Pineapple', [1, 'cup', 'finely chopped']], ['pomegranate', 'Anar', [0.75, 'cup']], ['banana', 'Kela', [2, 'pcs', 'sliced']], ['mixed_veg', 'Mix Veg', [1, 'cup', 'finely chopped']],
  ['spinach', 'Palak', [1.5, 'cup', 'blanched and chopped']], ['bottle_gourd', 'Lauki', [1, 'cup', 'grated and boiled']], ['potato', 'Aloo', [2, 'pcs', 'boiled and cubed']], ['sweet_corn', 'Corn', [0.75, 'cup', 'boiled']],
  ['apple', 'Seb', [1, 'pcs', 'chopped']], ['moong_sprouts', 'Sprouts', [0.75, 'cup', 'steamed']], ['cabbage', 'Patta Gobi', [1, 'cup', 'finely shredded']], ['garlic', 'Burani (Garlic)', [4, 'pcs', 'crushed'], true], ['radish', 'Mooli', [1, 'cup', 'grated']],
  ['okra', 'Bhindi', [12, 'pcs', 'sliced and fried crisp']], ['brinjal', 'Baingan', [1, 'pcs', 'roasted and mashed']], ['pumpkin', 'Kaddu', [1, 'cup', 'steamed and mashed']], ['makhana', 'Makhana', [1, 'cup', 'roasted']]];
const RAITA_STYLES = [
  { id: 'north', tpl: '{r} Raita', cuisine: 'North Indian', spice: [['cumin_powder', 1, 'tsp'], ['red_chili_powder', 0.25, 'tsp'], ['black_salt', 0.25, 'tsp']] },
  { id: 'pachadi', tpl: '{r} Pachadi', cuisine: 'South Indian', temper: [['mustard_seeds', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 1, 'pcs'], ['hing', 0.25, 'tsp']], coconut: true },
  { id: 'gujarati', tpl: 'Gujarati {r} Rai Raita', cuisine: 'Gujarati', spice: [['mustard_seeds', 1, 'tsp', 'coarsely crushed (rai kuria)'], ['sugar', 1, 'tsp']] },
  { id: 'koshimbir', tpl: '{r} Dahi Koshimbir', cuisine: 'Maharashtrian', temper: [['mustard_seeds', 0.5, 'tsp'], ['cumin', 0.5, 'tsp'], ['hing', 0.25, 'tsp']], peanut: true },
];
const raita = {
  id: 'raita',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['no_cook'],
  *enumerate() { for (const st of RAITA_STYLES) for (const x of RAITA) { if (st.id !== 'north' && ['boondi', 'garlic', 'potato', 'makhana'].includes(x[0])) continue; yield { st, x }; } },
  build(ctx) {
    const { st, x, diet } = ctx;
    if (x[3] && diet === 'jain') throw new Invalid('og');
    C.guardMain(ctx, [x[0]].filter((k) => !['onion', 'garlic'].includes(k)));
    const r = new Recipe(ctx);
    const local = st.id === 'pachadi' ? { cucumber: 'Vellarikai', beetroot: 'Beetroot', carrot: 'Carrot', tomato: 'Thakkali', pineapple: 'Pineapple', okra: 'Vendakkai', spinach: 'Keerai', bottle_gourd: 'Suraikkai', pumpkin: 'Parangikai', brinjal: 'Kathirikai' }[x[0]] : null;
    const name = st.tpl.replace('{r}', local || x[1]);
    const y = r.add('curd', 2, 'cup', 'chilled and whisked');
    const v = r.add(x[0], ...x[2]);
    r.add('salt', 0.5, 'tsp');
    if (st.coconut) { r.add('coconut', 3, 'tbsp'); r.add('green_chili', 1, 'pcs'); r.pre('Grind the coconut with a green chilli and a splash of curd to a smooth paste.'); }
    if (st.peanut) r.add('peanuts', 2, 'tbsp', 'roasted and crushed');
    r.step(`Whisk the ${y} with salt${st.coconut ? ' and the coconut paste' : ''} until smooth.`);
    r.step(`Fold in the ${v}${st.peanut ? ' and crushed peanuts' : ''}.`);
    if (st.spice) { const sp = r.addAll(st.spice); r.step(`Season with ${C.list(sp)}.`); }
    if (st.temper) { const fat = r.add('oil', 1, 'tsp'); const t = r.addAll(st.temper); r.step(`Heat the ${fat}, add ${C.list(t)} and pour the tempering over the raita.`); }
    if (st.id === 'north') r.add('coriander_leaves', 1, 'tbsp');
    r.step('Chill for 15 minutes and serve cold.');
    r.tip('Add salt just before serving so the vegetables do not turn watery.');
    return {
      name, english_name: `${x[1]} yoghurt side`, cuisine: st.cuisine, zone: st.id === 'pachadi' ? 'South' : st.id === 'north' ? 'North' : 'West', state: null, course: 'Side Dish', category: st.id === 'pachadi' ? 'Pachadi' : 'Raita',
      main_ingredient: x[1], prep_time: 10, cook_time: x[2][2] && /fried|roasted|boiled|steamed/.test(x[2][2]) ? 10 : 0, difficulty: 'Easy', spice_level: 1, pairs_with: ['Biryani', 'Pulao', 'Paratha'],
      flavour: 'cooling', tags: ['raita', 'side-dish', 'cooling', 'summer', x[0], st.id],
    };
  },
};

// ---------------- Chutney ----------------
const CHUTNEYS = [['coconut', 'Coconut', [['coconut', 1, 'cup'], ['chana_tempering', 2, 'tbsp', 'roasted'], ['green_chili', 2, 'pcs'], ['ginger', 0.5, 'inch']]], ['mint_coriander', 'Pudina Dhaniya', [['mint', 1, 'cup'], ['coriander_leaves', 1, 'cup'], ['green_chili', 3, 'pcs'], ['lemon', 1, 'tbsp']]],
  ['tomato', 'Tomato', [['tomato', 4, 'pcs', 'chopped'], ['dry_red_chili', 4, 'pcs'], ['tamarind', 0.5, 'tsp']], true], ['onion', 'Onion', [['onion', 3, 'pcs', 'sliced'], ['dry_red_chili', 5, 'pcs'], ['tamarind', 1, 'tsp']], true, true],
  ['peanut', 'Peanut', [['peanuts', 1, 'cup'], ['dry_red_chili', 3, 'pcs'], ['tamarind', 0.5, 'tsp']]], ['tamarind_date', 'Imli Khajur', [['tamarind', 0.5, 'cup'], ['dates', 1, 'cup'], ['jaggery', 0.5, 'cup'], ['cumin_powder', 1, 'tsp']], true],
  ['garlic', 'Lehsun', [['garlic', 20, 'pcs'], ['kashmiri_chili', 2, 'tbsp']], false, true], ['sesame', 'Ellu (Sesame)', [['sesame', 0.5, 'cup'], ['dry_red_chili', 4, 'pcs'], ['tamarind', 0.5, 'tsp']]],
  ['curry_leaf', 'Karuveppilai', [['curry_leaves', 4, 'sprig'], ['urad_tempering', 2, 'tbsp'], ['dry_red_chili', 3, 'pcs'], ['tamarind', 0.5, 'tsp']]], ['raw_mango', 'Kairi', [['raw_mango', 1, 'pcs', 'peeled and chopped'], ['mint', 0.5, 'cup'], ['jaggery', 2, 'tbsp']]],
  ['ginger', 'Allam Pachadi (Ginger)', [['ginger', 0.5, 'cup', 'chopped'], ['tamarind', 2, 'tbsp'], ['jaggery', 3, 'tbsp'], ['dry_red_chili', 5, 'pcs']], true], ['capsicum', 'Capsicum', [['capsicum', 2, 'pcs', 'chopped'], ['chana_tempering', 2, 'tbsp'], ['tamarind', 0.5, 'tsp']], true],
  ['carrot', 'Carrot', [['carrot', 2, 'pcs', 'chopped'], ['urad_tempering', 1, 'tbsp'], ['dry_red_chili', 3, 'pcs']], true], ['beetroot', 'Beetroot', [['beetroot', 1, 'pcs', 'chopped'], ['chana_tempering', 1, 'tbsp'], ['dry_red_chili', 3, 'pcs']], true],
  ['ridge_gourd', 'Beerakaya Pachadi', [['ridge_gourd', 2, 'cup', 'peels and flesh'], ['dry_red_chili', 4, 'pcs'], ['tamarind', 1, 'tsp']], true], ['coconut_coriander', 'Coconut Coriander', [['coconut', 0.75, 'cup'], ['coriander_leaves', 1, 'cup'], ['green_chili', 2, 'pcs']]],
  ['thecha', 'Hirvi Mirchi Thecha', [['green_chili', 15, 'pcs'], ['garlic', 10, 'pcs'], ['peanuts', 3, 'tbsp']], true, true], ['dry_coconut_garlic', 'Sukha Khobra Lasun', [['desiccated_coconut', 1, 'cup'], ['garlic', 10, 'pcs'], ['kashmiri_chili', 2, 'tbsp']], true, true],
  ['chana_dal', 'Chana Dal', [['chana_tempering', 0.5, 'cup'], ['dry_red_chili', 4, 'pcs'], ['coconut', 0.25, 'cup']], true], ['mint_coconut', 'Pudina Coconut', [['mint', 1, 'cup'], ['coconut', 0.5, 'cup'], ['green_chili', 2, 'pcs']]],
  ['tomato_onion', 'Tomato Onion', [['tomato', 3, 'pcs'], ['onion', 2, 'pcs'], ['dry_red_chili', 5, 'pcs']], true, true], ['apple', 'Apple', [['apple', 2, 'pcs', 'chopped'], ['jaggery', 0.5, 'cup'], ['dry_red_chili', 2, 'pcs']], true],
  ['pineapple', 'Pineapple', [['pineapple', 2, 'cup', 'chopped'], ['sugar', 0.33, 'cup'], ['dry_red_chili', 2, 'pcs']], true], ['gooseberry', 'Amla', [['lemon', 2, 'tbsp', 'or 4 amla, deseeded'], ['green_chili', 2, 'pcs'], ['coriander_leaves', 0.5, 'cup']]]];
const CHUT_STYLES = [{ id: 'south', label: '', temper: true }, { id: 'raw', label: 'No-Cook ', raw: true }];
const chutney = {
  id: 'chutney',
  diets: ['regular', 'jain', 'nog'],
  methods: () => ['no_cook'],
  *enumerate() { for (const c of CHUTNEYS) for (const st of CHUT_STYLES) { if (st.raw && c[3]) continue; yield { c, st }; } },
  build(ctx) {
    const { c, st, diet } = ctx;
    if (c[4] && diet !== 'regular') throw new Invalid('og chutney');
    C.guardMain(ctx, c[2].map((l) => l[0]).filter((k) => !['onion', 'garlic', 'ginger'].includes(k)));
    const r = new Recipe(ctx);
    const name = `${st.label}${c[1]} Chutney`.replace(/Pachadi Chutney|Thecha Chutney/, (m) => m.split(' ')[0]).replace('Sukha Khobra Lasun Chutney', 'Sukha Khobra Lasun Chutney');
    const l = r.addAll(c[2]);
    r.add('salt', 0.75, 'tsp');
    if (c[3]) { r.add('oil', 1, 'tbsp', 'for roasting'); r.step(`Heat the oil and roast/sauté the ${C.list(l)} until ${l.some((x) => /tomato|onion|capsicum|carrot|beetroot|gourd|apple|pineapple/.test(x)) ? 'soft and cooked through' : 'fragrant and golden'}. Cool completely.`); }
    r.step(`Grind the ${c[3] ? 'roasted ingredients' : C.list(l)} with salt and a little water to a ${['thecha', 'dry_coconut_garlic'].includes(c[0]) ? 'coarse texture' : 'smooth paste'}.`);
    if (st.temper && !['tamarind_date', 'mint_coriander', 'dry_coconut_garlic', 'thecha', 'raw_mango'].includes(c[0])) {
      const fat = r.add('oil', 1, 'tsp');
      const t = r.addAll([['mustard_seeds', 0.5, 'tsp'], ['urad_tempering', 0.5, 'tsp'], ['curry_leaves', 1, 'sprig'], ['dry_red_chili', 1, 'pcs'], ['hing', 0.25, 'tsp']]);
      r.step(`Temper with ${fat}, ${C.list(t)} and pour over the chutney.`);
    }
    r.step('Store refrigerated in a clean glass jar.');
    r.tip(c[0] === 'tamarind_date' ? 'Keeps for a month in the fridge.' : 'Best eaten within 2–3 days; coconut chutneys within 24 hours.');
    return {
      name, english_name: `${c[1]} relish`, cuisine: ['thecha', 'dry_coconut_garlic'].includes(c[0]) ? 'Maharashtrian' : ['mint_coriander', 'tamarind_date', 'raw_mango', 'apple', 'pineapple', 'gooseberry'].includes(c[0]) ? 'North Indian' : 'South Indian',
      zone: 'Pan-India', state: null, course: 'Accompaniment', category: 'Chutney', main_ingredient: c[1], prep_time: 10, cook_time: c[3] ? 10 : 0, difficulty: 'Easy',
      spice_level: ['thecha', 'garlic', 'onion'].includes(c[0]) ? 5 : 2, pairs_with: ['Idli', 'Dosa', 'Pakora', 'Sandwich'], flavour: null, tags: ['chutney', 'condiment', 'dip', c[0]],
    };
  },
};

// ---------------- Salads / kosambari ----------------
const SALAD_BASE = [['cucumber', 'Kakdi'], ['carrot', 'Gajar'], ['cabbage', 'Kobi'], ['beetroot', 'Beetroot'], ['moong_sprouts', 'Sprouts'], ['sweet_corn', 'Corn'], ['chickpeas', 'Chana'], ['moong_dal', 'Moong Dal'], ['radish', 'Mooli'], ['black_chana', 'Kala Chana'], ['raw_mango', 'Kairi'], ['pomegranate', 'Anar'], ['quinoa', 'Quinoa'], ['paneer', 'Paneer']];
const SALAD_STYLES = [{ id: 'koshimbir', tpl: '{b} Koshimbir', cuisine: 'Maharashtrian', dress: [['peanuts', 3, 'tbsp', 'crushed'], ['lemon', 1, 'tbsp'], ['sugar', 0.5, 'tsp']], temper: true },
  { id: 'kachumber', tpl: '{b} Kachumber', cuisine: 'North Indian', dress: [['lemon', 2, 'tbsp'], ['chaat_masala', 1, 'tsp'], ['tomato', 1, 'pcs', 'diced']] },
  { id: 'kosambari', tpl: '{b} Kosambari', cuisine: 'Karnataka', dress: [['moong_dal', 0.25, 'cup', 'soaked 2 hours'], ['coconut', 3, 'tbsp'], ['lemon', 1, 'tbsp']], temper: true },
  { id: 'chaat_salad', tpl: '{b} Chaat Salad', cuisine: 'North Indian', dress: [['imli_chutney', 2, 'tbsp'], ['green_chutney', 1, 'tbsp'], ['chaat_masala', 1, 'tsp'], ['sev', 2, 'tbsp']] }];
const salad = {
  id: 'salad',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['no_cook'],
  *enumerate() { for (const st of SALAD_STYLES) for (const b of SALAD_BASE) { if (st.id === 'kosambari' && b[0] === 'moong_dal') continue; yield { st, b }; } },
  build(ctx) {
    const { st, b, diet } = ctx;
    if (diet === 'vegan' && b[0] === 'paneer') throw new Invalid('paneer');
    C.guardMain(ctx, [b[0]]);
    const r = new Recipe(ctx);
    const name = st.tpl.replace('{b}', b[1]);
    const main = r.add(b[0], ['chickpeas', 'black_chana'].includes(b[0]) ? 1 : b[0] === 'paneer' ? 150 : 2, b[0] === 'paneer' ? 'g' : 'cup', ['chickpeas', 'black_chana'].includes(b[0]) ? 'boiled' : b[0] === 'quinoa' ? 'cooked' : b[0] === 'moong_dal' ? 'soaked 2 hours' : 'finely chopped');
    r.addAll([['green_chili', 1, 'pcs', 'finely chopped'], ['coriander_leaves', 3, 'tbsp'], ['salt', 0.5, 'tsp']]);
    if (diet === 'regular') r.add('onion', 1, 'pcs', 'finely chopped');
    const d = r.addAll(st.dress);
    r.step(`In a bowl, combine the ${main}${r.has('onion') ? ', onion' : ''}, green chilli and coriander.`);
    r.step(`Add ${C.list(d)} and salt; toss well.`);
    if (st.temper) { const fat = r.add('oil', 1, 'tsp'); const t = r.addAll([['mustard_seeds', 0.5, 'tsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']]); r.step(`Temper ${C.list(t)} in the ${fat} and pour over the salad.`); }
    r.step('Serve immediately so the vegetables stay crunchy.');
    r.tip('Add salt and lemon just before serving to keep the salad crisp.');
    return {
      name, english_name: `${b[1]} Indian salad`, cuisine: st.cuisine, zone: st.id === 'kosambari' ? 'South' : st.id === 'koshimbir' ? 'West' : 'North', state: null, course: 'Side Dish', category: 'Salad',
      main_ingredient: b[1], prep_time: 15, cook_time: 0, difficulty: 'Easy', spice_level: 1, pairs_with: [], flavour: 'fresh, crunchy', tags: ['salad', 'healthy', 'no-cook', 'side-dish', b[0], st.id],
    };
  },
};

// ---------------- Soups & shorbas ----------------
const SOUP_BASES = [['tomato', 'Tomato', [6, 'pcs']], ['spinach', 'Palak', [400, 'g']], ['mixed_veg', 'Mixed Vegetable', [2, 'cup']], ['masoor_dal', 'Dal', [0.5, 'cup']], ['pumpkin', 'Pumpkin', [500, 'g']], ['carrot', 'Carrot', [4, 'pcs']],
  ['beetroot', 'Beetroot', [2, 'pcs']], ['mushroom', 'Mushroom', [300, 'g']], ['sweet_corn', 'Sweet Corn', [2, 'cup']], ['broccoli', 'Broccoli', [400, 'g']], ['bottle_gourd', 'Lauki', [500, 'g']], ['moringa_leaves', 'Moringa', [2, 'cup']],
  ['cauliflower', 'Cauliflower', [500, 'g']], ['moong_sprouts', 'Sprouts', [1.5, 'cup']], ['peas', 'Green Pea', [2, 'cup']], ['cabbage', 'Cabbage', [3, 'cup']], ['zucchini', 'Zucchini', [2, 'pcs']], ['sweet_potato', 'Sweet Potato', [2, 'pcs']], ['toor_dal', 'Mulligatawny', [0.5, 'cup']], ['raw_banana', 'Raw Banana', [2, 'pcs']]];
const SOUP_STYLES = [
  { id: 'shorba', tpl: '{b} Shorba', cuisine: 'North Indian', whole: [['cumin', 1, 'tsp'], ['bay_leaf', 1, 'pcs'], ['cinnamon', 1, 'pcs']], spice: [['black_pepper', 0.5, 'tsp'], ['garam_masala', 0.25, 'tsp']], fat: 'ghee', strain: true },
  { id: 'creamy', tpl: 'Cream of {b} Soup', cuisine: 'Indo-Continental', whole: [['bay_leaf', 1, 'pcs']], spice: [['black_pepper', 0.75, 'tsp']], fat: 'butter', cream: true },
  { id: 'clear', tpl: 'Clear {b} Soup', cuisine: 'Indo-Chinese', whole: [], spice: [['black_pepper', 0.5, 'tsp'], ['soy_sauce', 1, 'tsp']], fat: 'oil', clear: true },
  { id: 'south', tpl: '{b} Milagu Soup', cuisine: 'South Indian', whole: [['cumin', 1, 'tsp'], ['curry_leaves', 1, 'sprig']], spice: [['black_pepper', 1, 'tsp', 'crushed'], ['turmeric', 0.25, 'tsp']], fat: 'ghee' },
  { id: 'coconut', tpl: 'Coconut {b} Soup', cuisine: 'Kerala', whole: [['curry_leaves', 1, 'sprig']], spice: [['black_pepper', 0.5, 'tsp'], ['lemon', 1, 'tbsp']], fat: 'coconut_oil', coconut: true },
];
const soup = {
  id: 'soup',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['stovetop', 'instant_pot'],
  *enumerate() { for (const st of SOUP_STYLES) for (const b of SOUP_BASES) { if (b[0] === 'toor_dal' && st.id !== 'shorba') continue; if (st.clear && ['masoor_dal', 'pumpkin', 'sweet_potato', 'raw_banana', 'beetroot'].includes(b[0])) continue; yield { st, b }; } },
  build(ctx) {
    const { st, b, method } = ctx;
    C.guardMain(ctx, [b[0]]);
    const r = new Recipe(ctx);
    const name = b[0] === 'toor_dal' ? 'Vegetarian Mulligatawny Soup' : st.tpl.replace('{b}', b[1]);
    const main = r.add(b[0], ...b[1 + 1]);
    const fat = r.add(st.fat, 1, 'tbsp');
    const w = r.addAll(st.whole);
    r.step(`Heat the ${fat}${w.length ? ` and add ${C.list(w)}` : ''}.`);
    const a = C.aromatics(r, st.clear ? 'garlic_only' : 'onion_ginger_garlic'.replace('_ginger_garlic', '_only')); if (a) r.step(a);
    if (ctx.diet !== 'jain') r.add('ginger', 1, 'tsp', 'grated');
    r.add('water', 4, 'cup', 'or vegetable stock'); r.add('salt', 1, 'tsp');
    if (st.clear) r.step(`Add the ${main} (finely chopped), 4 cups stock and salt; simmer for 8 minutes until just tender.`);
    else if (method === 'instant_pot') r.step(`Add the ${main}, 4 cups water and salt. Pressure cook on High for ${['masoor_dal', 'toor_dal'].includes(b[0]) ? 10 : 5} minutes; quick-release.`);
    else r.step(`Add the ${main}, 4 cups water and salt; cover and simmer for ${['masoor_dal', 'toor_dal'].includes(b[0]) ? 25 : 15} minutes until very soft.`);
    if (!st.clear) r.step(`Blend until smooth${st.strain ? ' and strain through a sieve for a silky shorba' : ''}. Return to the pot.`);
    if (st.coconut) { r.add('coconut_milk', 1, 'cup'); r.step('Stir in the coconut milk and heat gently.'); }
    if (st.cream) { const cr = r.add('cream', 3, 'tbsp'); r.step(`Stir in the ${cr} and simmer for 2 minutes.`); }
    if (b[0] === 'toor_dal') { r.add('apple', 0.5, 'pcs', 'grated'); r.add('coconut_milk', 0.5, 'cup'); r.add('sambar_powder', 1, 'tsp'); r.step('Add the grated apple, coconut milk and a little curry powder for the classic Anglo-Indian flavour.'); }
    const sp = r.addAll(st.spice);
    r.step(`Season with ${C.list(sp)}, adjust the consistency and serve piping hot.`);
    r.tip('A squeeze of lemon just before serving brightens any soup.');
    return {
      name, english_name: `${b[1]} soup`, cuisine: st.cuisine, zone: st.id === 'south' || st.coconut ? 'South' : 'Pan-India', state: null, course: 'Soup', category: st.id === 'shorba' ? 'Shorba' : 'Soup',
      main_ingredient: b[1], prep_time: 10, cook_time: method === 'instant_pot' ? 15 : 25, difficulty: 'Easy', spice_level: st.id === 'south' ? 3 : 1, pairs_with: ['Toasted Bread', 'Toasted Bread'],
      flavour: 'warming', tags: ['soup', 'healthy', 'winter', 'light-dinner', b[0], st.id],
    };
  },
};

// ---------------- Pickles ----------------
const PICKLE = [['raw_mango', 'Aam Ka Achaar'], ['lemon', 'Nimbu Ka Achaar'], ['carrot', 'Gajar Ka Achaar'], ['mixed_veg', 'Mixed Vegetable Achaar'], ['green_chili', 'Hari Mirch Ka Achaar'], ['ginger', 'Adrak Ka Achaar'], ['garlic', 'Lehsun Ka Achaar'], ['cauliflower', 'Gobi Ka Achaar'], ['radish', 'Mooli Ka Achaar'], ['bitter_gourd', 'Karela Achaar']];
const PICKLE_STYLES = [{ id: 'punjabi', label: 'Punjabi ', oil: 'mustard_oil', spices: [['fennel', 2, 'tbsp', 'coarse'], ['mustard_seeds', 2, 'tbsp', 'split'], ['methi_seeds', 1, 'tbsp'], ['nigella', 1, 'tsp'], ['red_chili_powder', 2, 'tbsp']] },
  { id: 'andhra', label: 'Andhra-Style ', oil: 'sesame_oil', spices: [['mustard_seeds', 3, 'tbsp', 'powdered'], ['red_chili_powder', 3, 'tbsp'], ['methi_seeds', 1, 'tsp', 'powdered']] },
  { id: 'gujarati', label: 'Gujarati Khatta-Meetha ', oil: 'groundnut_oil', spices: [['jaggery', 0.5, 'cup'], ['red_chili_powder', 1, 'tbsp'], ['methi_seeds', 1, 'tsp', 'split']] },
  { id: 'instant', label: 'Instant ', oil: 'oil', spices: [['red_chili_powder', 1, 'tbsp'], ['mustard_seeds', 1, 'tbsp', 'split'], ['methi_seeds', 0.5, 'tsp']] }];
const pickle = {
  id: 'pickle',
  diets: ['regular', 'jain'],
  methods: () => ['no_cook'],
  *enumerate() { for (const p of PICKLE) for (const st of PICKLE_STYLES) yield { p, st }; },
  build(ctx) {
    const { p, st } = ctx;
    C.guardMain(ctx, [p[0]]);
    const r = new Recipe(ctx);
    const name = `${st.label}${p[1]}`;
    const main = r.add(p[0], p[0] === 'lemon' ? 10 : 500, p[0] === 'lemon' ? 'pcs' : 'g', 'washed, dried completely and cut');
    r.add('salt', 3, 'tbsp'); r.add('turmeric', 1, 'tsp'); r.add('hing', 0.5, 'tsp');
    const sp = r.addAll(st.spices);
    const oil = r.add(st.oil, 0.5, 'cup');
    r.step(`Make sure the ${main} and all utensils are completely dry — any moisture spoils pickles. Toss with salt and turmeric and rest for ${st.id === 'instant' ? '1 hour' : '1 day'}.`);
    r.step(`${st.oil === 'mustard_oil' ? 'Heat the mustard oil until it smokes, then cool to room temperature' : `Warm the ${oil} and cool`}. Dry-roast the whole spices lightly and grind coarsely.`);
    r.step(`Mix the ${main} with ${C.list(sp)}, hing and the cooled oil.`);
    r.step(st.id === 'instant' ? 'Refrigerate and use within 2 weeks.' : 'Fill into a sterilised glass jar, ensure oil covers the top, and mature in sunlight for 5–7 days, shaking daily.');
    r.tip('Always use a dry spoon; keep a layer of oil above the pickle to preserve it.');
    return {
      name, english_name: `${st.label}${p[1].replace(/ Ka| Ki/, '')} pickle`, cuisine: st.id === 'andhra' ? 'Andhra' : st.id === 'gujarati' ? 'Gujarati' : 'Punjabi', zone: 'Pan-India', state: null, course: 'Accompaniment', category: 'Pickle',
      main_ingredient: p[1].split(' ')[0], prep_time: 30, cook_time: 5, difficulty: 'Medium', spice_level: 4, pairs_with: ['Paratha', 'Dal Rice'], flavour: 'tangy, spicy', tags: ['pickle', 'achaar', 'condiment', 'make-ahead', p[0], st.id],
    };
  },
};

module.exports = [raita, chutney, salad, soup, pickle];
