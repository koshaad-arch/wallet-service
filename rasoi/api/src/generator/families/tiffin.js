'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');

// ---------------- Dosa ----------------
const BATTERS = {
  classic: { n: '', lines: [['idli_rice', 1.5, 'cup'], ['urad_dal', 0.5, 'cup'], ['methi_seeds', 0.5, 'tsp']], prep: 'Soak the rice and urad dal (with methi seeds) separately for 5 hours. Grind to a smooth batter, mix with salt and ferment overnight (8–12 hours) until doubled.', ferment: true },
  rava: { n: 'Rava ', lines: [['semolina', 0.5, 'cup'], ['rice_flour', 0.5, 'cup'], ['maida', 0.25, 'cup'], ['cumin', 1, 'tsp'], ['black_pepper', 0.5, 'tsp', 'crushed']], prep: 'Whisk the rava, rice flour and maida with 2½ cups water, cumin and crushed pepper into a thin, watery batter. Rest 20 minutes.', instant: true, thin: true },
  ragi: { n: 'Ragi ', lines: [['ragi_flour', 1, 'cup'], ['rice_flour', 0.25, 'cup'], ['curd', 0.25, 'cup']], prep: 'Whisk the ragi flour, rice flour, curd and water into a pourable batter; rest 15 minutes.', instant: true },
  oats: { n: 'Oats ', lines: [['oats', 1, 'cup', 'powdered'], ['semolina', 0.25, 'cup'], ['rice_flour', 0.25, 'cup'], ['curd', 0.25, 'cup']], prep: 'Mix the powdered oats, rava, rice flour and curd with water into a thin batter; rest 15 minutes.', instant: true },
  pesarattu: { n: 'Pesarattu ', lines: [['moong_whole', 1, 'cup'], ['ginger', 1, 'inch'], ['green_chili', 2, 'pcs'], ['cumin', 1, 'tsp']], prep: 'Soak the whole green moong for 6 hours and grind with ginger, chillies and cumin to a slightly coarse batter. No fermentation needed.', protein: true },
  adai: { n: 'Adai ', lines: [['idli_rice', 0.5, 'cup'], ['chana_dal', 0.25, 'cup'], ['toor_dal', 0.25, 'cup'], ['urad_dal', 0.25, 'cup'], ['dry_red_chili', 4, 'pcs'], ['curry_leaves', 1, 'sprig']], prep: 'Soak the rice and dals for 4 hours and grind coarsely with red chillies and curry leaves. Use straight away.', protein: true, thick: true },
  set: { n: 'Set ', lines: [['idli_rice', 1.5, 'cup'], ['urad_dal', 0.25, 'cup'], ['poha', 0.5, 'cup'], ['methi_seeds', 0.5, 'tsp']], prep: 'Soak the rice, urad dal and methi for 5 hours, add the rinsed poha and grind to a smooth batter; ferment overnight.', ferment: true, thick: true },
  millet: { n: 'Millet ', lines: [['foxtail_millet', 1, 'cup'], ['idli_rice', 0.5, 'cup'], ['urad_dal', 0.5, 'cup'], ['methi_seeds', 0.5, 'tsp']], prep: 'Soak the millet, rice and urad dal for 5 hours, grind smooth and ferment overnight.', ferment: true },
  wheat: { n: 'Godhuma ', lines: [['wheat_flour', 1, 'cup'], ['rice_flour', 0.25, 'cup'], ['cumin', 1, 'tsp']], prep: 'Whisk the wheat flour and rice flour with water, cumin and salt into a thin, lump-free batter; rest 10 minutes.', instant: true, thin: true },
  jowar: { n: 'Jowar ', lines: [['jowar_flour', 1, 'cup'], ['rice_flour', 0.25, 'cup'], ['curd', 0.25, 'cup']], prep: 'Mix the jowar flour, rice flour and curd with water into a pourable batter; rest 20 minutes.', instant: true },
  quinoa: { n: 'Quinoa ', lines: [['quinoa', 1, 'cup'], ['urad_dal', 0.33, 'cup'], ['idli_rice', 0.33, 'cup']], prep: 'Soak the quinoa, urad dal and rice for 4 hours, grind smooth and ferment for 6–8 hours.', ferment: true },
  moong_dal: { n: 'Moong Dal ', lines: [['moong_dal', 1, 'cup'], ['ginger', 1, 'inch'], ['green_chili', 2, 'pcs']], prep: 'Soak the yellow moong dal for 3 hours and grind with ginger and chillies to a smooth batter.', protein: true },
};
const FILLINGS = [
  { id: 'plain', n: 'Dosa', none: true }, { id: 'masala', n: 'Masala Dosa', lines: [['potato', 4, 'pcs', 'boiled and crumbled'], ['onion', 1, 'pcs', 'sliced']], potato: true },
  { id: 'mysore', n: 'Mysore Masala Dosa', lines: [['potato', 4, 'pcs', 'boiled and crumbled'], ['dry_red_chili', 6, 'pcs'], ['garlic', 4, 'pcs']], potato: true, chutney: true },
  { id: 'onion', n: 'Onion Dosa', lines: [['onion', 2, 'pcs', 'finely chopped'], ['green_chili', 2, 'pcs', 'chopped']], topping: true, og: true },
  { id: 'paneer', n: 'Paneer Dosa', lines: [['paneer', 200, 'g', 'crumbled'], ['capsicum', 0.5, 'pcs', 'chopped'], ['tomato', 1, 'pcs', 'chopped']], cooked: true },
  { id: 'cheese', n: 'Cheese Dosa', lines: [['cheese', 1, 'cup', 'grated']], topping: true },
  { id: 'mushroom', n: 'Mushroom Dosa', lines: [['mushroom', 200, 'g', 'chopped'], ['capsicum', 0.5, 'pcs', 'chopped']], cooked: true },
  { id: 'schezwan', n: 'Schezwan Dosa', lines: [['schezwan_sauce', 4, 'tbsp'], ['cabbage', 1, 'cup', 'shredded'], ['capsicum', 0.5, 'pcs', 'sliced'], ['carrot', 0.5, 'pcs', 'shredded']], cooked: true, og: true },
  { id: 'palak_cheese', n: 'Palak Cheese Dosa', lines: [['spinach', 1, 'cup', 'chopped and sautéed'], ['cheese', 0.75, 'cup', 'grated']], topping: true },
  { id: 'podi', n: 'Podi Dosa', lines: [['urad_tempering', 2, 'tbsp', 'roasted'], ['chana_tempering', 2, 'tbsp', 'roasted'], ['dry_red_chili', 6, 'pcs'], ['sesame', 1, 'tbsp']], topping: true, podi: true },
  { id: 'ghee_roast', n: 'Ghee Roast Dosa', lines: [['ghee', 3, 'tbsp']], ghee: true },
  { id: 'beetroot', n: 'Beetroot Masala Dosa', lines: [['beetroot', 1, 'pcs', 'grated'], ['potato', 2, 'pcs', 'boiled'], ['onion', 1, 'pcs']], potato: true },
  { id: 'mixed_veg', n: 'Vegetable Dosa', lines: [['carrot', 1, 'pcs', 'grated'], ['cabbage', 0.5, 'cup', 'shredded'], ['capsicum', 0.5, 'pcs', 'chopped'], ['peas', 0.25, 'cup']], cooked: true },
  { id: 'corn_capsicum', n: 'Corn Capsicum Dosa', lines: [['sweet_corn', 0.75, 'cup'], ['capsicum', 1, 'pcs', 'chopped']], cooked: true },
  { id: 'sprouts', n: 'Sprouts Dosa', lines: [['moong_sprouts', 1, 'cup'], ['tomato', 1, 'pcs', 'chopped']], cooked: true },
  { id: 'tomato_onion', n: 'Tomato Onion Dosa', lines: [['tomato', 2, 'pcs', 'finely chopped'], ['onion', 1, 'pcs', 'finely chopped']], topping: true, og: true },
  { id: 'jini', n: 'Jini Dosa', lines: [['cabbage', 1, 'cup', 'shredded'], ['capsicum', 0.5, 'pcs'], ['cheese', 0.5, 'cup'], ['schezwan_sauce', 2, 'tbsp'], ['butter', 2, 'tbsp']], cooked: true, og: true },
  { id: 'cheese_chilli', n: 'Cheese Chilli Dosa', lines: [['cheese', 0.75, 'cup', 'grated'], ['green_chili', 3, 'pcs', 'finely chopped']], topping: true },
  { id: 'tofu', n: 'Tofu Bhurji Dosa', lines: [['tofu', 200, 'g', 'crumbled'], ['tomato', 1, 'pcs']], cooked: true },
  { id: 'gunpowder_ghee', n: 'Ghee Podi Dosa', lines: [['urad_tempering', 2, 'tbsp', 'roasted'], ['dry_red_chili', 6, 'pcs'], ['ghee', 2, 'tbsp']], topping: true, podi: true, ghee: true },
];
const dosa = {
  id: 'dosa',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['tawa'],
  *enumerate() {
    for (const [bk, b] of Object.entries(BATTERS)) for (const f of FILLINGS) {
      if (bk === 'set' && !['plain', 'mixed_veg', 'podi'].includes(f.id)) continue;
      if (b.thick && ['ghee_roast', 'mysore'].includes(f.id)) continue;
      yield { bk, b, f };
    }
  },
  build(ctx) {
    const { bk, b, f, diet } = ctx;
    if (f.og && (diet === 'jain' || diet === 'nog')) throw new Invalid('og filling');
    if (diet === 'vegan' && (f.ghee || (f.lines || []).some(([k]) => ['paneer', 'cheese'].includes(k)))) throw new Invalid('dairy');
    if (f.potato && diet === 'jain') throw new Invalid('potato');
    if (f.lines) C.guardMain(ctx, f.lines.map((l) => l[0]).filter((k) => !['onion', 'garlic'].includes(k)));
    const r = new Recipe(ctx);
    const dosaWord = bk === 'set' ? 'Set Dosa' : bk === 'pesarattu' ? 'Pesarattu' : bk === 'adai' ? 'Adai' : `${b.n}Dosa`;
    let name = f.none ? dosaWord : `${b.n}${f.n}`.replace(/Pesarattu (.*)Dosa/, 'Pesarattu $1').replace(/Adai (.*)Dosa/, 'Adai $1').trim();
    if (bk === 'pesarattu' && f.id === 'onion') name = 'Onion Pesarattu';
    name = name.replace(/\s{2,}/g, ' ');
    r.addAll(b.lines); r.add('salt', 1, 'tsp');
    r.pre(b.prep);
    const fl = f.lines ? r.addAll(f.lines) : [];
    if (f.potato) {
      const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['urad_tempering', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['turmeric', 0.5, 'tsp'], ['green_chili', 2, 'pcs']]);
      r.pre(`Make the potato masala: temper ${C.list(t)} in 1 tbsp oil${diet === 'regular' || diet === 'vegan' ? ', sauté the onion until soft' : ''}, add the crumbled potatoes${r.has('beetroot') ? ' and beetroot' : ''} with salt and a splash of water and mix well.`);
    }
    if (f.chutney && diet !== 'jain' && diet !== 'nog') r.pre('For the Mysore red chutney, grind soaked dried red chillies with garlic, a little roasted chana dal and salt to a thick paste.');
    if (f.podi) r.pre('For the podi, dry-roast the dals, red chillies and sesame until golden, cool and grind coarsely with salt and a pinch of hing.');
    if (f.cooked) r.pre(`Sauté the ${C.list(fl)} in 1 tbsp oil with salt and a pinch of pav bhaji masala until just cooked.`);
    const fat = r.add(f.ghee ? 'ghee' : 'oil', 3, 'tbsp', 'for cooking');
    r.step('Heat a cast-iron tawa until a sprinkle of water sizzles away, then wipe it with an oiled cloth.');
    if (b.thin) r.step('Pour the thin batter from a height, starting from the edges and filling the centre, so it forms a lacy net. Fill large gaps lightly.');
    else if (b.thick) r.step(`Pour a ladle of batter and spread it into a ${bk === 'set' ? 'small, thick round — set dosas are soft and spongy, cooked on one side' : 'thick round'}.`);
    else r.step('Pour a ladle of batter in the centre and spread it outward in a circular motion into a thin crêpe.');
    r.step(`Drizzle ${fat} around the edges and over the top and cook on medium-high heat until the base is golden and crisp.`);
    if (f.chutney) r.step('Spread a spoonful of red chutney over the inside of the dosa.');
    if (f.potato || f.cooked) r.step(`Place a portion of the filling in the centre, fold the dosa over and serve immediately.`);
    else if (f.topping) r.step(`Sprinkle the ${f.podi ? 'podi' : C.list(fl)} over the top while the dosa is still cooking${f.podi ? ` and drizzle with ${fat}` : ''}; fold or roll and serve.`);
    else r.step('Fold and serve hot.');
    const s = C.serve(r, ['Coconut Chutney', 'Sambar', 'Tomato Chutney']);
    r.step(s.text);
    r.tip(b.ferment ? 'In cold weather, ferment the batter in a switched-off oven with the light on.' : 'Instant batters thicken as they rest — add a splash of water before each dosa.');
    return {
      name, english_name: `${b.n.trim() || 'Rice-lentil'} crêpe${f.none ? '' : ` with ${f.id.replace(/_/g, ' ')} filling`}`, cuisine: 'South Indian', zone: 'South', state: null,
      course: 'Breakfast', category: 'Dosa', main_ingredient: b.n.trim() || 'Rice & Urad Dal', prep_time: b.ferment ? 20 : 15, cook_time: 25,
      soak_time: b.ferment ? 300 : b.protein ? 240 : 0, ferment_time: b.ferment ? 600 : 0,
      difficulty: b.ferment || b.thin ? 'Medium' : 'Easy', spice_level: f.chutney || f.podi ? 3 : 2, pairs_with: s.pairs, flavour: 'crisp, golden',
      tags: ['dosa', 'breakfast', 'south-indian', bk, f.id, ...(b.ferment ? ['fermented'] : ['instant']), ...(b.protein ? ['high-protein'] : [])],
    };
  },
};

// ---------------- Uttapam ----------------
const UTT_TOP = [['onion', 'Onion', true], ['tomato', 'Tomato'], ['mixed_veg', 'Vegetable'], ['capsicum', 'Capsicum'], ['paneer', 'Paneer'], ['cheese', 'Cheese'], ['coconut', 'Coconut'], ['carrot', 'Carrot'], ['sweet_corn', 'Corn'], ['spinach', 'Palak'], ['beetroot', 'Beetroot'], ['cabbage', 'Cabbage']];
const uttapam = {
  id: 'uttapam',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['tawa', 'appe_pan'],
  *enumerate() { for (const bk of ['classic', 'rava', 'oats', 'ragi', 'millet', 'jowar', 'quinoa', 'moong_dal']) for (const t of UTT_TOP) yield { bk, b: BATTERS[bk], t }; },
  build(ctx) {
    const { bk, b, t, method, diet } = ctx;
    const [tk, tn, og] = t;
    if (og && diet === 'jain') throw new Invalid('onion');
    if (diet === 'vegan' && ['paneer', 'cheese'].includes(tk)) throw new Invalid('dairy');
    C.guardMain(ctx, [tk].filter((k) => k !== 'onion'));
    const r = new Recipe(ctx);
    const name = method === 'appe_pan' ? `${b.n}${tn} Mini Uttapam` : `${b.n}${tn} Uttapam`;
    r.addAll(b.lines); r.add('salt', 1, 'tsp'); r.pre(b.prep);
    const top = r.add(tk, tk === 'paneer' ? 150 : 1, tk === 'paneer' ? 'g' : 'cup', 'finely chopped or grated');
    const extra = r.addAll([['green_chili', 2, 'pcs', 'finely chopped'], ['coriander_leaves', 3, 'tbsp', 'chopped']]);
    if (tk !== 'onion' && diet === 'regular') r.add('onion', 0.5, 'pcs', 'finely chopped');
    const fat = r.add('oil', 2, 'tbsp');
    if (method === 'appe_pan') {
      r.step(`Grease an appe (paniyaram) pan with ${fat}, fill each cavity three-quarters with batter and top with the ${C.list([top, ...extra])}.`);
      r.step('Cover and cook on medium-low heat for 3 minutes until the base is golden, flip with a skewer and cook the other side.');
    } else {
      r.step('Pour a ladle of thick batter on a hot greased tawa and spread into a thick 5-inch round — do not spread thin.');
      r.step(`Immediately scatter the ${C.list([top, ...extra])}${r.has('onion') && tk !== 'onion' ? ' and onion' : ''} on top and press gently with the back of the ladle.`);
      r.step(`Drizzle ${fat} around the edges, cover and cook on medium heat until the base is golden. Flip and cook the topping side for a minute.`);
    }
    const s = C.serve(r, ['Coconut Chutney', 'Sambar']);
    r.step(s.text);
    r.tip('Uttapam batter should be thicker than dosa batter; day-old fermented batter gives the best flavour.');
    return {
      name, english_name: `${tn} topped thick rice pancake`, cuisine: 'South Indian', zone: 'South', state: null, course: 'Breakfast', category: 'Uttapam',
      main_ingredient: tn, prep_time: 15, cook_time: 20, ferment_time: b.ferment ? 600 : 0, difficulty: 'Easy', spice_level: 2, pairs_with: s.pairs, flavour: null,
      tags: ['uttapam', 'breakfast', 'south-indian', bk, tk, ...(method === 'appe_pan' ? ['kids', 'lunchbox'] : [])],
    };
  },
};

// ---------------- Idli ----------------
const IDLIS = [
  ['classic', 'Idli', [['idli_rice', 2, 'cup'], ['urad_dal', 0.5, 'cup'], ['methi_seeds', 0.25, 'tsp']], true],
  ['rava', 'Rava Idli', [['semolina', 1, 'cup'], ['curd', 1, 'cup'], ['cashew', 8, 'pcs'], ['carrot', 0.5, 'pcs', 'grated']]],
  ['oats', 'Oats Idli', [['oats', 1, 'cup', 'roasted and powdered'], ['semolina', 0.5, 'cup'], ['curd', 1, 'cup'], ['carrot', 0.5, 'pcs', 'grated']]],
  ['ragi', 'Ragi Idli', [['ragi_flour', 1, 'cup'], ['urad_dal', 0.33, 'cup'], ['idli_rice', 0.5, 'cup']], true],
  ['foxtail', 'Foxtail Millet Idli', [['foxtail_millet', 1.5, 'cup'], ['urad_dal', 0.5, 'cup']], true],
  ['kodo', 'Kodo Millet Idli', [['kodo_millet', 1.5, 'cup'], ['urad_dal', 0.5, 'cup']], true],
  ['little', 'Little Millet Idli', [['little_millet', 1.5, 'cup'], ['urad_dal', 0.5, 'cup']], true],
  ['moong', 'Moong Dal Idli', [['moong_dal', 1, 'cup'], ['semolina', 0.25, 'cup'], ['ginger', 1, 'tsp']]],
  ['quinoa', 'Quinoa Idli', [['quinoa', 1, 'cup'], ['urad_dal', 0.33, 'cup'], ['idli_rice', 0.5, 'cup']], true],
  ['kanchipuram', 'Kanchipuram Idli', [['idli_rice', 1, 'cup'], ['urad_dal', 0.5, 'cup'], ['black_pepper', 1, 'tsp'], ['cumin', 1, 'tsp'], ['ginger', 1, 'tsp'], ['cashew', 8, 'pcs']], true, true],
  ['stuffed', 'Stuffed Vegetable Idli', [['idli_rice', 2, 'cup'], ['urad_dal', 0.5, 'cup'], ['mixed_veg', 1, 'cup', 'finely chopped and sautéed']], true],
  ['poha', 'Poha Idli', [['poha', 1, 'cup'], ['semolina', 1, 'cup'], ['curd', 1, 'cup']]],
  ['beetroot', 'Beetroot Rava Idli', [['semolina', 1, 'cup'], ['curd', 1, 'cup'], ['beetroot', 0.5, 'cup', 'puréed']]],
  ['palak', 'Palak Rava Idli', [['semolina', 1, 'cup'], ['curd', 1, 'cup'], ['spinach', 1, 'cup', 'puréed']]],
  ['masala', 'Masala Fried Idli', [['idli_rice', 2, 'cup'], ['urad_dal', 0.5, 'cup'], ['tomato', 1, 'pcs'], ['pav_bhaji_masala', 1, 'tsp']], true, false, true],
  ['podi', 'Podi Idli', [['idli_rice', 2, 'cup'], ['urad_dal', 0.5, 'cup'], ['urad_tempering', 2, 'tbsp'], ['dry_red_chili', 5, 'pcs'], ['sesame', 1, 'tbsp']], true, false, true],
  ['sambar', 'Sambar Idli', [['idli_rice', 2, 'cup'], ['urad_dal', 0.5, 'cup'], ['toor_dal', 0.33, 'cup'], ['sambar_powder', 1, 'tbsp']], true],
  ['sabudana', 'Sabudana Idli', [['sabudana', 0.5, 'cup'], ['semolina', 1, 'cup'], ['curd', 1, 'cup']]],
];
const idli = {
  id: 'idli',
  diets: ['regular', 'jain', 'vegan'],
  methods: (b) => (b.x[3] ? ['steamed', 'instant_pot'] : ['steamed', 'instant_pot', 'microwave']),
  *enumerate() { for (const x of IDLIS) yield { x }; },
  build(ctx) {
    const { x, method } = ctx;
    const [id, n, lines, ferment, , fry] = x;
    C.guardMain(ctx, lines.map((l) => l[0]));
    const r = new Recipe(ctx);
    const l = r.addAll(lines);
    r.add('salt', 1, 'tsp');
    if (ferment) r.pre(`Soak the grains and urad dal separately for 5 hours, grind to a smooth, fluffy batter, mix with salt and ferment overnight until doubled.`);
    else { r.add('fruit_salt', 1, 'tsp'); r.pre(`Mix ${C.list(l)} with salt and water to a thick batter; rest 20 minutes. Stir in the fruit salt just before steaming.`); }
    if (['rava', 'oats', 'beetroot', 'palak', 'kanchipuram'].includes(id)) {
      const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['chana_tempering', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 1, 'pcs']]);
      r.pre(`Temper ${C.list(t)}${r.has('cashew') ? ' and cashews' : ''} in 1 tbsp ${r.n('ghee')} and stir into the batter.`);
      r.add('ghee', 1, 'tbsp');
    }
    if (method === 'instant_pot') r.step('Grease idli plates and fill with batter. Add 1 cup water to the Instant Pot, place the stand and steam on "Steam" mode with the vent open for 12 minutes.');
    else if (method === 'microwave') r.step('Grease microwave-safe idli moulds, fill with batter, cover and microwave on high for 2½–3 minutes. Rest 1 minute.');
    else r.step('Grease the idli plates, fill each mould three-quarters full and steam in an idli steamer for 10–12 minutes, until a toothpick comes out clean.');
    r.step('Rest for 2 minutes, then unmould with a wet spoon.');
    if (fry) {
      r.add('oil', 2, 'tbsp');
      r.step(id === 'podi' ? 'Cut the idlis into halves, toss in hot ghee or oil and coat generously with the roasted dal-chilli podi.' : 'Cut the idlis into cubes and toss on high heat with oil, mustard seeds, curry leaves, tomato and pav bhaji masala until crisp.');
    }
    const s = C.serve(r, id === 'sambar' ? ['Sambar', 'Coconut Chutney'] : ['Coconut Chutney', 'Sambar', 'Idli Podi']);
    r.step(s.text);
    r.tip(ferment ? 'Do not over-mix fermented batter — gently fold to keep the air bubbles for soft idlis.' : 'Add the fruit salt only when the steamer is ready; the batter loses its rise if it waits.');
    return {
      name: n, english_name: `${n} (steamed rice cakes)`, cuisine: 'South Indian', zone: 'South', state: null, course: 'Breakfast', category: 'Idli',
      main_ingredient: l[0], prep_time: ferment ? 20 : 25, cook_time: 15, soak_time: ferment ? 300 : 0, ferment_time: ferment ? 600 : 0,
      difficulty: ferment ? 'Medium' : 'Easy', spice_level: fry ? 3 : 1, pairs_with: s.pairs, flavour: 'soft, fluffy',
      tags: ['idli', 'breakfast', 'south-indian', 'steamed', id, ...(ferment ? ['fermented'] : ['instant'])],
    };
  },
};

// ---------------- Upma / Poha / Chilla / Appe ----------------
const UPMA_GRAINS = [['semolina', 'Rava'], ['vermicelli', 'Semiya'], ['oats', 'Oats'], ['dalia', 'Dalia'], ['foxtail_millet', 'Foxtail Millet'], ['little_millet', 'Little Millet'], ['kodo_millet', 'Kodo Millet'], ['quinoa', 'Quinoa'], ['bread', 'Bread'], ['rice_flour', 'Akki Tari'], ['sabudana', 'Sabudana']];
const UPMA_VEG = [[null, ''], ['mixed_veg', 'Vegetable '], ['tomato', 'Tomato '], ['peas', 'Matar '], ['sweet_corn', 'Corn '], ['capsicum', 'Capsicum '], ['spinach', 'Palak '], ['cabbage', 'Cabbage '], ['carrot', 'Carrot '], ['coconut', 'Coconut '], ['french_beans', 'Beans ']];
const upma = {
  id: 'upma',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['stovetop', 'instant_pot'],
  *enumerate() {
    for (const g of UPMA_GRAINS) for (const v of UPMA_VEG) {
      if (g[0] === 'sabudana' && v[0] && !['peas', 'sweet_corn', 'tomato'].includes(v[0])) continue;
      if (g[0] === 'bread' && ['coconut', 'spinach'].includes(v[0])) continue;
      yield { g, v };
    }
  },
  build(ctx) {
    const { g, v, method } = ctx;
    const [gk, gn] = g; const [vk, vn] = v;
    if (vk) C.guardMain(ctx, [vk]);
    if (gk === 'bread' && method === 'instant_pot') throw new Invalid('bread ip');
    const r = new Recipe(ctx);
    const name = gk === 'sabudana' ? `${vn}Sabudana Upma` : gk === 'rice_flour' ? `${vn}Akki Tari Upma` : `${vn}${gn} Upma`;
    const grain = r.add(gk, gk === 'bread' ? 6 : 1, gk === 'bread' ? 'pcs' : 'cup', gk === 'bread' ? 'cut into cubes' : gk === 'sabudana' ? 'soaked 4 hours' : undefined);
    if (['semolina', 'vermicelli', 'oats', 'dalia', 'rice_flour'].includes(gk)) r.pre(`Dry-roast the ${grain} in a pan until fragrant and lightly golden; keep aside.`);
    if (gk.endsWith('millet') || gk === 'quinoa') r.pre(`Rinse the ${grain} well and soak for 30 minutes; drain.`);
    const fat = r.add('oil', 2, 'tbsp');
    const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['urad_tempering', 1, 'tsp'], ['chana_tempering', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 2, 'pcs', 'slit'], ['hing', 0.25, 'tsp']]);
    r.step(`${method === 'instant_pot' ? 'On Sauté mode, heat' : 'Heat'} the ${fat} and add ${C.list(t)}; fry until the dals turn golden.`);
    const a = C.aromatics(r, 'onion_ginger_garlic'.replace('_garlic', '')); if (a) r.step(a.replace('ginger-garlic paste', 'ginger'));
    if (vk) { const vv = r.add(vk, vk === 'coconut' ? 0.33 : 1, 'cup', vk === 'coconut' ? 'grated' : 'chopped'); r.step(`Add the ${vv} and sauté for 2–3 minutes.`); }
    r.add('salt', 1, 'tsp');
    if (gk === 'bread' || gk === 'sabudana') {
      if (gk === 'sabudana') r.add('peanuts', 3, 'tbsp', 'roasted and crushed');
      r.step(`Add the ${grain}${gk === 'sabudana' ? ' and crushed peanuts' : ''} with salt and a sprinkle of water; toss on medium heat for 4–5 minutes until heated through.`);
    } else {
      const wq = gk === 'semolina' || gk === 'rice_flour' ? 2.5 : gk === 'vermicelli' ? 2 : gk === 'oats' ? 1.5 : 2.5;
      r.add('water', wq, 'cup');
      if (method === 'instant_pot' && !['semolina', 'vermicelli', 'oats', 'rice_flour'].includes(gk)) r.step(`Add the ${grain}, salt and ${wq} cups water; pressure cook on High for 4 minutes and natural release for 10 minutes.`);
      else r.step(`Pour in ${wq} cups water with salt and bring to a rolling boil. Lower the heat and add the ${grain} in a thin stream, stirring continuously to prevent lumps. Cover and cook on low for ${['semolina', 'vermicelli', 'oats'].includes(gk) ? 3 : 12} minutes.`);
    }
    r.add('lemon', 1, 'tbsp'); r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    if (ctx.diet !== 'vegan') r.add('ghee', 1, 'tsp');
    r.step(`Finish with lemon juice, coriander${ctx.diet !== 'vegan' ? ' and a teaspoon of ghee' : ''}; fluff and serve hot.`);
    const s = C.serve(r, ['Coconut Chutney', 'Filter Coffee']);
    r.step(s.text);
    r.tip('Roasting the grain first keeps upma fluffy and non-sticky.');
    return {
      name, english_name: `${vn}${gn} savoury porridge`, cuisine: 'South Indian', zone: 'South', state: null, course: 'Breakfast', category: 'Upma',
      main_ingredient: gn, prep_time: 10, cook_time: gk.endsWith('millet') || gk === 'quinoa' || gk === 'dalia' ? 25 : 15, difficulty: 'Easy', spice_level: 2,
      pairs_with: s.pairs, flavour: null, tags: ['upma', 'breakfast', 'quick', gk, ...(vk ? [vk] : []), ...(gk.endsWith('millet') ? ['millet'] : [])],
    };
  },
};

const POHA_STYLES = [
  { id: 'kanda', tpl: 'Kanda {v}Poha', cuisine: 'Maharashtrian', onion: true, t: [['mustard_seeds', 1, 'tsp'], ['cumin', 0.5, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 2, 'pcs']], extra: [['peanuts', 3, 'tbsp'], ['sugar', 1, 'tsp']], finish: 'lemon juice and coriander' },
  { id: 'batata', tpl: 'Batata {v}Poha', cuisine: 'Maharashtrian', potato: true, t: [['mustard_seeds', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 2, 'pcs']], extra: [['peanuts', 3, 'tbsp']], finish: 'lemon juice and coriander' },
  { id: 'indori', tpl: 'Indori {v}Poha', cuisine: 'Madhya Pradesh', t: [['mustard_seeds', 1, 'tsp'], ['fennel', 1, 'tsp'], ['green_chili', 2, 'pcs']], extra: [['sugar', 1, 'tbsp'], ['sev', 0.5, 'cup'], ['pomegranate', 3, 'tbsp']], finish: 'jeeravan masala, sev, pomegranate and lemon', steam: true },
  { id: 'avalakki', tpl: '{v}Avalakki Oggarane', cuisine: 'Karnataka', t: [['mustard_seeds', 1, 'tsp'], ['urad_tempering', 1, 'tsp'], ['chana_tempering', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['dry_red_chili', 2, 'pcs']], extra: [['coconut', 3, 'tbsp'], ['peanuts', 2, 'tbsp']], finish: 'fresh coconut and lemon' },
  { id: 'gujarati', tpl: 'Gujarati Bataka {v}Poha', cuisine: 'Gujarati', t: [['mustard_seeds', 1, 'tsp'], ['hing', 0.25, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 2, 'pcs']], extra: [['sugar', 1, 'tbsp'], ['peanuts', 3, 'tbsp'], ['lemon', 1, 'tbsp']], finish: 'the khatta-meetha balance of sugar and lemon' },
  { id: 'aval_upma', tpl: 'Kerala {v}Aval Upma', cuisine: 'Kerala', t: [['mustard_seeds', 1, 'tsp'], ['urad_tempering', 1, 'tsp'], ['curry_leaves', 2, 'sprig'], ['dry_red_chili', 2, 'pcs']], extra: [['coconut', 4, 'tbsp']], finish: 'grated coconut', fat: 'coconut_oil' },
  { id: 'dahi', tpl: 'Dahi {v}Poha', cuisine: 'Maharashtrian', t: [['mustard_seeds', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 1, 'pcs']], extra: [['curd', 1, 'cup'], ['pomegranate', 2, 'tbsp']], finish: 'cool curd and pomegranate', cold: true },
];
const POHA_VEG = [[null, ''], ['peas', 'Matar '], ['sweet_corn', 'Corn '], ['moong_sprouts', 'Sprouts '], ['mixed_veg', 'Vegetable '], ['tomato', 'Tomato '], ['capsicum', 'Capsicum '], ['carrot', 'Carrot '], ['beetroot', 'Beetroot '], ['cabbage', 'Cabbage ']];
const POHA_TYPES = [['poha', ''], ['brown_poha', 'Red Rice '], ['millet_flakes', 'Millet ']];
const poha = {
  id: 'poha',
  diets: ['regular', 'jain', 'nog', 'vegan'],
  methods: () => ['stovetop', 'microwave'],
  *enumerate() {
    for (const st of POHA_STYLES) for (const v of POHA_VEG) for (const p of POHA_TYPES) {
      if (st.cold && v[0] && !['sweet_corn', 'moong_sprouts', 'tomato'].includes(v[0])) continue;
      if ((st.potato) && v[0] === 'mixed_veg') continue;
      yield { st, v, p };
    }
  },
  build(ctx) {
    const { st, v, p, method, diet } = ctx;
    if (st.onion && (diet === 'jain' || diet === 'nog')) throw new Invalid('kanda');
    if (st.potato && diet === 'jain') throw new Invalid('batata');
    if (v[0]) C.guardMain(ctx, [v[0]]);
    const r = new Recipe(ctx);
    const name = `${p[1]}${st.tpl.replace('{v}', v[1])}`.replace('Red Rice Kanda', 'Kanda Red Rice').replace(/\s{2,}/g, ' ');
    r.add('poha', 2, 'cup', p[0] === 'poha' ? 'thick' : p[0] === 'brown_poha' ? 'red rice poha' : 'millet flakes (jowar or bajra)');
    r.pre(`Rinse the ${p[0] === 'millet_flakes' ? 'millet flakes' : 'poha'} in a colander under running water for 20 seconds, drain and rest for 10 minutes until soft but not mushy. Mix in salt${st.extra.some((e) => e[0] === 'sugar') ? ', sugar' : ''} and turmeric.`);
    r.add('turmeric', 0.5, 'tsp'); r.add('salt', 1, 'tsp');
    const fat = r.add(st.fat || 'oil', 2, 'tbsp');
    const t = r.addAll(st.t);
    if (diet === 'jain' && !r.has('hing')) t.push(r.add('hing', 0.25, 'tsp'));
    if (st.extra.some((e) => e[0] === 'peanuts')) r.add('peanuts', 3, 'tbsp');
    if (method === 'microwave') r.step(`In a microwave-safe bowl, heat the ${fat} with ${C.list(t)}${r.has('peanuts') ? ' and peanuts' : ''} for 2 minutes on high.`);
    else r.step(`Heat the ${fat} in a kadai, fry the peanuts until crunchy (if using), then add ${C.list(t)}.`);
    if (st.onion || (diet === 'regular' && !st.cold && st.id !== 'indori')) { const o = r.add('onion', 1, 'pcs', 'finely chopped'); r.step(`Add the chopped ${o} and sauté until translucent.`); }
    if (st.potato) { r.add('potato', 1, 'pcs', 'small, diced'); r.step('Add the diced potato, cover and cook until tender.'); }
    if (v[0]) { const vv = r.add(v[0], 0.75, 'cup', 'chopped'); r.step(`Add the ${vv} and cook for 2–3 minutes.`); }
    r.addAll(st.extra.filter((e) => e[0] !== 'peanuts'));
    if (st.cold) r.step('Cool the tempering, then fold the poha into the curd with the tempering and pomegranate. Serve chilled.');
    else {
      r.step(method === 'microwave' ? 'Add the softened poha, mix gently and microwave covered for 2 minutes.' : `Add the softened poha and toss gently on low heat. ${st.steam ? 'Cover and steam for 3 minutes — Indori poha is traditionally steamed for a soft texture.' : 'Cover and cook for 2 minutes.'}`);
      if (!r.has('coriander_leaves')) r.add('coriander_leaves', 2, 'tbsp');
      if (!r.has('lemon')) r.add('lemon', 1, 'tbsp');
      r.step(`Finish with ${st.finish}.`);
    }
    const s = C.serve(r, ['Masala Chai', 'Jalebi'], st.cold ? 'Serve' : 'Serve hot');
    r.step(s.text);
    r.tip('Never soak poha in water — a quick rinse is enough or it turns mushy.');
    return {
      name, english_name: `${st.cuisine} flattened-rice breakfast${v[0] ? ` with ${v[1].trim().toLowerCase()}` : ''}`, cuisine: st.cuisine, zone: ['avalakki', 'aval_upma'].includes(st.id) ? 'South' : st.id === 'indori' ? 'Central' : 'West', state: null,
      course: 'Breakfast', category: 'Poha', main_ingredient: 'Poha', prep_time: 10, cook_time: method === 'microwave' ? 6 : 12, difficulty: 'Easy', spice_level: 2,
      pairs_with: s.pairs, flavour: null, tags: ['poha', 'breakfast', 'quick', st.id, ...(v[0] ? [v[0]] : []), ...(p[0] !== 'poha' ? [p[0]] : [])],
    };
  },
};

const CHILLA_BATTERS = [['besan', 'Besan', [['besan', 1, 'cup']]], ['moong', 'Moong Dal', [['moong_dal', 1, 'cup', 'soaked 3 hours and ground']]], ['oats', 'Oats', [['oats', 1, 'cup', 'powdered'], ['besan', 0.25, 'cup']]],
  ['ragi', 'Ragi', [['ragi_flour', 1, 'cup'], ['curd', 0.25, 'cup']]], ['rava', 'Rava', [['semolina', 1, 'cup'], ['curd', 0.5, 'cup']]], ['jowar', 'Jowar', [['jowar_flour', 1, 'cup'], ['besan', 0.25, 'cup']]],
  ['mixed_dal', 'Mixed Dal', [['moong_dal', 0.33, 'cup'], ['masoor_dal', 0.33, 'cup'], ['chana_dal', 0.33, 'cup']]], ['quinoa', 'Quinoa', [['quinoa', 1, 'cup', 'soaked and ground']]],
  ['bajra', 'Bajra', [['bajra_flour', 1, 'cup'], ['besan', 0.25, 'cup']]], ['sprouts', 'Sprouts', [['moong_sprouts', 1.5, 'cup', 'ground']]], ['wheat', 'Atta', [['wheat_flour', 1, 'cup']]]];
const CHILLA_VEG = [[null, ''], ['tomato', 'Tomato '], ['spinach', 'Palak '], ['methi_leaves', 'Methi '], ['mixed_veg', 'Vegetable '], ['paneer', 'Paneer Stuffed '], ['cheese', 'Cheese '], ['sweet_corn', 'Corn '], ['capsicum', 'Capsicum '], ['carrot', 'Carrot '], ['beetroot', 'Beetroot '], ['cabbage', 'Cabbage '], ['mushroom', 'Mushroom '], ['zucchini', 'Zucchini ']];
const chilla = {
  id: 'chilla',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['tawa', 'low_oil'],
  *enumerate() { for (const b of CHILLA_BATTERS) for (const v of CHILLA_VEG) yield { b, v }; },
  build(ctx) {
    const { b, v, method, diet } = ctx;
    if (diet === 'vegan' && ['paneer', 'cheese'].includes(v[0])) throw new Invalid('dairy');
    if (v[0]) C.guardMain(ctx, [v[0]]);
    const r = new Recipe(ctx);
    const name = `${v[1]}${b[1]} Chilla`;
    const bl = r.addAll(b[2]);
    if (b[2][0][2] && b[2][0][2].includes('soaked')) r.pre(`Soak and grind the ${bl[0]} with a little water to a smooth batter.`);
    r.addAll([['green_chili', 2, 'pcs', 'finely chopped'], ['carom', 0.25, 'tsp'], ['turmeric', 0.25, 'tsp'], ['salt', 0.75, 'tsp'], ['coriander_leaves', 2, 'tbsp', 'chopped']]);
    if (diet !== 'jain') r.add('ginger', 1, 'tsp', 'grated');
    if (diet === 'regular' && !v[0]) r.add('onion', 1, 'pcs', 'finely chopped');
    let vv = '';
    if (v[0] && v[0] !== 'paneer' && v[0] !== 'cheese') vv = r.add(v[0], 0.75, 'cup', 'finely chopped or grated');
    r.step(`Whisk the ${C.list(bl)} with the spices, herbs${vv ? ` and ${vv}` : ''}${r.has('onion') ? ', onion' : ''} and enough water to make a smooth, pourable batter (like pancake batter). Rest for 10 minutes.`);
    const fat = r.add('oil', method === 'low_oil' ? 1 : 3, 'tbsp', 'for cooking');
    r.step(`Heat a non-stick tawa, pour a ladle of batter and spread into a thin round. Drizzle ${method === 'low_oil' ? 'a few drops of' : 'a little'} ${fat} around the edges.`);
    if (v[0] === 'paneer' || v[0] === 'cheese') { const st = r.add(v[0], v[0] === 'paneer' ? 150 : 0.75, v[0] === 'paneer' ? 'g' : 'cup', 'grated'); r.step(`When the top looks set, spread the grated ${st} with a pinch of chaat masala over one half and fold.`); r.add('chaat_masala', 0.5, 'tsp'); }
    else r.step('Cook until the underside is golden, flip and cook the other side for a minute.');
    const s = C.serve(r, ['Green Chutney', 'Tomato Ketchup', 'Curd']);
    r.step(s.text);
    r.tip('A slightly thinner batter gives crisp chillas; thicker batter gives soft, pancake-like ones.');
    return {
      name, english_name: `${b[1]} savoury pancake${v[0] ? ` with ${v[1].trim().toLowerCase()}` : ''}`, cuisine: 'North Indian', zone: 'North', state: null, course: 'Breakfast', category: 'Chilla',
      main_ingredient: b[1], prep_time: b[2][0][2] ? 15 : 10, cook_time: 15, soak_time: b[2][0][2] && b[2][0][2].includes('soaked') ? 180 : 0, difficulty: 'Easy', spice_level: 2,
      pairs_with: s.pairs, flavour: null, tags: ['chilla', 'breakfast', 'high-protein', 'quick', b[0], ...(v[0] ? [v[0]] : [])],
    };
  },
};

const APPE_BATTERS = [['idli', 'Idli Batter', [['idli_rice', 1, 'cup'], ['urad_dal', 0.33, 'cup']], true], ['rava', 'Rava', [['semolina', 1, 'cup'], ['curd', 0.5, 'cup']]], ['oats', 'Oats', [['oats', 1, 'cup', 'powdered'], ['semolina', 0.33, 'cup'], ['curd', 0.5, 'cup']]], ['ragi', 'Ragi', [['ragi_flour', 1, 'cup'], ['semolina', 0.25, 'cup'], ['curd', 0.5, 'cup']]], ['millet', 'Millet', [['foxtail_millet', 1, 'cup'], ['urad_dal', 0.33, 'cup']], true], ['moong', 'Moong Dal', [['moong_dal', 1, 'cup', 'soaked and ground']]], ['poha', 'Poha', [['poha', 1, 'cup'], ['semolina', 0.5, 'cup'], ['curd', 0.5, 'cup']]]];
const APPE_VEG = [[null, '', ''], ['mixed_veg', 'Vegetable ', ''], ['spinach', 'Palak ', ''], ['carrot', 'Carrot ', ''], ['sweet_corn', 'Corn ', ''], ['cabbage', 'Cabbage ', ''], ['banana', 'Sweet Banana ', 'sweet']];
const appe = {
  id: 'appe',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['appe_pan'],
  *enumerate() { for (const b of APPE_BATTERS) for (const v of APPE_VEG) yield { b, v }; },
  build(ctx) {
    const { b, v } = ctx;
    if (v[0]) C.guardMain(ctx, [v[0]]);
    const r = new Recipe(ctx);
    const sweet = v[2] === 'sweet';
    const name = `${v[1]}${b[1]} ${sweet ? 'Paniyaram' : 'Appe'}`.replace('Idli Batter Appe', 'Kuzhi Paniyaram').replace('Idli Batter Paniyaram', 'Inippu Paniyaram');
    const bl = r.addAll(b[2]);
    if (b[3]) r.pre('Soak, grind and ferment the batter overnight (or use leftover idli/dosa batter).');
    else { r.add('baking_soda', 0.25, 'tsp'); r.pre(`Mix the ${C.list(bl)} with water to a thick batter and rest 15 minutes; add baking soda just before cooking.`); }
    if (sweet) { r.add('banana', 2, 'pcs', 'mashed'); r.add('jaggery', 0.5, 'cup', 'grated'); r.add('cardamom_powder', 0.5, 'tsp'); r.add('coconut', 2, 'tbsp'); r.step('Stir the mashed banana, jaggery, cardamom and coconut into the batter.'); }
    else {
      const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['urad_tempering', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 2, 'pcs', 'chopped'], ['salt', 0.75, 'tsp']]);
      if (ctx.diet === 'regular') r.add('onion', 1, 'pcs', 'finely chopped');
      if (v[0]) r.add(v[0], 0.75, 'cup', 'finely chopped');
      r.step(`Temper ${C.list(t.slice(0, 4))} in a little oil${r.has('onion') ? ', sauté the onion' : ''}${v[0] ? ` and ${r.n(v[0])}` : ''}, and fold into the batter with salt.`);
    }
    const fat = r.add(sweet ? 'ghee' : 'oil', 2, 'tbsp');
    r.step(`Heat the appe pan and add a few drops of ${fat} to each cavity. Fill three-quarters with batter, cover and cook on medium-low for 3 minutes.`);
    r.step('Flip each appe with a skewer and cook for 2 more minutes until golden all over.');
    const s = C.serve(r, sweet ? ['Tea'] : ['Coconut Chutney', 'Tomato Chutney']);
    r.step(s.text);
    r.tip('Appe are a great way to use leftover dosa batter and are perfect for kids\' lunchboxes.');
    return {
      name, english_name: `${v[1]}${b[1]} dumplings (appe)`, cuisine: 'South Indian', zone: 'South', state: null, course: sweet ? 'Snack' : 'Breakfast', category: 'Appe / Paniyaram',
      main_ingredient: b[1], prep_time: 15, cook_time: 20, ferment_time: b[3] ? 600 : 0, difficulty: 'Easy', spice_level: sweet ? 1 : 2, pairs_with: s.pairs, flavour: sweet ? 'sweet, jaggery' : null,
      tags: ['appe', 'paniyaram', 'breakfast', 'lunchbox', 'kids', b[0], ...(v[0] ? [v[0]] : [])],
    };
  },
};

module.exports = [dosa, uttapam, idli, upma, poha, chilla, appe];
