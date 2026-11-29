'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');

// ---------------- Chaat ----------------
const CHAATS = [
  ['pani_puri', 'Pani Puri', [['pani_puri_shells', 30, 'pcs'], ['potato', 2, 'pcs', 'boiled and mashed'], ['chickpeas', 0.5, 'cup', 'boiled']], 'Fill each puri with the potato-chana filling and dunk in the spiced pani.', ['potato']],
  ['bhel', 'Bhel Puri', [['puffed_rice', 3, 'cup'], ['sev', 0.5, 'cup'], ['papdi', 6, 'pcs', 'crushed'], ['potato', 1, 'pcs', 'boiled and diced'], ['tomato', 1, 'pcs', 'chopped']], 'Toss everything together with the chutneys and serve within a minute so it stays crisp.', ['potato']],
  ['sev_puri', 'Sev Puri', [['papdi', 24, 'pcs'], ['potato', 2, 'pcs', 'boiled and diced'], ['sev', 1, 'cup'], ['raw_mango', 0.25, 'cup', 'finely chopped']], 'Arrange papdis on a plate, top with potato, chutneys, raw mango and a heap of sev.', ['potato']],
  ['dahi_puri', 'Dahi Puri', [['pani_puri_shells', 24, 'pcs'], ['potato', 1, 'pcs', 'boiled'], ['curd', 1.5, 'cup', 'sweetened'], ['sev', 0.5, 'cup']], 'Crack each puri, fill with potato, spoon over sweet curd and chutneys and finish with sev.', ['potato'], true],
  ['papdi', 'Papdi Chaat', [['papdi', 24, 'pcs'], ['potato', 2, 'pcs', 'boiled'], ['chickpeas', 0.5, 'cup', 'boiled'], ['curd', 1.5, 'cup', 'whisked with sugar'], ['pomegranate', 3, 'tbsp']], 'Layer papdi, potato and chickpeas; drench with sweet curd and chutneys and sprinkle pomegranate.', ['potato'], true],
  ['aloo_tikki', 'Aloo Tikki Chaat', [['potato', 4, 'pcs', 'boiled, mashed and made into crisp tikkis'], ['chickpeas', 0.75, 'cup', 'cooked as chole'], ['curd', 1, 'cup']], 'Place two crisp tikkis on a plate, top with chole, curd, chutneys and spices.', ['potato'], true],
  ['ragda', 'Ragda Pattice', [['white_peas', 1, 'cup', 'cooked into ragda'], ['potato', 4, 'pcs', 'made into pattice']], 'Pour hot ragda over crisp potato pattice and top with chutneys and sev.', ['potato']],
  ['samosa_chaat', 'Samosa Chaat', [['chickpeas', 1, 'cup', 'cooked as chole'], ['curd', 1, 'cup']], 'Crush two samosas on a plate, pour chole over and top with curd and chutneys.', [], true],
  ['raj_kachori', 'Raj Kachori', [['maida', 1, 'cup', 'for large kachori shells'], ['moong_sprouts', 0.5, 'cup'], ['potato', 1, 'pcs'], ['curd', 1, 'cup'], ['pomegranate', 2, 'tbsp']], 'Crack the large crisp shell, stuff with sprouts, potato and bhalla, and top with curd and chutneys.', ['potato'], true],
  ['palak_patta', 'Palak Patta Chaat', [['spinach', 16, 'pcs', 'large leaves, besan-fried'], ['curd', 1, 'cup'], ['pomegranate', 2, 'tbsp']], 'Arrange the crisp fried spinach leaves and top with curd, chutneys and pomegranate.', [], true],
  ['corn', 'Corn Chaat', [['sweet_corn', 2, 'cup', 'boiled'], ['tomato', 1, 'pcs'], ['butter', 1, 'tbsp']], 'Toss hot buttered corn with tomato, lemon and spices.', []],
  ['sprouts', 'Sprouts Chaat', [['moong_sprouts', 2, 'cup', 'lightly steamed'], ['tomato', 1, 'pcs'], ['pomegranate', 2, 'tbsp']], 'Toss the sprouts with vegetables, lemon and chaat masala.', []],
  ['fruit', 'Fruit Chaat', [['apple', 1, 'pcs'], ['banana', 1, 'pcs'], ['papaya', 1, 'cup'], ['pomegranate', 0.5, 'cup'], ['guava', 1, 'pcs']], 'Toss the chopped fruit with chaat masala, black salt and lemon.', []],
  ['sweet_potato', 'Shakarkandi Chaat', [['sweet_potato', 3, 'pcs', 'roasted and cubed']], 'Toss the roasted sweet potato with lemon, chaat masala and green chutney.', ['sweet_potato']],
  ['chana', 'Chana Chaat', [['chickpeas', 1.5, 'cup', 'boiled'], ['tomato', 1, 'pcs'], ['cucumber', 0.5, 'pcs']], 'Toss the chickpeas with vegetables, chutneys and spices.', []],
  ['matar', 'Matar Chaat (Matra)', [['white_peas', 1.5, 'cup', 'cooked soft'], ['tomato', 1, 'pcs']], 'Ladle the hot spiced peas into bowls and top with ginger, lemon and chutneys.', []],
  ['basket', 'Katori Chaat', [['maida', 1, 'cup', 'for fried katoris'], ['potato', 1, 'pcs'], ['moong_sprouts', 0.5, 'cup'], ['curd', 1, 'cup']], 'Fill crisp fried katoris with potato, sprouts, curd and chutneys.', ['potato'], true],
  ['jhal_muri', 'Jhal Muri', [['puffed_rice', 3, 'cup'], ['peanuts', 3, 'tbsp'], ['cucumber', 0.5, 'pcs'], ['mustard_oil', 1, 'tbsp'], ['potato', 1, 'pcs', 'boiled']], 'Toss the puffed rice with mustard oil, vegetables, peanuts and spices — Kolkata style.', ['potato']],
  ['dahi_bhalla_chaat', 'Dahi Papdi Bhalla', [['urad_dal', 0.5, 'cup', 'made into bhallas'], ['papdi', 12, 'pcs'], ['curd', 1.5, 'cup']], 'Arrange soaked bhallas and papdi, cover with curd and chutneys.', [], true],
  ['tokri', 'Aloo Tokri Chaat', [['potato', 3, 'pcs', 'grated, fried as nests'], ['chickpeas', 0.5, 'cup'], ['curd', 1, 'cup']], 'Fill the crisp potato baskets with chickpeas, curd and chutneys.', ['potato'], true],
  ['banana', 'Kele Ki Chaat', [['raw_banana', 2, 'pcs', 'boiled and cubed']], 'Toss the banana cubes with lemon, chaat masala and green chilli — a fasting favourite.', []],
  ['moong_dal', 'Moong Dal Chaat', [['moong_dal', 1, 'cup', 'soaked and lightly fried']], 'Toss the crisp moong dal with chopped vegetables and spices.', []],
];
const chaat = {
  id: 'chaat',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['no_cook'],
  *enumerate() { for (const c of CHAATS) yield { c }; },
  build(ctx) {
    const { c, diet } = ctx;
    if (diet === 'jain' && c[4].length) throw new Invalid('root');
    const r = new Recipe(ctx);
    const main = r.addAll(c[2]);
    r.addAll([['green_chutney', 3, 'tbsp'], ['imli_chutney', 4, 'tbsp'], ['chaat_masala', 1, 'tsp'], ['cumin_powder', 1, 'tsp'], ['red_chili_powder', 0.5, 'tsp'], ['black_salt', 0.5, 'tsp'], ['coriander_leaves', 3, 'tbsp']]);
    if (diet === 'regular' && !['fruit', 'banana'].includes(c[0])) r.add('onion', 1, 'pcs', 'finely chopped');
    if (c[0] === 'pani_puri') { r.add('mint', 1, 'cup'); r.add('tamarind', 1, 'tbsp'); r.add('water', 4, 'cup', 'chilled'); r.pre('For the pani: blend mint, coriander, green chillies, ginger and tamarind with 4 cups chilled water, black salt, cumin and chaat masala. Chill for an hour.'); }
    if (r.has('curd')) r.pre(`Whisk the ${r.n('curd')} with a little sugar and salt until smooth; chill.`);
    r.step(`Prepare the components: ${C.list(main)}.`);
    r.step(c[3]);
    r.step(`Garnish with coriander${r.has('onion') ? ', chopped onion' : ''}, chaat masala and roasted cumin. Serve immediately.`);
    r.tip('Assemble chaat just before eating so the crisp elements stay crunchy.');
    return {
      name: c[1], english_name: `${c[1]} (Indian street-food chaat)`, cuisine: c[0] === 'jhal_muri' ? 'Bengali' : ['bhel', 'sev_puri', 'ragda', 'dahi_puri'].includes(c[0]) ? 'Mumbai Street Food' : 'Delhi Street Food',
      zone: c[0] === 'jhal_muri' ? 'East' : ['bhel', 'sev_puri', 'ragda', 'dahi_puri'].includes(c[0]) ? 'West' : 'North', state: null, course: 'Snack', category: 'Chaat', main_ingredient: main[0],
      prep_time: 20, cook_time: ['palak_patta', 'aloo_tikki', 'raj_kachori', 'basket', 'tokri', 'ragda', 'dahi_bhalla_chaat'].includes(c[0]) ? 30 : 0, difficulty: ['raj_kachori', 'basket', 'tokri'].includes(c[0]) ? 'Hard' : 'Easy',
      spice_level: 3, pairs_with: [], flavour: 'tangy, sweet and spicy', tags: ['chaat', 'street-food', 'snack', 'party', c[0], ...(['banana', 'sweet_potato', 'fruit'].includes(c[0]) ? ['vrat'] : [])],
    };
  },
};

// ---------------- Mumbai street mains ----------------
const STREET = [
  ['pav_bhaji', 'Pav Bhaji', [['mixed_veg', 2, 'cup', 'cauliflower, peas, carrot'], ['potato', 3, 'pcs', 'boiled'], ['tomato', 4, 'pcs', 'chopped'], ['capsicum', 1, 'pcs', 'chopped'], ['pav_bhaji_masala', 2.5, 'tbsp'], ['butter', 4, 'tbsp'], ['pav', 8, 'pcs']], 'Cook capsicum and tomatoes in butter until mushy, add the boiled vegetables and pav bhaji masala, and mash everything together on the tawa with a masher, adding water, until smooth. Toast the slit pav in butter and a pinch of masala.', ['potato']],
  ['cheese_pav_bhaji', 'Cheese Pav Bhaji', [['mixed_veg', 2, 'cup'], ['potato', 3, 'pcs', 'boiled'], ['tomato', 4, 'pcs'], ['pav_bhaji_masala', 2.5, 'tbsp'], ['butter', 4, 'tbsp'], ['cheese', 1, 'cup', 'grated'], ['pav', 8, 'pcs']], 'Make the bhaji as usual, then pile grated cheese over each serving while piping hot.', ['potato']],
  ['khada_pav_bhaji', 'Khada Pav Bhaji', [['mixed_veg', 2, 'cup', 'diced, not mashed'], ['potato', 2, 'pcs', 'diced'], ['tomato', 4, 'pcs'], ['pav_bhaji_masala', 2.5, 'tbsp'], ['butter', 3, 'tbsp'], ['pav', 8, 'pcs']], 'Cook the diced vegetables in the masala without mashing so the pieces stay whole ("khada").', ['potato']],
  ['jain_pav_bhaji', 'Raw Banana Pav Bhaji', [['raw_banana', 3, 'pcs', 'boiled'], ['mixed_veg', 0, 'cup'], ['cauliflower', 1, 'cup'], ['peas', 1, 'cup'], ['tomato', 4, 'pcs'], ['capsicum', 1, 'pcs'], ['pav_bhaji_masala', 2.5, 'tbsp'], ['butter', 4, 'tbsp'], ['pav', 8, 'pcs']], 'Cook tomatoes and capsicum in butter, add the boiled raw banana, cauliflower and peas and mash with pav bhaji masala into a thick bhaji.', []],
  ['vada_pav', 'Vada Pav', [['potato', 4, 'pcs', 'boiled'], ['besan', 1, 'cup'], ['pav', 8, 'pcs'], ['green_chutney', 4, 'tbsp'], ['garlic', 8, 'pcs', 'for the dry chutney']], 'Shape the tempered potato filling into balls, dip in besan batter and deep-fry. Slit the pav, spread green chutney and dry chutney, and sandwich a hot vada inside.', ['potato']],
  ['dabeli', 'Kutchi Dabeli', [['potato', 3, 'pcs', 'boiled and mashed'], ['pav', 8, 'pcs'], ['peanuts', 0.33, 'cup', 'masala-coated'], ['pomegranate', 0.33, 'cup'], ['sev', 0.5, 'cup'], ['imli_chutney', 4, 'tbsp']], 'Cook the mashed potato with dabeli masala and tamarind chutney. Stuff into buttered pav with masala peanuts, pomegranate and sev; toast on the tawa.', ['potato']],
  ['misal_pav', 'Puneri Misal Pav', [['matki_sprouts', 2, 'cup'], ['goda_masala', 2, 'tsp'], ['coconut', 0.25, 'cup', 'dry, roasted'], ['sev', 1, 'cup', 'farsan'], ['pav', 8, 'pcs']], 'Cook the sprouts into a thick usal, make a spicy tarri (gravy) separately, and serve topped with farsan and lemon with pav.', []],
  ['kanda_bhaji_pav', 'Bhaji Pav', [['onion', 2, 'pcs'], ['besan', 1, 'cup'], ['pav', 8, 'pcs'], ['green_chutney', 3, 'tbsp']], 'Fry crisp onion bhajis and stuff them into pav slathered with chutney.', [], true],
  ['masala_pav', 'Masala Pav', [['tomato', 3, 'pcs'], ['capsicum', 1, 'pcs'], ['pav_bhaji_masala', 1.5, 'tbsp'], ['butter', 3, 'tbsp'], ['pav', 8, 'pcs']], 'Cook a thick tomato-capsicum masala in butter, slit the pav, and toast it in the masala until coated.', []],
  ['samosa_pav', 'Samosa Pav', [['potato', 3, 'pcs', 'boiled, for samosas'], ['maida', 1, 'cup'], ['pav', 8, 'pcs'], ['green_chutney', 3, 'tbsp']], 'Sandwich a hot samosa in pav with green and sweet chutney.', ['potato']],
  ['ragda_pav', 'Ragda Pav', [['white_peas', 1, 'cup', 'cooked into ragda'], ['pav', 8, 'pcs'], ['imli_chutney', 3, 'tbsp']], 'Serve hot ragda topped with chutneys and sev, with buttered pav.', []],
  ['usal_pav', 'Usal Pav', [['white_peas', 1.5, 'cup', 'soaked and boiled'], ['goda_masala', 2, 'tsp'], ['pav', 8, 'pcs']], 'Simmer the peas in a spicy goda-masala gravy and serve with pav and farsan.', []],
];
const streetMain = {
  id: 'mumbai_street',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: (b) => (['pav_bhaji', 'cheese_pav_bhaji', 'jain_pav_bhaji', 'misal_pav', 'ragda_pav', 'usal_pav'].includes(b.s[0]) ? ['tawa', 'instant_pot', 'pressure_cooker'] : ['tawa']),
  *enumerate() { for (const s of STREET) yield { s }; },
  build(ctx) {
    const { s, method, diet } = ctx;
    if (s[5] && diet !== 'regular' && diet !== 'vegan') throw new Invalid('onion');
    if (diet === 'jain' && s[4].length) throw new Invalid('root');
    if (diet === 'vegan') throw new Invalid('pav contains dairy');
    if (method !== 'tawa' && s[0] === 'masala_pav') throw new Invalid('n/a');
    const r = new Recipe(ctx);
    const l = r.addAll(s[2].filter((x) => x[1] > 0));
    if (diet === 'regular') r.add('onion', 2, 'pcs', 'finely chopped');
    if (diet === 'regular') r.add('ginger_garlic_paste', 1, 'tbsp'); else if (diet === 'nog') r.add('ginger', 1, 'tsp', 'grated');
    r.addAll([['turmeric', 0.5, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['salt', 1.5, 'tsp'], ['lemon', 1, 'pcs', 'cut into wedges'], ['coriander_leaves', 0.25, 'cup']]);
    if (method === 'instant_pot') r.step('Pressure cook the vegetables (or soaked legumes) with a little water on High for 5 minutes (legumes 15); quick-release.');
    else if (method === 'pressure_cooker') r.step('Pressure-cook the vegetables (or soaked legumes) with a little water for 3 whistles (legumes 5–6).');
    else r.step(`Prepare the base: ${C.list(l.slice(0, 3))}.`);
    if (diet === 'regular') r.step('On a large tawa or kadai, sauté the chopped onion in butter or oil until soft, then add the ginger-garlic paste.');
    else if (diet === 'nog') r.step('On a large tawa or kadai, warm a little butter or oil and add the grated ginger.');
    else r.step('On a large tawa or kadai, warm a little butter or oil with a pinch of hing.');
    r.step(s[3]);
    r.step(`Serve hot with lemon wedges, coriander${diet === 'regular' ? ' and chopped onion' : ''}.`);
    r.tip('A heavy iron tawa and generous butter are what give street-style flavour.');
    return {
      name: s[1], english_name: `${s[1]} (Mumbai street food)`, cuisine: s[0] === 'dabeli' ? 'Kutchi' : 'Mumbai Street Food', zone: 'West', state: 'Maharashtra', course: 'Main Course', category: 'Street Food',
      main_ingredient: l[0], prep_time: 20, cook_time: method === 'tawa' ? 35 : 25, difficulty: 'Medium', spice_level: s[0] === 'misal_pav' ? 5 : 3, pairs_with: ['Masala Chaas'], flavour: 'buttery, spicy',
      tags: ['street-food', 'mumbai', 'pav', s[0], 'party'],
    };
  },
};

// ---------------- Sandwiches & rolls ----------------
const SANDWICH_FILL = [['bombay', 'Bombay Veg', [['cucumber', 0.5, 'pcs', 'sliced'], ['tomato', 1, 'pcs', 'sliced'], ['potato', 1, 'pcs', 'boiled and sliced'], ['beetroot', 0.5, 'pcs', 'boiled and sliced'], ['green_chutney', 3, 'tbsp']], ['potato', 'beetroot']],
  ['aloo_masala', 'Aloo Masala', [['potato', 2, 'pcs', 'spiced mashed potato']], ['potato']], ['paneer_tikka', 'Paneer Tikka', [['paneer', 150, 'g', 'tikka-marinated and grilled'], ['capsicum', 0.5, 'pcs']], []],
  ['corn_cheese', 'Corn Cheese', [['sweet_corn', 0.75, 'cup'], ['cheese', 0.5, 'cup'], ['capsicum', 0.25, 'pcs']], []], ['cheese_chutney', 'Cheese Chutney', [['cheese', 0.5, 'cup'], ['green_chutney', 3, 'tbsp']], []],
  ['mushroom', 'Mushroom Masala', [['mushroom', 200, 'g', 'sautéed']], ['mushroom']], ['coleslaw', 'Coleslaw', [['cabbage', 1, 'cup', 'shredded'], ['carrot', 0.5, 'pcs', 'shredded'], ['hung_curd', 0.25, 'cup']], ['carrot']],
  ['spinach_corn', 'Spinach Corn', [['spinach', 1, 'cup', 'sautéed'], ['sweet_corn', 0.5, 'cup'], ['cheese', 0.25, 'cup']], []], ['paneer_bhurji', 'Paneer Bhurji', [['paneer', 150, 'g', 'bhurji']], []],
  ['chana', 'Masala Chana', [['chickpeas', 0.75, 'cup', 'boiled and spiced']], []], ['sprouts', 'Sprouts', [['moong_sprouts', 0.75, 'cup'], ['tomato', 1, 'pcs']], []], ['tandoori_veg', 'Tandoori Veg', [['mixed_veg', 1, 'cup', 'tandoori-marinated and grilled']], ['mixed_veg']],
  ['schezwan', 'Schezwan Veg', [['cabbage', 0.75, 'cup'], ['capsicum', 0.5, 'pcs'], ['schezwan_sauce', 2, 'tbsp']], []], ['tofu', 'Tofu Tikka', [['tofu', 150, 'g', 'tikka-marinated']], []], ['chocolate', 'Chocolate', [['cocoa', 2, 'tbsp', 'or grated chocolate'], ['butter', 1, 'tbsp']], []]];
const BREADS = [['bread', 'White Bread'], ['bread', 'Brown Bread'], ['bread', 'Multigrain'], ['pav', 'Pav']];
const sandwich = {
  id: 'sandwich',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['tawa', 'no_cook', 'air_fryer'],
  *enumerate() { for (const f of SANDWICH_FILL) for (const b of BREADS) { if (b[0] === 'pav' && ['chocolate', 'coleslaw', 'bombay'].includes(f[0])) continue; yield { f, b }; } },
  build(ctx) {
    const { f, b, method, diet } = ctx;
    if (diet === 'jain' && (f[3].length || f[0] === 'schezwan')) throw new Invalid('root');
    if (diet === 'vegan' && (b[0] === 'pav' || f[2].some(([k]) => ['paneer', 'cheese', 'hung_curd', 'butter'].includes(k)))) throw new Invalid('dairy');
    if (method === 'no_cook' && ['paneer_bhurji', 'mushroom', 'chocolate'].includes(f[0])) throw new Invalid('needs cooking');
    const r = new Recipe(ctx);
    const word = method === 'no_cook' ? 'Sandwich' : method === 'air_fryer' ? 'Toast Sandwich' : 'Grilled Sandwich';
    const name = b[0] === 'pav' ? `${f[1]} Pav Sandwich` : `${f[1]} ${b[1] === 'White Bread' ? '' : `${b[1]} `}${word}`.replace(/\s{2,}/g, ' ');
    r.add(b[0], b[0] === 'pav' ? 4 : 8, 'pcs', b[0] === 'bread' && b[1] !== 'White Bread' ? `${b[1].toLowerCase()} slices` : undefined);
    const fl = r.addAll(f[2]);
    const fat = r.add(diet === 'vegan' ? 'vegan_butter' : 'butter', 2, 'tbsp', 'softened');
    if (f[0] !== 'chocolate') { r.add('chaat_masala', 1, 'tsp'); r.add('salt', 0.25, 'tsp'); if (!r.has('green_chutney')) r.add('green_chutney', 2, 'tbsp'); }
    if (diet === 'regular' && !['chocolate', 'cheese_chutney'].includes(f[0])) r.add('onion', 0.5, 'pcs', 'thinly sliced');
    r.step(`Spread ${fat} and green chutney on the ${b[0] === 'pav' ? 'slit pav' : 'bread slices'}.`.replace(' and green chutney', f[0] === 'chocolate' ? '' : ' and green chutney'));
    r.step(`Layer the ${C.list(fl)}${r.has('onion') ? ' and onion' : ''} on half the slices${f[0] !== 'chocolate' ? ', sprinkling chaat masala and salt between layers' : ''}. Close with the remaining slices.`);
    if (method === 'tawa') r.step(`Toast in a sandwich griller or on a tawa with ${fat}, pressing down, until golden and crisp on both sides.`);
    else if (method === 'air_fryer') r.step('Brush the outside with butter and air fry at 180°C for 6–8 minutes, flipping halfway.');
    r.step('Cut diagonally and serve with ketchup and chutney.');
    r.tip('Pat wet vegetables like tomato and cucumber dry so the bread does not turn soggy.');
    return {
      name, english_name: name, cuisine: 'Mumbai Street Food', zone: 'West', state: null, course: 'Snack', category: 'Sandwich', main_ingredient: f[1], prep_time: 15, cook_time: method === 'no_cook' ? 0 : 8,
      difficulty: 'Easy', spice_level: 2, pairs_with: ['Masala Chai', 'Cold Coffee'], flavour: null, tags: ['sandwich', 'snack', 'lunchbox', 'kids', 'quick', f[0], ...(method === 'no_cook' ? ['no-cook'] : [])],
    };
  },
};

const ROLL_FILL = [['paneer', 'Paneer Tikka', [['paneer', 200, 'g', 'tikka-marinated']]], ['aloo', 'Aloo', [['potato', 3, 'pcs', 'spiced']]], ['soya', 'Soya', [['soya_chunks', 1, 'cup']]], ['mushroom', 'Mushroom', [['mushroom', 250, 'g']]],
  ['mixed_veg', 'Veg', [['mixed_veg', 2, 'cup']]], ['chana', 'Chole', [['chickpeas', 1, 'cup', 'cooked']]], ['rajma', 'Rajma', [['rajma', 1, 'cup', 'cooked']]], ['tofu', 'Tofu', [['tofu', 250, 'g']]], ['gobi', 'Gobi Manchurian', [['cauliflower', 2, 'cup']]], ['kathal', 'Kathal', [['raw_jackfruit', 2, 'cup', 'cooked']]]];
const WRAPS = [['maida', 'Kathi Roll', 'maida paratha'], ['wheat_flour', 'Frankie', 'wheat roti'], ['ragi_flour', 'Millet Wrap', 'ragi-wheat roti']];
const SAUCES = [['mint', 'with Mint Mayo', [['hung_curd', 0.33, 'cup'], ['mint', 0.25, 'cup']]], ['schezwan', 'Schezwan', [['schezwan_sauce', 3, 'tbsp']]], ['tandoori', 'Tandoori', [['tandoori_masala', 1, 'tsp'], ['hung_curd', 0.25, 'cup']]]];
const rolls = {
  id: 'roll',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['tawa'],
  *enumerate() { for (const f of ROLL_FILL) for (const w of WRAPS) for (const s of SAUCES) yield { f, w, s }; },
  build(ctx) {
    const { f, w, s, diet } = ctx;
    if (diet === 'jain' && (['aloo', 'mushroom'].includes(f[0]) || s[0] === 'schezwan')) throw new Invalid('root');
    if (diet === 'vegan' && (f[0] === 'paneer')) throw new Invalid('paneer');
    const r = new Recipe(ctx);
    const name = s[0] === 'mint' ? `${f[1]} ${w[1]} ${s[1]}` : `${s[1]} ${f[1]} ${w[1]}`;
    r.add(w[0], 1.5, 'cup'); r.add('salt', 0.5, 'tsp');
    r.pre(`Knead the flour with salt, 1 tbsp oil and water into a soft dough; rest 20 minutes. Roll thin and half-cook on a tawa to make ${w[2]}s.`);
    const fl = r.addAll(f[2]);
    r.addAll([['capsicum', 1, 'pcs', 'sliced'], ['pav_bhaji_masala', 1, 'tsp'], ['chaat_masala', 1, 'tsp'], ['lemon', 1, 'tbsp']]);
    if (diet === 'regular' || diet === 'vegan') r.add('onion', 1, 'pcs', 'sliced, soaked in vinegar');
    const sc = r.addAll(s[2]);
    r.step(`Cook the ${C.list(fl)} with capsicum and the spices in a hot pan until well coated and slightly charred.`);
    r.step(`Prepare the sauce by mixing ${C.list(sc)}.`);
    r.step(`Finish each ${w[2]} on the tawa with a little oil until crisp in spots. Spread the sauce, add a line of filling${r.has('onion') ? ', pickled onion' : ''}, sprinkle chaat masala and lemon, and roll up tightly.`);
    r.step('Wrap the bottom half in butter paper and serve hot.');
    r.tip('Pickled onions (soaked in vinegar and chilli) are the classic Kolkata kathi roll touch.');
    return {
      name, english_name: `${f[1]} wrap`, cuisine: w[1] === 'Kathi Roll' ? 'Kolkata Street Food' : 'Mumbai Street Food', zone: w[1] === 'Kathi Roll' ? 'East' : 'West', state: null, course: 'Snack', category: 'Roll & Wrap',
      main_ingredient: f[1], prep_time: 25, cook_time: 20, difficulty: 'Medium', spice_level: s[0] === 'schezwan' ? 4 : 2, pairs_with: [], flavour: null, tags: ['roll', 'wrap', 'street-food', 'lunchbox', f[0], s[0]],
    };
  },
};

// ---------------- Indo-Chinese ----------------
const IC_MAINS = [['cauliflower', 'Gobi', [400, 'g', 'florets']], ['mixed_veg', 'Veg', [2, 'cup', 'grated cabbage, carrot, beans']], ['paneer', 'Paneer', [250, 'g', 'cubes']], ['mushroom', 'Mushroom', [250, 'g', 'halved']], ['baby_corn', 'Baby Corn', [200, 'g', 'halved']],
  ['soya_chunks', 'Soya', [1.5, 'cup', 'boiled and squeezed']], ['tofu', 'Tofu', [300, 'g', 'cubes']], ['potato', 'Potato', [3, 'pcs', 'cut into fingers']], ['lotus_stem', 'Lotus Stem', [250, 'g', 'thinly sliced']], ['sweet_corn', 'Corn', [1.5, 'cup']], ['cabbage', 'Cabbage', [3, 'cup', 'grated']], ['broccoli', 'Broccoli', [300, 'g', 'florets']]];
const IC_PREPS = [['manchurian', '{m} Manchurian'], ['chilli', 'Chilli {m}'], ['schezwan', 'Schezwan {m}'], ['salt_pepper', 'Salt and Pepper {m}'], ['crispy', 'Crispy {m}'], ['hot_garlic', 'Hot Garlic {m}', true], ['honey_chilli', 'Honey Chilli {m}'], ['dragon', 'Dragon {m}'], ['kung_pao', 'Kung Pao {m}'], ['sixty_five', '{m} 65']];
const indoChinese = {
  id: 'indo_chinese',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['deep_fried', 'air_fryer'],
  *enumerate() {
    for (const m of IC_MAINS) for (const p of IC_PREPS) for (const style of ['dry', 'gravy']) {
      if (['salt_pepper', 'crispy', 'sixty_five', 'dragon'].includes(p[0]) && style === 'gravy') continue;
      if (['mixed_veg', 'cabbage'].includes(m[0]) && !['manchurian'].includes(p[0])) continue;
      if (m[0] === 'sweet_corn' && !['crispy', 'salt_pepper', 'chilli'].includes(p[0])) continue;
      yield { m, p, style };
    }
  },
  build(ctx) {
    const { m, p, style, method, diet } = ctx;
    if (p[2] && (diet === 'jain' || diet === 'nog')) throw new Invalid('garlic');
    if (diet === 'vegan' && m[0] === 'paneer') throw new Invalid('paneer');
    if (diet === 'vegan' && p[0] === 'honey_chilli') { /* honey replaced by sugar */ }
    C.guardMain(ctx, [m[0]]);
    const r = new Recipe(ctx);
    const base = p[1].replace('{m}', m[1]);
    const name = p[0] === 'sixty_five' || ['salt_pepper', 'crispy', 'dragon'].includes(p[0]) ? base : `${base} ${style === 'dry' ? 'Dry' : 'Gravy'}`;
    const main = r.add(m[0], ...m[2]);
    const balls = ['mixed_veg', 'cabbage'].includes(m[0]);
    r.addAll([['cornflour', 4, 'tbsp'], ['maida', 3, 'tbsp'], ['salt', 0.75, 'tsp'], ['black_pepper', 0.5, 'tsp']]);
    if (p[0] === 'sixty_five') { r.add('kashmiri_chili', 2, 'tsp'); r.add('curd', 2, 'tbsp'); r.add('curry_leaves', 2, 'sprig'); }
    r.pre(balls ? `Squeeze the grated ${main} well, mix with cornflour, maida, salt and pepper and shape into small balls.` : `Toss the ${main} with cornflour, maida, salt, pepper${p[0] === 'sixty_five' ? ', Kashmiri chilli, curd and curry leaves' : ''} and a splash of water to coat thinly.`);
    if (method === 'deep_fried') { r.add('oil', null, null, 'for deep-frying'); r.add('oil', 3, 'tbsp', 'absorbed while frying'); r.step(`Deep-fry the ${balls ? 'balls' : main} in hot oil until crisp and golden; drain.`); }
    else { r.add('oil', 1, 'tbsp', 'for spraying'); r.step(`Spray the coated ${balls ? 'balls' : main} with oil and air fry at 200°C for 12–15 minutes, shaking halfway, until crisp.`); }
    const noOG = diet === 'jain' || diet === 'nog';
    const fat = r.add('oil', 2, 'tbsp');
    const aroms = [];
    if (!noOG) { aroms.push(r.add('garlic', p[2] ? 12 : 6, 'pcs', 'finely chopped')); r.add('spring_onion', 0.5, 'cup', 'whites and greens separated'); aroms.push('spring onion whites'); }
    aroms.push(diet === 'jain' ? r.add('dry_ginger', 0.25, 'tsp') : r.add('ginger', 1, 'tbsp', 'finely chopped'));
    aroms.push(r.add('green_chili', 3, 'pcs', 'slit'));
    r.step(`Heat the ${fat} in a wok on the highest heat and stir-fry ${C.list(aroms)} for 30 seconds.`);
    r.add('capsicum', 1, 'pcs', 'cubed'); if (!noOG) r.add('onion', 1, 'pcs', 'cubed');
    r.step(`Add the capsicum${noOG ? '' : ' and onion cubes'} and toss for a minute — keep them crunchy.`);
    const sauces = [r.add('soy_sauce', 1.5, 'tbsp'), r.add('vinegar', 1, 'tsp')];
    if (p[0] === 'schezwan' || p[0] === 'dragon') sauces.push(noOG ? r.add('dry_red_chili', 6, 'pcs', 'soaked and ground with ginger') : r.add('schezwan_sauce', 3, 'tbsp'));
    else if (['chilli', 'manchurian', 'hot_garlic', 'kung_pao'].includes(p[0])) sauces.push(noOG ? r.add('kashmiri_chili', 1, 'tsp') : r.add('chili_sauce', 1.5, 'tbsp'));
    if (p[0] === 'honey_chilli') sauces.push(r.add('sugar', 2, 'tbsp', 'or honey'));
    if (p[0] === 'kung_pao') { r.add('peanuts', 3, 'tbsp', 'roasted'); r.add('dry_red_chili', 4, 'pcs'); }
    if (p[0] === 'dragon') r.add('cashew', 10, 'pcs', 'fried');
    r.add('tomato_ketchup', 1, 'tbsp');
    r.step(`Add ${C.list(sauces)} and ketchup and toss for 30 seconds.`);
    if (style === 'gravy') { r.add('water', 1.5, 'cup'); r.step('Pour in 1½ cups water, bring to a boil and thicken with 1 tbsp cornflour mixed in ¼ cup water until glossy.'); }
    else r.step('Sprinkle 2 tbsp water mixed with 1 tsp cornflour to make the sauce cling.');
    r.step(`Add the fried ${balls ? 'balls' : main}${p[0] === 'kung_pao' ? ', roasted peanuts and dried chillies' : p[0] === 'dragon' ? ' and fried cashews' : ''} and toss quickly on high heat. ${noOG ? 'Garnish with chopped coriander' : 'Garnish with spring onion greens'} and serve immediately.`);
    if (noOG) r.add('coriander_leaves', 2, 'tbsp');
    r.tip('Toss the fried pieces into the sauce only at the last moment so they stay crisp.');
    const s = C.serve(r, style === 'gravy' ? ['Veg Fried Rice', 'Hakka Noodles'] : ['as a starter']);
    return {
      name, english_name: `${base} (Indo-Chinese)`, cuisine: 'Indo-Chinese', zone: 'Pan-India', state: null, course: style === 'gravy' ? 'Main Course' : 'Starter', category: 'Indo-Chinese',
      main_ingredient: m[1], prep_time: 20, cook_time: 20, difficulty: 'Medium', spice_level: ['schezwan', 'dragon', 'hot_garlic', 'sixty_five'].includes(p[0]) ? 4 : 3, pairs_with: s.pairs, flavour: 'saucy, wok-tossed',
      tags: ['indo-chinese', 'party', 'restaurant-style', m[0], p[0], style],
    };
  },
};

const NOODLE_TYPES = [['hakka', 'Hakka Noodles'], ['schezwan', 'Schezwan Noodles'], ['chilli_garlic', 'Chilli Garlic Noodles', true], ['singapore', 'Singapore Noodles'], ['burnt_garlic', 'Burnt Garlic Noodles', true], ['triple', 'Triple Schezwan Noodles']];
const FR_TYPES = [['veg', 'Veg Fried Rice'], ['schezwan', 'Schezwan Fried Rice'], ['burnt_garlic', 'Burnt Garlic Fried Rice', true], ['manchurian', 'Manchurian Fried Rice'], ['triple', 'Triple Schezwan Rice'], ['singapore', 'Singapore Fried Rice']];
const NOODLE_PROT = [[null, ''], ['paneer', 'Paneer '], ['mushroom', 'Mushroom '], ['tofu', 'Tofu '], ['sweet_corn', 'Corn ']];
const NOODLE_BASES = [['noodles', ''], ['wheat', 'Whole Wheat '], ['millet', 'Millet '], ['rice_noodles', 'Rice ']];
const FR_GRAINS = [['basmati_rice', ''], ['brown_rice', 'Brown Rice '], ['foxtail_millet', 'Millet '], ['quinoa', 'Quinoa ']];
const wok = {
  id: 'noodles_fried_rice',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['stovetop'],
  *enumerate() {
    for (const t of NOODLE_TYPES) for (const pr of NOODLE_PROT) for (const b of NOODLE_BASES) yield { kind: 'noodle', t, pr, b };
    for (const t of FR_TYPES) for (const pr of NOODLE_PROT) for (const b of FR_GRAINS) yield { kind: 'rice', t, pr, b };
  },
  build(ctx) {
    const { kind, t, pr, b, diet } = ctx;
    if (t[2] && (diet === 'jain' || diet === 'nog')) throw new Invalid('garlic');
    if (diet === 'vegan' && pr[0] === 'paneer') throw new Invalid('paneer');
    if (pr[0]) C.guardMain(ctx, [pr[0]]);
    const r = new Recipe(ctx);
    const noodle = kind === 'noodle';
    let name = noodle ? `${pr[1]}${b[1]}${t[1]}` : `${pr[1]}${t[1].replace('Fried Rice', `${b[1]}Fried Rice`).replace('Rice', b[1] && !t[1].includes('Fried') ? `${b[1]}Rice` : 'Rice')}`;
    name = name.replace(/\s{2,}/g, ' ').replace('Brown Rice Fried Rice', 'Brown Fried Rice').replace('Quinoa Fried Rice', 'Quinoa Fried "Rice"').trim();
    if (noodle) r.add('noodles', 2, 'pcs', b[0] === 'wheat' ? 'whole wheat noodles' : b[0] === 'millet' ? 'millet noodles' : b[0] === 'rice_noodles' ? 'flat rice noodles' : 'hakka noodles');
    else r.add(b[0], 1.5, 'cup', 'cooked a day ahead and chilled');
    noodle ? r.pre('Boil the noodles in salted water until just al dente, drain, rinse in cold water and toss with 1 tsp oil.') : r.pre(`Cook the ${r.n(b[0])} until just done, spread out and chill (ideally overnight) so the grains stay separate.`);
    const veg = r.addAll([['cabbage', 1, 'cup', 'shredded'], ['carrot', 1, 'pcs', 'julienned'], ['capsicum', 1, 'pcs', 'julienned'], ['french_beans', 0.33, 'cup', 'finely sliced']]);
    let prot = '';
    if (pr[0]) prot = r.add(pr[0], pr[0] === 'sweet_corn' ? 0.75 : 200, pr[0] === 'sweet_corn' ? 'cup' : 'g', pr[0] === 'sweet_corn' ? undefined : 'cubed and pan-seared');
    const noOG = diet === 'jain' || diet === 'nog';
    const fat = r.add(diet === 'vegan' ? 'sesame_oil' : 'oil', 3, 'tbsp');
    const ar = [];
    if (!noOG) { ar.push(r.add('garlic', t[2] ? 15 : 6, 'pcs', 'finely chopped')); r.add('spring_onion', 0.5, 'cup'); }
    if (diet !== 'jain') ar.push(r.add('ginger', 1, 'tsp', 'finely chopped'));
    if (t[0] === 'burnt_garlic') r.step(`Fry half the chopped garlic in 1 tbsp oil until deep golden and crisp; drain and keep aside — this is the "burnt garlic".`);
    r.step(`Heat the ${fat} in a wok until smoking${ar.length ? ` and toss in ${C.list(ar)}` : ''}${diet === 'jain' ? ' with a pinch of hing' : ''}.`);
    r.step(`Add the ${C.list(veg)}${prot ? ` and ${prot}` : ''} and stir-fry on the highest heat for 2 minutes.`);
    const sauces = [r.add('soy_sauce', 2, 'tbsp'), r.add('vinegar', 1, 'tsp'), r.add('black_pepper', 0.5, 'tsp')];
    if (['schezwan', 'triple'].includes(t[0])) sauces.push(noOG ? r.add('dry_red_chili', 6, 'pcs', 'soaked and ground') : r.add('schezwan_sauce', 3, 'tbsp'));
    if (t[0] === 'chilli_garlic') sauces.push(r.add('dry_red_chili', 4, 'pcs', 'crushed'));
    if (t[0] === 'singapore') sauces.push(r.add('turmeric', 0.25, 'tsp'), r.add('kashmiri_chili', 1, 'tsp'));
    r.add('salt', 0.5, 'tsp');
    r.step(`Add the ${noodle ? 'noodles' : 'chilled rice'} with ${C.list(sauces)} and salt; toss with two spatulas on high heat for 2–3 minutes.`);
    if (t[0] === 'manchurian') r.step('Serve topped with veg manchurian balls in gravy.');
    if (t[0] === 'triple') r.step('Serve with crispy fried noodles on top and schezwan gravy on the side.');
    r.step(`${noOG ? 'Garnish with coriander' : 'Finish with spring onion greens'}${t[0] === 'burnt_garlic' ? ' and the crisp burnt garlic' : ''}; serve hot.`);
    if (noOG) r.add('coriander_leaves', 2, 'tbsp');
    r.tip(noodle ? 'Do not overcook the noodles — they finish cooking in the wok.' : 'Cold, day-old rice is the secret to non-sticky fried rice.');
    const s = C.serve(r, ['Veg Manchurian Gravy', 'Chilli Paneer Gravy']);
    return {
      name, english_name: `${name} (Indo-Chinese)`, cuisine: 'Indo-Chinese', zone: 'Pan-India', state: null, course: 'Main Course', category: noodle ? 'Noodles' : 'Fried Rice', main_ingredient: noodle ? 'Noodles' : 'Rice',
      prep_time: 15, cook_time: 15, difficulty: 'Easy', spice_level: ['schezwan', 'triple', 'chilli_garlic'].includes(t[0]) ? 4 : 2, pairs_with: s.pairs, flavour: 'smoky wok-tossed',
      tags: ['indo-chinese', noodle ? 'noodles' : 'fried-rice', 'quick', 'one-pot', t[0], ...(pr[0] ? [pr[0]] : []), ...(b[0].includes('millet') || b[0] === 'millet' ? ['millet'] : [])],
    };
  },
};

// ---------------- Vrat / Upvas specials ----------------
const VRAT = [
  ['sabudana_khichdi', 'Sabudana Khichdi', [['sabudana', 1, 'cup', 'soaked 6 hours'], ['potato', 1, 'pcs', 'boiled and cubed'], ['peanuts', 0.5, 'cup', 'roasted and crushed'], ['green_chili', 2, 'pcs'], ['cumin', 1, 'tsp']], 'Sauté cumin and chillies in ghee, add the potato, then the soaked sabudana, crushed peanuts and rock salt; cook on low heat until the pearls turn translucent.', 'Breakfast'],
  ['sabudana_thalipeeth', 'Sabudana Thalipeeth', [['sabudana', 1, 'cup', 'soaked'], ['potato', 2, 'pcs', 'boiled'], ['rajgira_flour', 0.25, 'cup'], ['peanuts', 0.33, 'cup', 'crushed']], 'Knead everything into a dough, pat into thin rounds on a greased sheet and cook on a tawa with ghee until crisp.', 'Breakfast'],
  ['kuttu_paratha', 'Kuttu Paratha', [['kuttu_flour', 1.5, 'cup'], ['potato', 2, 'pcs', 'boiled and mashed']], 'Bind the buckwheat flour with mashed potato and rock salt, roll between plastic sheets and cook on a tawa with ghee.', 'Breakfast'],
  ['kuttu_pakora', 'Kuttu Pakora', [['kuttu_flour', 1, 'cup'], ['potato', 2, 'pcs', 'thinly sliced']], 'Dip the potato slices in a thick kuttu batter seasoned with rock salt and chilli and deep-fry until crisp.', 'Snack'],
  ['kuttu_chilla', 'Kuttu Chilla', [['kuttu_flour', 1, 'cup'], ['green_chili', 2, 'pcs'], ['coriander_leaves', 2, 'tbsp']], 'Make a pourable batter with buckwheat flour, water, rock salt and chillies; cook thin chillas on a greased tawa.', 'Breakfast'],
  ['rajgira_thalipeeth', 'Rajgira Thalipeeth', [['rajgira_flour', 1.5, 'cup'], ['potato', 1, 'pcs', 'boiled'], ['peanuts', 0.25, 'cup', 'crushed']], 'Knead the amaranth flour with potato, peanuts and rock salt, pat into rounds and cook with ghee.', 'Breakfast'],
  ['samak_khichdi', 'Samak Rice Khichdi', [['samak_rice', 1, 'cup'], ['potato', 1, 'pcs', 'cubed'], ['peanuts', 0.33, 'cup'], ['cumin', 1, 'tsp']], 'Temper cumin in ghee, add potato, rinsed samak rice and 3 cups water with rock salt; cook until soft.', 'Main Course'],
  ['samak_dosa', 'Samak Rice Dosa', [['samak_rice', 1, 'cup', 'soaked 3 hours'], ['sabudana', 0.25, 'cup', 'soaked']], 'Grind soaked samak rice and sabudana to a smooth batter with rock salt; make thin dosas on a hot tawa.', 'Breakfast'],
  ['vrat_aloo', 'Vrat Wale Aloo', [['potato', 4, 'pcs', 'boiled and cubed'], ['cumin', 1, 'tsp'], ['green_chili', 2, 'pcs'], ['tomato', 1, 'pcs']], 'Temper cumin and chillies in ghee, add the potatoes, tomato and rock salt and cook until lightly crisp.', 'Main Course'],
  ['vrat_aloo_tamatar', 'Vrat Aloo Tamatar Rasedar', [['potato', 3, 'pcs', 'boiled'], ['tomato', 3, 'pcs', 'puréed'], ['cumin', 1, 'tsp']], 'Cook the tomato purée with cumin and rock salt, add crushed boiled potatoes and water and simmer to a thin gravy.', 'Main Course'],
  ['singhara_halwa', 'Singhare Ka Halwa', [['singhara_flour', 0.5, 'cup'], ['sugar', 0.5, 'cup'], ['ghee', 4, 'tbsp']], 'Roast the flour in ghee until golden, add hot water and sugar, and stir until thick.', 'Dessert'],
  ['makhana_kheer', 'Vrat Makhana Kheer', [['makhana', 1.5, 'cup', 'roasted and crushed'], ['milk', 1, 'l'], ['sugar', 0.33, 'cup']], 'Simmer crushed makhana in milk until thick, sweeten and flavour with cardamom.', 'Dessert'],
  ['sweet_potato_tikki', 'Shakarkandi Vrat Tikki', [['sweet_potato', 3, 'pcs', 'boiled and mashed'], ['kuttu_flour', 3, 'tbsp']], 'Shape the mashed sweet potato with kuttu flour and rock salt into tikkis and shallow-fry in ghee.', 'Snack'],
  ['sabudana_vada_vrat', 'Sabudana Appe', [['sabudana', 1, 'cup', 'soaked'], ['potato', 2, 'pcs', 'boiled'], ['peanuts', 0.5, 'cup', 'crushed']], 'Shape the sabudana-potato mixture into balls and cook in a greased appe pan until golden.', 'Snack'],
  ['vrat_dhokla', 'Samak Rice Dhokla', [['samak_rice', 1, 'cup', 'coarsely ground'], ['curd', 0.5, 'cup']], 'Mix the ground samak rice with curd, water and rock salt, rest 2 hours, then steam with a pinch of fruit salt.', 'Snack'],
  ['peanut_amti', 'Shengdana Amti', [['peanuts', 0.75, 'cup', 'roasted and ground'], ['kokum', 3, 'pcs'], ['jaggery', 1, 'tbsp'], ['cumin', 1, 'tsp']], 'Simmer the ground peanuts with water, kokum, jaggery and rock salt; temper with cumin in ghee. Serve with vari rice.', 'Main Course'],
  ['vrat_raita', 'Vrat Lauki Raita', [['bottle_gourd', 1, 'cup', 'grated and boiled'], ['curd', 1.5, 'cup'], ['cumin_powder', 1, 'tsp']], 'Fold the cooled lauki into whisked curd with roasted cumin and rock salt.', 'Side Dish'],
  ['rajgira_ladoo', 'Rajgira Ladoo', [['rajgira_flour', 2, 'cup', 'puffed rajgira'], ['jaggery', 0.75, 'cup']], 'Cook jaggery to a soft-ball syrup, fold in puffed rajgira and shape into ladoos.', 'Dessert'],
];
const vrat = {
  id: 'vrat',
  diets: ['regular', 'vegan'],
  methods: (b) => (['kuttu_pakora'].includes(b.v[0]) ? ['deep_fried'] : ['stovetop']),
  *enumerate() { for (const v of VRAT) yield { v }; },
  build(ctx) {
    const { v, diet } = ctx;
    if (diet === 'vegan' && v[2].some(([k]) => ['milk', 'curd'].includes(k))) throw new Invalid('dairy');
    const r = new Recipe(ctx);
    const l = r.addAll(v[2]);
    r.add('rock_salt', 1, 'tsp');
    if (!r.has('ghee')) r.add('ghee', 2, 'tbsp');
    r.step(`Gather ${C.list(l)} — use only vrat-friendly ingredients and sendha namak (rock salt).`);
    r.step(v[3]);
    r.step('Serve hot (or chilled for raita and kheer).');
    r.tip('Fasting customs vary between families — skip any ingredient your tradition does not allow (for example, tomato or potato).');
    return {
      name: v[1], english_name: `${v[1]} (fasting / vrat recipe)`, cuisine: 'Pan-Indian (Vrat)', zone: 'Pan-India', state: null, course: v[4], category: 'Vrat / Upvas', main_ingredient: l[0],
      prep_time: 15, cook_time: 20, difficulty: 'Easy', spice_level: 1, pairs_with: ['Vrat Raita', 'Peanut Chutney'], flavour: null, tags: ['vrat', 'upvas', 'navratri', 'ekadashi', 'fasting', v[0]],
    };
  },
};

module.exports = [chaat, streetMain, sandwich, rolls, indoChinese, wok, vrat];
