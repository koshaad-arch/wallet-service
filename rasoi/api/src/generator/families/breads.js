'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');

const FLOURS = {
  wheat: { label: '', dough: [['wheat_flour', 2, 'cup']], n: 'whole wheat' },
  multigrain: { label: 'Multigrain ', dough: [['wheat_flour', 1, 'cup'], ['jowar_flour', 0.33, 'cup'], ['bajra_flour', 0.33, 'cup'], ['besan', 0.33, 'cup']], n: 'multigrain' },
  jowar: { label: 'Jowar ', dough: [['wheat_flour', 1, 'cup'], ['jowar_flour', 1, 'cup']], n: 'jowar-wheat' },
  bajra: { label: 'Bajra ', dough: [['wheat_flour', 1, 'cup'], ['bajra_flour', 1, 'cup']], n: 'bajra-wheat' },
  ragi: { label: 'Ragi ', dough: [['wheat_flour', 1.25, 'cup'], ['ragi_flour', 0.75, 'cup']], n: 'ragi-wheat' },
  oats: { label: 'Oats ', dough: [['wheat_flour', 1.25, 'cup'], ['oats', 0.75, 'cup', 'powdered']], n: 'oats-wheat' },
  besan_missi: { label: 'Missi ', dough: [['wheat_flour', 1, 'cup'], ['besan', 1, 'cup']], n: 'besan-wheat' },
};

const STUFFINGS = [
  ['aloo', 'Aloo', [['potato', 3, 'pcs', 'boiled and mashed']], 'mash'], ['gobi', 'Gobi', [['cauliflower', 2, 'cup', 'grated and squeezed']], 'grate'],
  ['paneer', 'Paneer', [['paneer', 200, 'g', 'grated']], 'grate'], ['mooli', 'Mooli', [['radish', 2, 'pcs', 'grated and squeezed']], 'grate'],
  ['pyaz', 'Pyaz', [['onion', 2, 'pcs', 'finely chopped']], 'raw', true], ['mixed_veg', 'Mix Veg', [['mixed_veg', 1.5, 'cup', 'finely chopped and steamed']], 'mash'],
  ['cabbage', 'Patta Gobi', [['cabbage', 2, 'cup', 'grated']], 'grate'], ['carrot', 'Gajar', [['carrot', 2, 'pcs', 'grated']], 'grate'],
  ['corn_cheese', 'Corn Cheese', [['sweet_corn', 1, 'cup', 'boiled and crushed'], ['cheese', 0.75, 'cup', 'grated']], 'mix'],
  ['paneer_capsicum', 'Paneer Capsicum', [['paneer', 150, 'g', 'grated'], ['capsicum', 1, 'pcs', 'finely chopped']], 'mix'],
  ['chana_dal', 'Chana Dal', [['chana_dal', 0.5, 'cup', 'soaked, boiled and mashed dry']], 'mash'], ['sattu', 'Sattu', [['besan', 0.75, 'cup', 'or roasted chana flour (sattu)'], ['lemon', 1, 'tbsp']], 'mix'],
  ['matar', 'Matar', [['peas', 1.5, 'cup', 'boiled and coarsely mashed']], 'mash'], ['soya', 'Soya Keema', [['soya_chunks', 1, 'cup', 'boiled, squeezed and minced']], 'cook'],
  ['mushroom', 'Mushroom', [['mushroom', 250, 'g', 'finely chopped and sautéed dry']], 'cook'], ['aloo_paneer', 'Aloo Paneer', [['potato', 2, 'pcs', 'boiled and mashed'], ['paneer', 100, 'g', 'grated']], 'mash'],
  ['aloo_pyaz', 'Aloo Pyaz', [['potato', 2, 'pcs', 'boiled and mashed'], ['onion', 1, 'pcs', 'finely chopped']], 'mash', true],
  ['sprouts', 'Sprouts', [['moong_sprouts', 1.5, 'cup', 'steamed and coarsely ground']], 'mash'], ['cheese', 'Cheese Chilli', [['cheese', 1, 'cup', 'grated'], ['green_chili', 2, 'pcs', 'finely chopped']], 'mix'],
  ['broccoli', 'Broccoli', [['broccoli', 1.5, 'cup', 'grated']], 'grate'], ['beetroot', 'Beetroot', [['beetroot', 1, 'pcs', 'grated and squeezed']], 'grate'],
  ['sweet_potato', 'Shakarkandi', [['sweet_potato', 2, 'pcs', 'boiled and mashed']], 'mash'], ['raw_banana', 'Kacha Kela', [['raw_banana', 2, 'pcs', 'boiled and mashed']], 'mash'],
  ['palak_paneer', 'Palak Paneer', [['spinach', 1, 'cup', 'blanched and chopped'], ['paneer', 150, 'g', 'grated']], 'mix'], ['rajma', 'Rajma', [['rajma', 0.5, 'cup', 'boiled and mashed dry']], 'mash'],
  ['tofu', 'Tofu Bhurji', [['tofu', 200, 'g', 'crumbled']], 'cook'], ['lauki', 'Lauki', [['bottle_gourd', 2, 'cup', 'grated and squeezed']], 'grate'],
];
const STYLE_PAR = [
  { id: 'punjabi', tpl: '{f}{s} Paratha', fat: 'ghee', spice: 2, pairs: ['Curd', 'Pickle', 'White Butter'] },
  { id: 'dhaba', tpl: 'Dhaba-Style {f}{s} Paratha', fat: 'butter', spice: 3, pairs: ['Curd', 'Mango Pickle'] },
  { id: 'amritsari', tpl: 'Amritsari {f}{s} Kulcha', fat: 'butter', spice: 3, pairs: ['Amritsari Chole', 'Mint Chutney'], kulcha: true },
];

const stuffed = {
  id: 'stuffed_paratha',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['tawa', 'low_oil'],
  *enumerate() {
    for (const st of STYLE_PAR) for (const s of STUFFINGS) for (const fk of Object.keys(FLOURS)) {
      if (st.kulcha && fk !== 'wheat') continue;
      if (fk === 'besan_missi') continue;
      yield { st, s, f: FLOURS[fk], fk };
    }
  },
  build(ctx) {
    const { st, s, f, fk, method, diet } = ctx;
    const [sid, sn, lines, how, needsOnion] = s;
    if (needsOnion && diet !== 'regular' && diet !== 'vegan') throw new Invalid('onion stuffing');
    if (diet === 'vegan' && lines.some(([k]) => ['paneer', 'cheese'].includes(k))) throw new Invalid('dairy stuffing');
    C.guardMain(ctx, lines.map((l) => l[0]).filter((k) => k !== 'onion'));
    const r = new Recipe(ctx);
    const name = st.tpl.replace('{f}', f.label).replace('{s}', sn);
    if (st.kulcha) { r.add('maida', 2, 'cup'); r.add('curd', 3, 'tbsp'); r.add('baking_soda', 0.25, 'tsp'); r.add('salt', 0.5, 'tsp'); }
    else { r.addAll(f.dough); r.add('salt', 0.5, 'tsp'); }
    r.add('water', 0.75, 'cup', 'approximately');
    r.pre(`Knead the ${st.kulcha ? `maida with ${r.n('curd')}, baking soda and salt` : `${f.n} flour with salt`} and enough water into a soft, pliable dough. Cover and rest for 20–30 minutes.`);
    const stuff = r.addAll(lines);
    const sp = r.addAll([['green_chili', 2, 'pcs', 'finely chopped'], ['coriander_leaves', 3, 'tbsp', 'chopped'], ['amchur', 0.5, 'tsp'], ['red_chili_powder', 0.5, 'tsp'], ['garam_masala', 0.25, 'tsp'], ['salt', 0.5, 'tsp', 'for the stuffing']]);
    if (diet !== 'jain' && diet !== 'nog' && ['aloo', 'gobi', 'mooli', 'mixed_veg', 'matar'].includes(sid)) r.add('ginger', 1, 'tsp', 'grated');
    if (diet === 'jain') r.add('dry_ginger', 0.25, 'tsp');
    r.add('carom', 0.25, 'tsp');
    const prepWord = { mash: 'Mix', grate: 'Squeeze out every drop of water from the grated vegetable, then mix', raw: 'Mix', mix: 'Mix', cook: 'Sauté in 1 tsp oil until completely dry, then mix' }[how];
    r.pre(`For the stuffing: ${prepWord} the ${C.list(stuff)} with ${C.list(sp.slice(0, 5))}, ajwain and salt. The stuffing must be dry, or the parathas will tear.`);
    r.step(`Divide the dough and stuffing into 8 portions each. Roll a dough ball into a 4-inch disc, place the stuffing in the centre, gather the edges and seal. Flatten gently.`);
    r.step(`Dust with flour and roll evenly into a ${st.kulcha ? '6-inch kulcha; press coriander leaves on top' : '7-inch paratha'}, using light pressure so the stuffing stays inside.`);
    const fat = r.add(st.fat, method === 'low_oil' ? 1 : 4, 'tbsp', method === 'low_oil' ? 'brushed lightly' : 'for cooking');
    if (method === 'low_oil') r.step(`Cook on a hot tawa for a minute on each side, then brush each side very lightly with ${fat} and press with a spatula until golden spots appear.`);
    else r.step(`Cook on a hot tawa until bubbles appear, flip, then smear ${fat} on both sides and cook, pressing the edges, until crisp and golden brown.`);
    const s2 = C.serve(r, st.pairs);
    r.step(s2.text);
    r.tip('Let the stuffing cool completely before filling — warm stuffing makes the dough sticky.');
    if (how === 'grate') r.tip('Salt the grated vegetable only just before stuffing; salt draws out water.');
    return {
      name, english_name: `${f.label}${sn} stuffed flatbread`.replace(/\s+/g, ' '), cuisine: 'Punjabi', zone: 'North', state: 'Punjab',
      course: 'Breakfast', category: st.kulcha ? 'Kulcha' : 'Stuffed Paratha', main_ingredient: sn, prep_time: 30, cook_time: 25,
      difficulty: 'Medium', spice_level: st.spice, pairs_with: s2.pairs, flavour: 'hearty, ghee-crisp',
      tags: ['paratha', 'breakfast', 'flatbread', 'lunchbox', sid, fk],
    };
  },
};

// Mixed-dough breads: thepla, methi paratha, etc.
const GREENS = [
  ['methi_leaves', 'Methi', [1, 'cup', 'finely chopped']], ['spinach', 'Palak', [1, 'cup', 'puréed']], ['bottle_gourd', 'Dudhi', [1, 'cup', 'grated']],
  ['radish', 'Mooli', [1, 'cup', 'grated']], ['carrot', 'Gajar', [1, 'cup', 'grated']], ['beetroot', 'Beetroot', [0.75, 'cup', 'grated']],
  ['mint', 'Pudina', [0.5, 'cup', 'chopped']], ['coriander_leaves', 'Kothmir', [1, 'cup', 'chopped']], ['cabbage', 'Kobi', [1, 'cup', 'grated']],
  ['pumpkin', 'Kaddu', [1, 'cup', 'grated']], ['dill', 'Suva', [0.75, 'cup', 'chopped']], ['amaranth_leaves', 'Tandaljo', [1, 'cup', 'chopped']],
  ['moringa_leaves', 'Saragva Paan', [0.75, 'cup']], ['sweet_corn', 'Makai', [0.75, 'cup', 'crushed']],
];
const MIXED_TYPES = [
  { id: 'thepla', tpl: '{f}{g} Thepla', cuisine: 'Gujarati', fat: 'oil', extra: [['curd', 3, 'tbsp'], ['sesame', 1, 'tsp'], ['jaggery', 1, 'tsp']], pairs: ['Chhundo', 'Curd', 'Masala Tea'], travel: true },
  { id: 'paratha', tpl: '{f}{g} Masala Paratha', cuisine: 'Punjabi', fat: 'ghee', extra: [['carom', 0.5, 'tsp']], pairs: ['Curd', 'Pickle'], layered: true },
  { id: 'dhebra', tpl: '{g} Dhebra', cuisine: 'Gujarati', fat: 'oil', bajraOnly: true, extra: [['curd', 3, 'tbsp'], ['sesame', 1, 'tsp'], ['sugar', 1, 'tsp']], pairs: ['Green Chutney', 'Curd'] },
  { id: 'thalipeeth', tpl: '{g} Thalipeeth', cuisine: 'Maharashtrian', fat: 'oil', bhajani: true, pairs: ['White Butter', 'Curd'] },
  { id: 'cheela_roti', tpl: '{g} Akki Rotti', cuisine: 'Karnataka', fat: 'oil', rice: true, pairs: ['Coconut Chutney'] },
];
const mixed = {
  id: 'mixed_flatbread',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['tawa', 'low_oil'],
  *enumerate() {
    for (const t of MIXED_TYPES) for (const g of GREENS) for (const fk of Object.keys(FLOURS)) {
      if ((t.bajraOnly || t.bhajani || t.rice) && fk !== 'wheat') continue;
      yield { t, g, f: FLOURS[fk], fk };
    }
  },
  build(ctx) {
    const { t, g, f, method } = ctx;
    const [gk, gn, gq] = g;
    C.guardMain(ctx, [gk]);
    const r = new Recipe(ctx);
    const name = t.tpl.replace('{f}', f.label).replace('{g}', gn);
    if (t.bajraOnly) { r.add('bajra_flour', 1.5, 'cup'); r.add('wheat_flour', 0.5, 'cup'); }
    else if (t.bhajani) { r.add('jowar_flour', 0.75, 'cup'); r.add('rice_flour', 0.5, 'cup'); r.add('besan', 0.5, 'cup'); r.add('bajra_flour', 0.25, 'cup'); r.add('coriander_powder', 1, 'tsp'); r.add('cumin', 1, 'tsp'); }
    else if (t.rice) { r.add('rice_flour', 2, 'cup'); r.add('coconut', 3, 'tbsp'); r.add('cumin', 1, 'tsp'); }
    else r.addAll(f.dough);
    const green = r.add(gk, ...gq);
    r.addAll([['turmeric', 0.25, 'tsp'], ['red_chili_powder', 0.5, 'tsp'], ['green_chili', 2, 'pcs', 'crushed'], ['salt', 1, 'tsp']]);
    if (ctx.diet !== 'jain' && ctx.diet !== 'nog') r.add('ginger', 1, 'tsp', 'grated');
    if ((t.bhajani || t.rice) && ctx.diet === 'regular') r.add('onion', 1, 'pcs', 'finely chopped');
    if (t.extra) r.addAll(t.extra);
    r.add('oil', 1, 'tbsp', 'for the dough');
    const doughHow = t.rice ? 'Mix the rice flour with everything else and add warm water little by little to make a soft, slightly sticky dough.'
      : `Combine the flour(s) with the ${green}, spices${t.extra ? `, ${C.list(t.extra.map((e) => r.n(e[0])))}` : ''} and 1 tbsp oil. Knead into a ${t.bhajani ? 'soft dough using warm water' : 'firm dough with very little water — the vegetable releases moisture as you knead'}.`;
    r.pre(doughHow + ' Rest for 15 minutes.');
    if (t.bhajani || t.rice) r.step(`Grease a plastic sheet or banana leaf, place a ball of dough on it and pat it out with wet fingers into a thin round. Poke 4–5 holes in it.`);
    else r.step(`Divide into 10 balls. Roll each thinly${t.layered ? ', brush with ghee, fold into a triangle and roll again for flaky layers' : ' into a 7-inch circle, dusting with flour'}.`);
    const fat = r.add(t.fat, method === 'low_oil' ? 1 : 3, 'tbsp', 'for cooking');
    r.step(t.bhajani || t.rice ? `Transfer to a hot tawa, drizzle ${fat} into the holes and around the edges, cover and cook until the base is crisp; flip and cook for another minute.`
      : `Cook on a hot tawa, ${method === 'low_oil' ? `brushing very lightly with ${fat}` : `applying ${fat} on both sides`}, until golden spots appear.`);
    const s = C.serve(r, t.pairs);
    r.step(s.text);
    if (t.travel) r.tip('Theplas stay fresh for 2–3 days, making them ideal for travel and tiffin boxes.');
    return {
      name, english_name: `${t.cuisine} ${gn} flatbread`, cuisine: t.cuisine, zone: t.rice ? 'South' : t.id === 'paratha' ? 'North' : 'West', state: null,
      course: 'Breakfast', category: t.id === 'thepla' ? 'Thepla' : t.bhajani ? 'Thalipeeth' : t.rice ? 'Rotti' : 'Paratha', main_ingredient: gn,
      prep_time: 20, cook_time: 25, difficulty: t.bhajani || t.rice ? 'Medium' : 'Easy', spice_level: 2, pairs_with: s.pairs, flavour: null,
      tags: ['flatbread', 'breakfast', 'lunchbox', t.id, gk, ...(t.travel ? ['travel-food'] : [])],
    };
  },
};

// Plain breads & puris
const BREADS = [
  { n: 'Phulka', flour: [['wheat_flour', 2, 'cup']], how: 'Roll thin, cook on a tawa until spots appear, then puff directly over the flame.', cuisine: 'North Indian', ghee: true },
  { n: 'Jowar Bhakri', flour: [['jowar_flour', 2, 'cup']], how: 'Knead with hot water, pat by hand into a round, cook on a tawa while spreading water on top, then roast over the flame.', cuisine: 'Maharashtrian', gf: true },
  { n: 'Bajra Rotla', flour: [['bajra_flour', 2, 'cup']], how: 'Knead with warm water, pat between wet palms into a thick round, cook on a clay or iron tawa and roast over the flame.', cuisine: 'Gujarati', gf: true },
  { n: 'Ragi Rotti', flour: [['ragi_flour', 2, 'cup']], how: 'Make a soft dough with warm water, pat thin on a greased sheet and cook on a tawa with a little oil.', cuisine: 'Karnataka', gf: true },
  { n: 'Makki Ki Roti', flour: [['makki_flour', 2, 'cup']], how: 'Knead with warm water, pat into a round between plastic sheets, cook on a tawa and finish over the flame.', cuisine: 'Punjabi', gf: true },
  { n: 'Rice Bhakri', flour: [['rice_flour', 2, 'cup']], how: 'Cook the rice flour into boiling water (ukad), knead while warm, pat thin and cook on a tawa.', cuisine: 'Konkan', gf: true },
  { n: 'Missi Roti', flour: [['wheat_flour', 1, 'cup'], ['besan', 1, 'cup'], ['carom', 0.5, 'tsp'], ['kasuri_methi', 1, 'tsp']], how: 'Knead with spices and a little oil, roll thick and cook on a tawa or in a tandoor.', cuisine: 'Punjabi' },
  { n: 'Tandoori Roti', flour: [['wheat_flour', 2, 'cup'], ['curd', 2, 'tbsp']], how: 'Knead a soft dough with curd, roll thick, wet one side and stick it to an inverted tawa; cook directly over the flame.', cuisine: 'Punjabi' },
  { n: 'Butter Naan', flour: [['maida', 2, 'cup'], ['curd', 0.25, 'cup'], ['baking_soda', 0.25, 'tsp'], ['sugar', 1, 'tsp']], how: 'Knead a soft dough with curd, rest 2 hours, roll into an oval and cook on an inverted tawa over the flame; brush generously with butter.', cuisine: 'Punjabi', butter: true },
  { n: 'Garlic Naan', flour: [['maida', 2, 'cup'], ['curd', 0.25, 'cup'], ['baking_soda', 0.25, 'tsp'], ['garlic', 6, 'pcs', 'finely chopped']], how: 'Roll the rested dough, press chopped garlic and coriander on top and cook on an inverted tawa over the flame.', cuisine: 'Punjabi', og: true },
  { n: 'Lachha Paratha', flour: [['wheat_flour', 2, 'cup']], how: 'Roll thin, brush with ghee, pleat like a fan, coil into a spiral, roll again and cook with ghee until flaky.', cuisine: 'Punjabi', ghee: true },
  { n: 'Pudina Lachha Paratha', flour: [['wheat_flour', 2, 'cup'], ['mint', 0.25, 'cup', 'dried and crushed']], how: 'Make lachha paratha and sprinkle crushed dried mint between the layers.', cuisine: 'Punjabi', ghee: true },
  { n: 'Kerala Parotta', flour: [['maida', 2, 'cup'], ['milk', 0.25, 'cup'], ['sugar', 1, 'tsp']], how: 'Knead a very soft dough, rest 4 hours in oil, stretch paper-thin, pleat and coil, then roll and cook on a tawa; crush to open the layers.', cuisine: 'Kerala', hard: true },
  { n: 'Plain Puri', flour: [['wheat_flour', 2, 'cup'], ['semolina', 1, 'tbsp']], how: 'Knead a stiff dough, roll small discs and deep-fry in hot oil, pressing gently until they puff.', cuisine: 'North Indian', fried: true },
  { n: 'Masala Puri', flour: [['wheat_flour', 2, 'cup'], ['red_chili_powder', 1, 'tsp'], ['carom', 0.5, 'tsp'], ['turmeric', 0.25, 'tsp']], how: 'Knead a stiff dough with the spices, roll and deep-fry until puffed and golden.', cuisine: 'North Indian', fried: true },
  { n: 'Palak Puri', flour: [['wheat_flour', 2, 'cup'], ['spinach', 1, 'cup', 'puréed']], how: 'Knead a stiff dough with spinach purée instead of water, roll and deep-fry.', cuisine: 'North Indian', fried: true },
  { n: 'Beetroot Puri', flour: [['wheat_flour', 2, 'cup'], ['beetroot', 0.5, 'cup', 'puréed']], how: 'Knead with beetroot purée, roll and deep-fry for bright pink puris.', cuisine: 'North Indian', fried: true },
  { n: 'Methi Puri', flour: [['wheat_flour', 2, 'cup'], ['methi_leaves', 0.75, 'cup', 'chopped']], how: 'Knead a stiff dough with chopped methi, roll and deep-fry.', cuisine: 'Gujarati', fried: true },
  { n: 'Kuttu Ki Puri', flour: [['kuttu_flour', 2, 'cup'], ['potato', 1, 'pcs', 'boiled and mashed'], ['rock_salt', 0.5, 'tsp']], how: 'Bind the buckwheat flour with mashed potato, roll between plastic sheets and deep-fry. Perfect for fasting.', cuisine: 'North Indian', fried: true, vrat: true },
  { n: 'Rajgira Puri', flour: [['rajgira_flour', 2, 'cup'], ['potato', 1, 'pcs', 'boiled and mashed'], ['rock_salt', 0.5, 'tsp']], how: 'Bind the amaranth flour with mashed potato, roll and deep-fry for fasting days.', cuisine: 'North Indian', fried: true, vrat: true },
  { n: 'Bengali Luchi', flour: [['maida', 2, 'cup'], ['ghee', 2, 'tbsp', 'for moyan']], how: 'Rub ghee into the maida, knead soft, roll small thin discs and fry in hot oil until puffed and white.', cuisine: 'Bengali', fried: true },
  { n: 'Bhatura', flour: [['maida', 2, 'cup'], ['curd', 0.33, 'cup'], ['semolina', 2, 'tbsp'], ['baking_soda', 0.25, 'tsp']], how: 'Knead with curd and semolina, rest for 3 hours, roll into ovals and deep-fry until huge and puffed.', cuisine: 'Punjabi', fried: true },
  { n: 'Kaddu Ki Puri', flour: [['wheat_flour', 2, 'cup'], ['pumpkin', 1, 'cup', 'cooked and mashed'], ['jaggery', 2, 'tbsp']], how: 'Knead with mashed pumpkin and jaggery, roll and deep-fry — mildly sweet and soft.', cuisine: 'North Indian', fried: true },
  { n: 'Meethi Puri', flour: [['wheat_flour', 2, 'cup'], ['jaggery', 0.33, 'cup', 'dissolved in water'], ['cardamom_powder', 0.5, 'tsp']], how: 'Knead with jaggery water, roll slightly thick and deep-fry on medium heat.', cuisine: 'Maharashtrian', fried: true },
  { n: 'Sheermal', flour: [['maida', 2, 'cup'], ['milk', 0.5, 'cup'], ['sugar', 2, 'tbsp'], ['saffron', 1, 'pinch'], ['ghee', 3, 'tbsp']], how: 'Knead with warm saffron milk and ghee, roll thick, prick and bake until golden; brush with saffron milk.', cuisine: 'Awadhi', baked: true },
  { n: 'Koki', flour: [['wheat_flour', 2, 'cup'], ['onion', 1, 'pcs', 'chopped'], ['green_chili', 2, 'pcs'], ['ghee', 3, 'tbsp']], how: 'Knead a stiff dough with onion, chillies and ghee, roll thick and cook slowly on a tawa until crisp.', cuisine: 'Sindhi', og: true },
  { n: 'Neer Dosa', flour: [['idli_rice', 1, 'cup', 'soaked 4 hours'], ['coconut', 2, 'tbsp']], how: 'Grind soaked rice with coconut to a very thin batter, pour onto a hot greased pan, cover and cook 1 minute without flipping.', cuisine: 'Mangalorean', gf: true },
  { n: 'Appam', flour: [['idli_rice', 1.5, 'cup', 'soaked'], ['coconut', 0.5, 'cup'], ['yeast', 0.5, 'tsp'], ['sugar', 1, 'tbsp']], how: 'Grind rice and coconut, ferment overnight with yeast and sugar, then swirl in an appachatti for lacy edges and a soft centre.', cuisine: 'Kerala', gf: true },
];
const breads = {
  id: 'flatbread',
  diets: ['regular', 'jain', 'vegan'],
  methods: (b) => (b.b.fried ? ['deep_fried', 'air_fryer'] : ['tawa']),
  *enumerate() { for (const b of BREADS) for (const fk of ['plain', 'with_ghee']) yield { b, fk }; },
  build(ctx) {
    const { b, fk, diet, method } = ctx;
    if (b.og && diet !== 'regular' && diet !== 'vegan') throw new Invalid('og bread');
    if (fk === 'with_ghee' && (b.fried || b.butter || b.ghee || diet === 'vegan')) throw new Invalid('ghee variant');
    if (method === 'air_fryer' && /Puri|Luchi|Bhatura/.test(b.n) === false) throw new Invalid('air');
    if (diet === 'jain' && b.flour.some(([k]) => k === 'potato')) throw new Invalid('potato');
    const r = new Recipe(ctx);
    const name = fk === 'with_ghee' ? `Ghee ${b.n}` : b.n;
    const fl = r.addAll(b.flour);
    r.add(b.vrat ? 'rock_salt' : 'salt', 0.5, 'tsp'); r.add('water', 0.75, 'cup', 'approximately');
    r.pre(`Mix ${C.list(fl)}${b.vrat ? '' : ' with salt'} and knead into a dough using water as needed; rest for 15–20 minutes.`);
    if (method === 'deep_fried') { r.add('oil', null, null, 'for deep-frying'); r.add('oil', 3, 'tbsp', 'absorbed while frying'); }
    if (method === 'air_fryer') {
      r.add('oil', 1, 'tbsp', 'for brushing');
      r.step('Roll into small discs, brush both sides lightly with oil and air fry at 200°C for 5–6 minutes, flipping once. They puff less than fried puris but stay soft and light.');
    } else r.step(b.how);
    if (fk === 'with_ghee' || b.ghee) { const g = r.add('ghee', 2, 'tbsp'); r.step(`Brush the hot breads with ${g}.`); }
    if (b.butter) { const bt = r.add('butter', 2, 'tbsp'); r.step(`Brush with ${bt} and serve immediately.`); }
    r.step('Keep the breads wrapped in a cloth-lined casserole to stay soft. Serve warm.');
    r.tip(b.gf ? 'Gluten-free flours tear easily; patting by hand with wet fingers works better than a rolling pin.' : 'Rest the dough well — it makes rolling easier and the breads softer.');
    return {
      name, english_name: `${b.n} (Indian flatbread)`, cuisine: b.cuisine, zone: ['Kerala', 'Karnataka', 'Mangalorean'].includes(b.cuisine) ? 'South' : b.cuisine === 'Bengali' ? 'East' : ['Maharashtrian', 'Gujarati', 'Konkan', 'Sindhi'].includes(b.cuisine) ? 'West' : 'North', state: null,
      course: 'Bread', category: b.fried ? 'Puri' : 'Flatbread', main_ingredient: fl[0] || 'Flour', prep_time: b.hard ? 240 : 20, cook_time: 25,
      difficulty: b.hard ? 'Hard' : ['Bajra Rotla', 'Jowar Bhakri', 'Rice Bhakri', 'Makki Ki Roti', 'Appam'].includes(b.n) ? 'Medium' : 'Easy',
      spice_level: 1, pairs_with: [], flavour: null, tags: ['bread', 'flatbread', ...(b.fried ? ['puri', 'fried'] : []), ...(b.vrat ? ['vrat'] : [])],
    };
  },
};

module.exports = [stuffed, mixed, breads];
