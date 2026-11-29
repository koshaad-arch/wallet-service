'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');

// ---------------- Pakora / Bhajji ----------------
const PAKORA = [
  ['onion', 'Kanda Bhaji', [2, 'pcs', 'thinly sliced'], 'og'], ['potato', 'Aloo Pakora', [2, 'pcs', 'thinly sliced']], ['spinach', 'Palak Pakora', [20, 'pcs', 'whole leaves'] ],
  ['methi_leaves', 'Methi Pakora', [1, 'cup', 'chopped']], ['cauliflower', 'Gobi Pakora', [2, 'cup', 'florets, par-boiled']], ['paneer', 'Paneer Pakora', [200, 'g', 'thick slices']],
  ['brinjal', 'Baingan Pakora', [1, 'pcs', 'large, sliced into rounds']], ['raw_banana', 'Raw Banana Bajji', [1, 'pcs', 'sliced lengthwise']], ['capsicum', 'Capsicum Bajji', [2, 'pcs', 'cut into rings']],
  ['green_chili', 'Mirchi Bajji', [8, 'pcs', 'large bhavnagri chillies, slit and deseeded']], ['bread', 'Bread Pakora', [6, 'pcs', 'halved diagonally']], ['cabbage', 'Cabbage Pakoda', [2, 'cup', 'shredded']],
  ['mixed_veg', 'Mixed Veg Pakora', [2, 'cup', 'shredded']], ['sweet_corn', 'Corn Pakoda', [1.5, 'cup', 'coarsely crushed']], ['mushroom', 'Mushroom Pakora', [200, 'g', 'halved']],
  ['baby_corn', 'Baby Corn Pakora', [200, 'g', 'halved lengthwise']], ['sweet_potato', 'Shakarkandi Pakora', [2, 'pcs', 'sliced']], ['moong_dal', 'Moong Dal Pakoda', [1, 'cup', 'soaked and coarsely ground']],
  ['cheese', 'Cheese Corn Pakora', [0.75, 'cup', 'grated']], ['pumpkin', 'Kaddu Pakora', [1.5, 'cup', 'grated']], ['zucchini', 'Zucchini Pakora', [1, 'pcs', 'sliced']], ['broccoli', 'Broccoli Pakora', [2, 'cup', 'florets']],
  ['raw_jackfruit', 'Kathal Pakora', [2, 'cup', 'boiled pieces']], ['bottle_gourd', 'Lauki Pakoda', [1.5, 'cup', 'grated and squeezed']], ['beetroot', 'Beetroot Pakoda', [1, 'cup', 'grated']],
];
const BATTERS = [
  { id: 'besan', n: '', lines: [['besan', 1, 'cup'], ['rice_flour', 2, 'tbsp']], desc: 'besan and rice flour' },
  { id: 'crispy', n: 'Crispy ', lines: [['besan', 0.5, 'cup'], ['cornflour', 0.25, 'cup'], ['rice_flour', 0.25, 'cup']], desc: 'besan, cornflour and rice flour' },
  { id: 'oats', n: 'Oats-Crusted ', lines: [['besan', 0.75, 'cup'], ['oats', 0.5, 'cup', 'coarsely powdered']], desc: 'besan and oats' },
  { id: 'ragi', n: 'Ragi ', lines: [['ragi_flour', 0.5, 'cup'], ['besan', 0.5, 'cup']], desc: 'ragi and besan' },
];
const pakora = {
  id: 'pakora',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['deep_fried', 'air_fryer', 'appe_pan'],
  *enumerate() { for (const p of PAKORA) for (const b of BATTERS) { if (p[0] === 'moong_dal' && b.id !== 'besan') continue; yield { p, b }; } },
  build(ctx) {
    const { p, b, method, diet } = ctx;
    const [pk, pn, pq, og] = p;
    if (og && diet === 'jain') throw new Invalid('onion');
    if (diet === 'vegan' && ['paneer', 'cheese'].includes(pk)) throw new Invalid('dairy');
    if (pk === 'bread' && diet === 'jain') { /* bread ok */ }
    C.guardMain(ctx, [pk].filter((k) => k !== 'onion'));
    if (method === 'appe_pan' && !['onion', 'methi_leaves', 'cabbage', 'mixed_veg', 'sweet_corn', 'moong_dal', 'cheese', 'pumpkin', 'bottle_gourd', 'beetroot', 'spinach'].includes(pk)) throw new Invalid('appe');
    const r = new Recipe(ctx);
    const name = `${b.n}${pn}`;
    const main = r.add(pk, ...pq);
    if (pk === 'cheese') r.add('sweet_corn', 0.75, 'cup');
    if (pk !== 'moong_dal') r.addAll(b.lines);
    r.addAll([['carom', 0.5, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['turmeric', 0.25, 'tsp'], ['hing', 0.25, 'tsp'], ['salt', 1, 'tsp']]);
    const shredded = ['onion', 'methi_leaves', 'cabbage', 'mixed_veg', 'sweet_corn', 'cheese', 'pumpkin', 'bottle_gourd', 'beetroot', 'moong_dal'].includes(pk);
    if (shredded) r.step(`Mix the ${main}${pk === 'cheese' ? ' and corn' : ''} with ${pk === 'moong_dal' ? 'the spices, green chilli and coriander' : b.desc}, the spices and just 2–3 tbsp water — the moisture from the ${pk === 'moong_dal' ? 'batter' : 'vegetable'} should bind it into a thick, clumpy mixture.`);
    else r.step(`Whisk the ${b.desc} with the spices and about ½ cup water into a smooth, thick batter that coats the back of a spoon.`);
    if (method === 'deep_fried') {
      r.add('oil', null, null, 'for deep-frying'); r.add('oil', 3, 'tbsp', 'absorbed while frying');
      r.step(`Heat oil for deep-frying until a drop of batter rises immediately. ${shredded ? 'Drop small, rough clusters' : `Dip the ${main} in the batter`} and fry in batches on medium heat until golden and crisp (4–5 minutes).`);
      r.step('Drain on kitchen paper.');
    } else if (method === 'air_fryer') {
      r.add('oil', 1, 'tbsp', 'for spraying');
      r.step(`Line the air fryer basket with parchment. ${shredded ? 'Place small flattened clusters' : `Dip the ${main} in a slightly thicker batter and place`} in a single layer, spray with oil and air fry at 190°C for 12–14 minutes, flipping halfway.`);
    } else {
      r.add('oil', 2, 'tbsp');
      r.step('Grease an appe pan, fill each cavity with the mixture, cover and cook on medium-low for 4 minutes per side, adding a few drops of oil, until golden.');
    }
    r.add('chaat_masala', 0.5, 'tsp');
    r.step('Sprinkle chaat masala over the hot pakoras.');
    const s = C.serve(r, ['Green Chutney', 'Masala Chai', 'Tomato Ketchup']);
    r.step(s.text);
    r.tip('A spoon of hot oil whisked into the batter makes pakoras extra crisp.');
    return {
      name, english_name: `${pn} (vegetable fritters)`, cuisine: 'North Indian', zone: 'North', state: null, course: 'Snack', category: 'Pakora',
      main_ingredient: pn.split(' ')[0], prep_time: 15, cook_time: method === 'air_fryer' ? 15 : 20, difficulty: 'Easy', spice_level: pk === 'green_chili' ? 4 : 2,
      pairs_with: s.pairs, flavour: 'crisp, monsoon-favourite', tags: ['pakora', 'snack', 'tea-time', 'monsoon', pk, b.id, ...(method === 'deep_fried' ? ['fried'] : [])],
    };
  },
};

// ---------------- Tikki / Cutlet ----------------
const TIKKIS = [
  ['aloo', 'Aloo Tikki', [['potato', 4, 'pcs', 'boiled and mashed']]], ['sweet_potato', 'Shakarkandi Tikki', [['sweet_potato', 3, 'pcs', 'boiled and mashed']]],
  ['raw_banana', 'Raw Banana Cutlet', [['raw_banana', 3, 'pcs', 'boiled and mashed']]], ['beetroot', 'Beetroot Cutlet', [['beetroot', 2, 'pcs', 'grated'], ['potato', 2, 'pcs', 'boiled']]],
  ['mixed_veg', 'Veg Cutlet', [['mixed_veg', 1.5, 'cup', 'boiled and mashed'], ['potato', 2, 'pcs', 'boiled']]], ['paneer', 'Paneer Tikki', [['paneer', 200, 'g', 'grated'], ['potato', 1, 'pcs', 'boiled']]],
  ['corn', 'Corn Tikki', [['sweet_corn', 1.5, 'cup', 'coarsely ground'], ['potato', 1, 'pcs', 'boiled']]], ['soya', 'Soya Cutlet', [['soya_chunks', 1, 'cup', 'boiled, squeezed and minced'], ['potato', 1, 'pcs', 'boiled']]],
  ['poha', 'Poha Cutlet', [['poha', 1, 'cup', 'rinsed'], ['potato', 2, 'pcs', 'boiled']]], ['oats', 'Oats Tikki', [['oats', 1, 'cup'], ['mixed_veg', 1, 'cup', 'grated']]],
  ['sabudana', 'Sabudana Tikki', [['sabudana', 1, 'cup', 'soaked'], ['potato', 2, 'pcs', 'boiled'], ['peanuts', 0.33, 'cup', 'crushed']]], ['hara_bhara', 'Hara Bhara Kebab', [['spinach', 2, 'cup', 'blanched'], ['peas', 1, 'cup'], ['potato', 2, 'pcs', 'boiled']]],
  ['rajma', 'Rajma Tikki', [['rajma', 1, 'cup', 'boiled and mashed']]], ['chana', 'Chana Tikki', [['chickpeas', 1, 'cup', 'boiled and mashed']]], ['sprouts', 'Sprouts Cutlet', [['moong_sprouts', 1.5, 'cup', 'steamed and ground']]],
  ['quinoa', 'Quinoa Tikki', [['quinoa', 0.75, 'cup', 'cooked'], ['potato', 1, 'pcs', 'boiled']]], ['matar', 'Matar Tikki', [['peas', 1.5, 'cup', 'boiled and mashed']]], ['yam', 'Suran Cutlet', [['yam', 300, 'g', 'boiled and mashed']]],
  ['lauki', 'Lauki Tikki', [['bottle_gourd', 2, 'cup', 'grated and squeezed'], ['besan', 0.33, 'cup']]], ['mushroom', 'Mushroom Galouti', [['mushroom', 300, 'g', 'finely chopped and dry-sautéed'], ['potato', 1, 'pcs', 'boiled']]],
  ['dal', 'Chana Dal Tikki', [['chana_dal', 0.75, 'cup', 'soaked and coarsely ground']]], ['makhana', 'Makhana Tikki', [['makhana', 1.5, 'cup', 'roasted and powdered'], ['potato', 2, 'pcs', 'boiled']]],
];
const COATINGS = [['plain', ''], ['breadcrumbs', 'Crispy '], ['semolina', 'Rava-Crusted '], ['oats', 'Oat-Crusted ']];
const tikki = {
  id: 'tikki',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['tawa', 'air_fryer', 'baked', 'deep_fried'],
  *enumerate() { for (const t of TIKKIS) for (const c of COATINGS) { if (t[0] === 'sabudana' && c[0] !== 'plain') continue; yield { t, c }; } },
  build(ctx) {
    const { t, c, method, diet } = ctx;
    if (diet === 'vegan' && t[2].some(([k]) => k === 'paneer')) throw new Invalid('dairy');
    if (diet === 'jain' && t[2].some(([k]) => ['potato', 'beetroot', 'sweet_potato', 'yam', 'mushroom'].includes(k))) throw new Invalid('root');
    const r = new Recipe(ctx);
    const name = `${c[1]}${t[1]}`;
    const m = r.addAll(t[2]);
    r.addAll([['green_chili', 2, 'pcs', 'finely chopped'], ['coriander_leaves', 3, 'tbsp', 'chopped'], ['chaat_masala', 1, 'tsp'], ['garam_masala', 0.5, 'tsp'], ['red_chili_powder', 0.5, 'tsp'], ['salt', 1, 'tsp']]);
    if (diet !== 'jain') r.add('ginger', 1, 'tsp', 'grated');
    if (t[0] !== 'sabudana' && t[0] !== 'oats') r.add('cornflour', 2, 'tbsp', 'or bread crumbs, to bind');
    r.step(`Mix the ${C.list(m)} with the spices, herbs${r.has('cornflour') ? ' and cornflour' : ''} into a firm dough. Taste and adjust salt.`);
    r.step('Divide into 12 portions and shape into smooth, 1 cm thick patties.');
    if (c[0] !== 'plain') { r.add(c[0], 0.5, 'cup', 'for coating'); r.step(`Roll each patty in ${r.n(c[0])} to coat evenly${c[0] === 'breadcrumbs' ? ' (dip in a thin cornflour slurry first for a sturdier crust)' : ''}.`); }
    r.step('Chill the patties for 15 minutes so they hold their shape.');
    if (method === 'tawa') { r.add('oil', 3, 'tbsp'); r.step('Shallow-fry on a hot tawa with a little oil on medium heat until deep golden and crisp on both sides (4 minutes per side).'); }
    else if (method === 'air_fryer') { r.add('oil', 1, 'tbsp', 'for brushing'); r.step('Brush the patties lightly with oil and air fry at 200°C for 12–15 minutes, flipping halfway.'); }
    else if (method === 'baked') { r.add('oil', 1, 'tbsp', 'for brushing'); r.step('Arrange on a lined baking tray, brush with oil and bake at 200°C for 20–25 minutes, flipping halfway.'); }
    else { r.add('oil', null, null, 'for deep-frying'); r.add('oil', 3, 'tbsp', 'absorbed while frying'); r.step('Deep-fry in medium-hot oil until golden brown; drain on kitchen paper.'); }
    const s = C.serve(r, ['Green Chutney', 'Sweet Tamarind Chutney', 'Ketchup']);
    r.step(s.text);
    r.tip('Make sure boiled vegetables are completely cool and dry — moist mixtures break while frying.');
    return {
      name, english_name: `${t[1]} (spiced patties)`, cuisine: 'North Indian', zone: 'North', state: null, course: 'Snack', category: 'Tikki & Cutlet',
      main_ingredient: t[1].split(' ')[0], prep_time: 25, cook_time: method === 'baked' ? 25 : 15, difficulty: 'Easy', spice_level: 2, pairs_with: s.pairs, flavour: null,
      tags: ['tikki', 'cutlet', 'snack', 'party', 'kids', t[0], c[0], ...(t[0] === 'sabudana' ? ['vrat'] : [])],
    };
  },
};

// ---------------- Tikka / Kebab ----------------
const TIKKA_MAINS = [['paneer', 'Paneer', [300, 'g', 'large cubes']], ['tofu', 'Tofu', [350, 'g', 'pressed and cubed']], ['mushroom', 'Mushroom', [300, 'g', 'whole']], ['soya_chunks', 'Soya Chaap-Style', [1.5, 'cup', 'boiled and squeezed']],
  ['cauliflower', 'Gobi', [400, 'g', 'large florets, blanched']], ['baby_corn', 'Baby Corn', [250, 'g', 'halved']], ['broccoli', 'Broccoli', [400, 'g', 'large florets, blanched']], ['potato', 'Aloo', [500, 'g', 'baby potatoes, par-boiled']],
  ['pineapple', 'Pineapple', [2, 'cup', 'chunks']], ['mixed_veg', 'Veg Seekh', [2, 'cup', 'finely grated'], 'seekh']];
const MARINADES = [
  { id: 'tandoori', n: 'Tandoori {m} Tikka', add: [['tandoori_masala', 2, 'tsp'], ['kashmiri_chili', 1.5, 'tsp']], spice: 3 },
  { id: 'malai', n: 'Malai {m} Tikka', add: [['cream', 3, 'tbsp'], ['cheese', 2, 'tbsp', 'grated'], ['cashew', 10, 'pcs', 'ground'], ['cardamom_powder', 0.25, 'tsp'], ['black_pepper', 0.5, 'tsp']], spice: 1, rich: true },
  { id: 'achari', n: 'Achari {m} Tikka', add: [['fennel', 1, 'tsp', 'crushed'], ['mustard_seeds', 0.5, 'tsp', 'crushed'], ['nigella', 0.5, 'tsp'], ['methi_seeds', 0.25, 'tsp', 'crushed'], ['mustard_oil', 1, 'tbsp']], spice: 3 },
  { id: 'hariyali', n: 'Hariyali {m} Tikka', add: [['mint', 0.5, 'cup'], ['coriander_leaves', 1, 'cup'], ['spinach', 0.5, 'cup'], ['green_chili', 3, 'pcs']], spice: 2, green: true },
  { id: 'pudina', n: 'Pudina {m} Tikka', add: [['mint', 1, 'cup'], ['green_chili', 2, 'pcs'], ['chaat_masala', 1, 'tsp']], spice: 2, green: true },
  { id: 'kali_mirch', n: 'Kali Mirch {m} Tikka', add: [['black_pepper', 1.5, 'tsp', 'coarsely crushed'], ['cream', 2, 'tbsp']], spice: 2 },
  { id: 'afghani', n: 'Afghani {m} Tikka', add: [['cream', 0.25, 'cup'], ['cashew', 12, 'pcs', 'ground'], ['green_cardamom', 4, 'pcs', 'powdered']], spice: 1, rich: true },
  { id: 'lasooni', n: 'Lasooni {m} Tikka', add: [['garlic', 10, 'pcs', 'crushed'], ['kashmiri_chili', 1, 'tsp']], spice: 2, og: true },
  { id: 'ajwaini', n: 'Ajwaini {m} Tikka', add: [['carom', 1, 'tsp'], ['kashmiri_chili', 1, 'tsp']], spice: 2 },
  { id: 'peri_peri', n: 'Peri Peri {m} Tikka', add: [['kashmiri_chili', 2, 'tsp'], ['dry_red_chili', 3, 'pcs', 'crushed'], ['lemon', 1, 'tbsp']], spice: 4 },
  { id: 'kashmiri', n: 'Kashmiri {m} Tikka', add: [['kashmiri_chili', 2, 'tsp'], ['fennel_powder', 1, 'tsp'], ['dry_ginger', 0.5, 'tsp']], spice: 2 },
  { id: 'amritsari', n: 'Amritsari {m} Tikka', add: [['carom', 0.5, 'tsp'], ['besan', 2, 'tbsp', 'roasted'], ['red_chili_powder', 1.5, 'tsp'], ['amchur', 1, 'tsp']], spice: 3 },
];
const tikka = {
  id: 'tikka',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['baked_default', 'air_fryer', 'tawa'],
  *enumerate() { for (const m of TIKKA_MAINS) for (const mar of MARINADES) { if (m[3] === 'seekh' && !['tandoori', 'hariyali', 'achari', 'malai'].includes(mar.id)) continue; yield { m, mar }; } },
  build(ctx) {
    const { m, mar, method, diet } = ctx;
    if (mar.og && (diet === 'jain' || diet === 'nog')) throw new Invalid('garlic marinade');
    if (diet === 'vegan' && (m[0] === 'paneer' || mar.rich)) throw new Invalid('dairy');
    C.guardMain(ctx, [m[0]]);
    const r = new Recipe(ctx);
    const seekh = m[3] === 'seekh';
    const name = seekh ? mar.n.replace('{m} Tikka', 'Veg Seekh Kebab') : mar.n.replace('{m}', m[1]);
    const main = r.add(m[0], ...m[2]);
    if (seekh) { r.add('potato', 1, 'pcs', 'boiled'); r.add('breadcrumbs', 0.5, 'cup'); r.add('cashew', 8, 'pcs', 'chopped'); }
    const y = r.add('hung_curd', 0.75, 'cup');
    r.add('besan', 1, 'tbsp', 'roasted');
    r.add('salt', 1, 'tsp'); r.add('lemon', 1, 'tbsp'); r.add('turmeric', 0.25, 'tsp'); r.add('garam_masala', 0.5, 'tsp');
    if (diet === 'regular' || diet === 'vegan') r.add('ginger_garlic_paste', 1, 'tbsp'); else if (diet === 'nog') r.add('ginger', 1, 'tbsp', 'grated');
    const extra = r.addAll(mar.add);
    if (mar.green) r.pre('Grind the herbs and green chillies to a smooth paste with a splash of lemon juice.');
    r.pre(`Whisk the ${y} with roasted besan, ${C.list(extra.slice(0, 3))}, ${diet === 'regular' || diet === 'vegan' ? 'ginger-garlic paste, ' : diet === 'nog' ? 'ginger, ' : ''}lemon juice, garam masala and salt into a thick marinade.`);
    if (seekh) r.pre(`Mix the grated vegetables with mashed potato, breadcrumbs, cashews and 3 tbsp of the marinade into a firm mixture; shape into long kebabs around skewers.`);
    else {
      if (!['pineapple', 'mixed_veg'].includes(m[0])) { r.add('capsicum', 1, 'pcs', 'cut into squares'); if (diet === 'regular' || diet === 'vegan') r.add('onion', 1, 'pcs', 'cut into petals'); }
      r.pre(`Coat the ${main}${r.has('capsicum') ? ` and ${r.has('onion') ? 'onion and ' : ''}capsicum` : ''} in the marinade and refrigerate for at least 1 hour (overnight is best).`);
      r.step('Thread onto skewers, alternating with the vegetables.');
    }
    r.add('oil', 2, 'tbsp', 'or melted butter, for basting');
    if (method === 'baked_default') r.step('Arrange the skewers on a rack over a tray. Bake in a preheated oven at 230°C for 15–18 minutes, basting with oil and turning once, until charred at the edges.');
    else if (method === 'air_fryer') r.step('Place the skewers in the air fryer, brush with oil and air fry at 200°C for 10–12 minutes, turning halfway, until lightly charred.');
    else r.step('Cook on a hot greased tawa or grill pan on medium-high heat, turning every 2 minutes and basting with oil, until charred on all sides (8–10 minutes).');
    r.add('chaat_masala', 1, 'tsp');
    r.step('Sprinkle with chaat masala and a squeeze of lemon.');
    const s = C.serve(r, ['Mint Chutney', 'Lemon Wedges', 'Lachha Paratha']);
    r.step(s.text);
    r.tip('Hung curd must be very thick, or the marinade slides off and the tikka will not char.');
    return {
      name, english_name: `${m[1]} ${mar.id.replace(/_/g, ' ')} skewers`, cuisine: 'North Indian (Tandoori)', zone: 'North', state: null, course: 'Starter', category: seekh ? 'Kebab' : 'Tikka',
      main_ingredient: m[1], prep_time: 20, marinate_time: 60, cook_time: 20, difficulty: 'Medium', spice_level: mar.spice, pairs_with: s.pairs, flavour: 'smoky, charred',
      tags: ['tikka', 'tandoori', 'starter', 'party', 'high-protein', m[0], mar.id],
    };
  },
};

// ---------------- Samosa / Kachori ----------------
const FILL = [['aloo', 'Aloo', [['potato', 4, 'pcs', 'boiled and crumbled'], ['peas', 0.5, 'cup']]], ['matar', 'Matar', [['peas', 2, 'cup', 'coarsely crushed']]], ['paneer', 'Paneer', [['paneer', 200, 'g', 'crumbled'], ['capsicum', 0.5, 'pcs']]],
  ['mixed_veg', 'Mix Veg', [['mixed_veg', 2, 'cup', 'finely chopped']]], ['pyaz', 'Pyaz', [['onion', 3, 'pcs', 'finely chopped'], ['besan', 2, 'tbsp']], true], ['moong_dal', 'Moong Dal', [['moong_dal', 0.75, 'cup', 'soaked and coarsely ground']]],
  ['corn_cheese', 'Corn Cheese', [['sweet_corn', 1, 'cup'], ['cheese', 0.75, 'cup']]], ['soya', 'Soya Keema', [['soya_chunks', 1, 'cup', 'minced']]], ['mushroom', 'Mushroom', [['mushroom', 250, 'g', 'chopped']]],
  ['gobi', 'Gobi Matar', [['cauliflower', 1.5, 'cup', 'finely chopped'], ['peas', 0.5, 'cup']]], ['noodle', 'Noodle', [['noodles', 1, 'pcs', 'boiled'], ['cabbage', 1, 'cup', 'shredded'], ['soy_sauce', 1, 'tbsp']]], ['chana_dal', 'Chana Dal', [['chana_dal', 0.75, 'cup', 'soaked, boiled al dente']]]];
const SHAPES = [['samosa', 'Samosa'], ['mini_samosa', 'Mini Samosa'], ['kachori', 'Kachori'], ['patti', 'Patti Samosa']];
const samosa = {
  id: 'samosa_kachori',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['deep_fried', 'air_fryer', 'baked'],
  *enumerate() { for (const f of FILL) for (const sh of SHAPES) { if (sh[0] === 'kachori' && ['noodle', 'paneer', 'corn_cheese'].includes(f[0])) continue; if (sh[0] === 'patti' && ['moong_dal', 'chana_dal'].includes(f[0])) continue; yield { f, sh }; } },
  build(ctx) {
    const { f, sh, method, diet } = ctx;
    if (f[3] && diet === 'jain') throw new Invalid('onion');
    if (diet === 'vegan' && f[2].some(([k]) => ['paneer', 'cheese'].includes(k))) throw new Invalid('dairy');
    if (diet === 'jain' && f[2].some(([k]) => ['potato', 'mushroom'].includes(k))) throw new Invalid('root');
    const r = new Recipe(ctx);
    const name = sh[0] === 'kachori' ? (f[0] === 'moong_dal' ? 'Khasta Moong Dal Kachori' : f[0] === 'pyaz' ? 'Pyaz Kachori' : `${f[1]} Kachori`) : `${f[1]} ${sh[1]}`;
    const isKachori = sh[0] === 'kachori';
    if (sh[0] === 'patti') { r.add('maida', 1, 'cup'); r.pre('Make thin patti sheets: knead maida with water and salt, roll thin rounds, half-cook on a tawa, stack and cut into strips (or use ready samosa patti).'); }
    else { r.add('maida', 2, 'cup'); r.add(isKachori ? 'ghee' : 'oil', 4, 'tbsp', 'for moyan'); r.add('carom', 0.5, 'tsp'); r.add('salt', 0.5, 'tsp'); r.pre(`Rub the ${r.n(isKachori ? 'ghee' : 'oil')} into the maida with ajwain and salt until it holds shape when pressed (this makes it ${isKachori ? 'flaky' : 'crisp'}). Knead into a stiff dough with cold water and rest 30 minutes.`); }
    const fl = r.addAll(f[2]);
    r.addAll([['fennel', 1, 'tsp', 'crushed'], ['coriander_powder', 1, 'tsp'], ['amchur', 1, 'tsp'], ['garam_masala', 0.5, 'tsp'], ['green_chili', 2, 'pcs'], ['salt', 0.75, 'tsp'], ['hing', 0.25, 'tsp']]);
    if (diet !== 'jain') r.add('ginger', 1, 'tsp', 'grated');
    r.pre(`For the filling, sauté the crushed fennel and spices in 1 tbsp oil, add the ${C.list(fl)} and cook until dry. Cool completely.`);
    if (isKachori) r.step('Roll a dough ball into a 3-inch disc, fill with a spoonful of stuffing, seal the edges and flatten gently into a round.');
    else if (sh[0] === 'patti') r.step('Fold each patti strip into a triangular cone, fill with stuffing and seal with a maida-water paste.');
    else r.step(`Roll a dough ball into an oval, cut in half, form each half into a cone, fill with ${sh[0] === 'mini_samosa' ? 'a teaspoon' : 'two tablespoons'} of stuffing and seal the edges with water.`);
    if (method === 'deep_fried') { r.add('oil', null, null, 'for deep-frying'); r.add('oil', 3, 'tbsp', 'absorbed while frying'); r.step(`Fry in oil on low-medium heat for ${isKachori ? 12 : 10}–15 minutes, turning occasionally, until the crust is golden and blistered. Low heat is the secret to a ${isKachori ? 'khasta, hollow kachori' : 'crisp, bubbly samosa'}.`); }
    else if (method === 'air_fryer') { r.add('oil', 1, 'tbsp', 'for brushing'); r.step('Brush with oil and air fry at 180°C for 15–18 minutes, flipping halfway, until golden.'); }
    else { r.add('oil', 1, 'tbsp', 'for brushing'); r.step('Brush with oil and bake at 190°C for 25–30 minutes until golden and crisp.'); }
    const s = C.serve(r, ['Sweet Tamarind Chutney', 'Green Chutney', 'Masala Chai']);
    r.step(s.text);
    r.tip('Never fry on high heat — the shell browns before it crisps and turns soft once cool.');
    return {
      name, english_name: `${f[1]} stuffed pastry (${sh[1].toLowerCase()})`, cuisine: isKachori ? 'Rajasthani' : 'North Indian', zone: isKachori ? 'West' : 'North', state: null, course: 'Snack', category: isKachori ? 'Kachori' : 'Samosa',
      main_ingredient: f[1], prep_time: 45, cook_time: 30, difficulty: 'Hard', spice_level: 3, pairs_with: s.pairs, flavour: 'flaky, spiced',
      tags: ['samosa', 'snack', 'tea-time', 'party', f[0], sh[0], ...(method === 'deep_fried' ? ['fried'] : [])],
    };
  },
};

// ---------------- Gujarati farsan: dhokla, muthiya, handvo ----------------
const DHOKLA = [['khaman', 'Khaman Dhokla', [['besan', 1.5, 'cup'], ['citric_acid', 0.5, 'tsp'], ['sugar', 1, 'tbsp']]], ['white', 'White Dhokla (Idada)', [['idli_rice', 1, 'cup'], ['urad_dal', 0.33, 'cup']], true],
  ['rava', 'Rava Dhokla', [['semolina', 1, 'cup'], ['curd', 0.5, 'cup']]], ['moong', 'Moong Dal Dhokla', [['moong_dal', 1, 'cup', 'soaked and ground']]], ['oats', 'Oats Dhokla', [['oats', 1, 'cup', 'powdered'], ['semolina', 0.25, 'cup'], ['curd', 0.5, 'cup']]],
  ['sandwich', 'Sandwich Dhokla', [['idli_rice', 1, 'cup'], ['urad_dal', 0.33, 'cup'], ['green_chutney', 3, 'tbsp']], true], ['palak', 'Palak Dhokla', [['besan', 1, 'cup'], ['spinach', 1, 'cup', 'puréed']]],
  ['corn', 'Corn Dhokla', [['sweet_corn', 1, 'cup', 'ground'], ['semolina', 0.5, 'cup']]], ['millet', 'Millet Dhokla', [['foxtail_millet', 1, 'cup'], ['urad_dal', 0.25, 'cup']], true], ['khatta', 'Khatta Dhokla', [['idli_rice', 1, 'cup'], ['chana_dal', 0.33, 'cup'], ['curd', 0.5, 'cup']], true],
  ['masoor', 'Masoor Dal Dhokla', [['masoor_dal', 1, 'cup', 'soaked and ground']]], ['khandvi', 'Khandvi', [['besan', 1, 'cup'], ['curd', 1, 'cup']], false, true]];
const dhokla = {
  id: 'dhokla',
  diets: ['regular', 'vegan'],
  methods: (b) => (b.d[4] ? ['stovetop', 'microwave'] : ['steamed', 'instant_pot', 'microwave']),
  *enumerate() { for (const d of DHOKLA) yield { d }; },
  build(ctx) {
    const { d, method } = ctx;
    const r = new Recipe(ctx);
    const l = r.addAll(d[2]);
    r.add('salt', 1, 'tsp'); r.add('turmeric', 0.25, 'tsp'); r.add('ginger', 1, 'tsp', 'paste'); r.add('green_chili', 2, 'pcs', 'paste');
    if (d[4]) {
      r.step(`Whisk the besan, ${r.n('curd')}, 2 cups water, turmeric, ginger-chilli paste and salt until silky.`);
      r.step(method === 'microwave' ? 'Microwave the batter in a large bowl for 6–7 minutes, whisking every 90 seconds, until it thickens to a smooth paste.' : 'Cook the batter in a non-stick pan on medium heat, stirring continuously, for 10–12 minutes until very thick.');
      r.step('Quickly spread the hot mixture very thinly on the back of greased steel plates. Cool for 5 minutes, cut into strips and roll tightly.');
    } else {
      if (d[3]) r.pre('Soak the rice and dal for 5 hours, grind to a slightly coarse batter and ferment for 8–10 hours.');
      else r.pre(`Mix ${C.list(l)} with water into a thick batter and rest 15 minutes.`);
      r.add('fruit_salt', 1, 'tsp');
      r.step('Stir in the ginger-chilli paste, turmeric and salt. Just before steaming, sprinkle the fruit salt with a teaspoon of water and stir gently — the batter will turn frothy.');
      if (method === 'instant_pot') r.step('Pour into a greased tin, place on the trivet with 1 cup water and steam (vent open) for 15 minutes.');
      else if (method === 'microwave') r.step('Pour into a greased microwave-safe dish and microwave on high for 4–5 minutes; rest 2 minutes.');
      else r.step('Pour into a greased thali and steam for 15–18 minutes until a knife comes out clean.');
      if (d[0] === 'sandwich') r.step('Steam half the batter, spread green chutney on top, pour over the remaining batter and steam again.');
    }
    const fat = r.add('oil', 2, 'tbsp');
    const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['sesame', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['green_chili', 2, 'pcs', 'slit'], ['hing', 0.25, 'tsp']]);
    if (d[0] === 'khaman') { r.add('sugar', 1, 'tbsp', 'for tempering water'); r.add('lemon', 1, 'tbsp'); }
    r.step(`Temper ${C.list(t)} in the ${fat}${d[0] === 'khaman' ? ', add ½ cup water with sugar and lemon juice, bring to a boil' : ''} and pour evenly over the ${d[4] ? 'khandvi rolls' : 'dhokla'}.`);
    r.add('coconut', 2, 'tbsp'); r.add('coriander_leaves', 2, 'tbsp');
    const s = C.serve(r, ['Green Chutney', 'Fried Green Chillies'], 'Garnish with coconut and coriander and serve');
    r.step(s.text);
    r.tip(d[4] ? 'Test a little paste on a plate — if it spreads and sets smoothly, it is ready.' : 'Do not open the steamer for the first 10 minutes or the dhokla may sink.');
    return {
      name: d[1], english_name: `${d[1]} (Gujarati steamed snack)`, cuisine: 'Gujarati', zone: 'West', state: 'Gujarat', course: 'Snack', category: d[4] ? 'Khandvi' : 'Dhokla',
      main_ingredient: l[0], prep_time: 15, cook_time: 25, ferment_time: d[3] ? 540 : 0, difficulty: d[4] ? 'Hard' : 'Medium', spice_level: 1, pairs_with: s.pairs, flavour: 'spongy, sweet-tangy',
      tags: ['dhokla', 'farsan', 'gujarati', 'steamed', 'snack', 'breakfast', d[0]],
    };
  },
};

const MUTHIA_G = [['methi_leaves', 'Methi'], ['bottle_gourd', 'Dudhi'], ['spinach', 'Palak'], ['cabbage', 'Kobi'], ['mixed_veg', 'Mix Veg'], ['radish', 'Mooli']];
const MUTHIA_F = [['wheat', 'Wheat', [['wheat_flour', 0.75, 'cup'], ['besan', 0.5, 'cup'], ['semolina', 2, 'tbsp']]], ['jowar', 'Jowar', [['jowar_flour', 0.75, 'cup'], ['besan', 0.5, 'cup']]], ['bajra', 'Bajra', [['bajra_flour', 0.75, 'cup'], ['besan', 0.5, 'cup']]], ['rice', 'Rice Flour', [['rice_flour', 0.75, 'cup'], ['besan', 0.5, 'cup']]]];
const muthia = {
  id: 'muthia',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['steamed', 'air_fryer'],
  *enumerate() { for (const g of MUTHIA_G) for (const f of MUTHIA_F) yield { g, f }; },
  build(ctx) {
    const { g, f, method } = ctx;
    C.guardMain(ctx, [g[0]]);
    const r = new Recipe(ctx);
    const name = `${f[0] === 'wheat' ? '' : `${f[1]} `}${g[1]} Muthia`;
    const v = r.add(g[0], 1.5, 'cup', 'grated or finely chopped');
    r.addAll(f[2]);
    r.addAll([['curd', 2, 'tbsp'], ['sugar', 1, 'tbsp'], ['lemon', 1, 'tbsp'], ['turmeric', 0.25, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['green_chili', 2, 'pcs', 'paste'], ['baking_soda', 0.25, 'tsp'], ['salt', 1, 'tsp'], ['oil', 1, 'tbsp']]);
    if (ctx.diet !== 'jain') r.add('ginger', 1, 'tsp', 'paste');
    r.step(`Combine the ${v} with the flours, ${r.n('curd')}, sugar, lemon, spices, oil and salt. Knead into a soft dough without adding water (the vegetable releases moisture).`);
    r.step('Shape into 2–3 cylindrical logs.');
    if (method === 'air_fryer') r.step('Slice the logs into 1 cm rounds, brush with oil and air fry at 190°C for 12 minutes until crisp.');
    else r.step('Steam the logs in a greased steamer for 20–25 minutes until a knife comes out clean. Cool and slice into rounds.');
    const fat = r.add('oil', 2, 'tbsp', 'for tempering');
    const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['sesame', 1, 'tbsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']]);
    r.step(`Temper ${C.list(t)} in the ${fat}, add the sliced muthia and toss until lightly crisp.`);
    r.add('coriander_leaves', 2, 'tbsp');
    const s = C.serve(r, ['Green Chutney', 'Masala Chai']);
    r.step(`Garnish with coriander. ${s.text}`);
    r.tip('Muthia also go into Undhiyu — make extra and freeze them.');
    return {
      name, english_name: `${g[1]} steamed dumplings`, cuisine: 'Gujarati', zone: 'West', state: 'Gujarat', course: 'Snack', category: 'Muthia', main_ingredient: g[1],
      prep_time: 20, cook_time: method === 'air_fryer' ? 15 : 30, difficulty: 'Medium', spice_level: 2, pairs_with: s.pairs, flavour: 'sweet-spicy, steamed', tags: ['muthia', 'farsan', 'gujarati', 'steamed', g[0], f[0]],
    };
  },
};

// ---------------- Vada ----------------
const VADAS = [['medu', 'Medu Vada', [['urad_dal', 1, 'cup', 'soaked 4 hours']], 'South Indian'], ['sambar', 'Sambar Vada', [['urad_dal', 1, 'cup', 'soaked 4 hours'], ['toor_dal', 0.5, 'cup']], 'South Indian'],
  ['dahi', 'Dahi Vada', [['urad_dal', 1, 'cup', 'soaked 4 hours'], ['curd', 2, 'cup', 'whisked with sugar'], ['imli_chutney', 3, 'tbsp']], 'North Indian'], ['masala', 'Masala Vada (Paruppu Vadai)', [['chana_dal', 1, 'cup', 'soaked 2 hours'], ['fennel', 1, 'tsp']], 'South Indian'],
  ['batata', 'Batata Vada', [['potato', 4, 'pcs', 'boiled and mashed'], ['besan', 1, 'cup', 'for batter']], 'Maharashtrian'], ['sabudana', 'Sabudana Vada', [['sabudana', 1, 'cup', 'soaked'], ['potato', 2, 'pcs', 'boiled'], ['peanuts', 0.5, 'cup', 'crushed'], ['rock_salt', 1, 'tsp']], 'Maharashtrian'],
  ['rava', 'Rava Vada', [['semolina', 1, 'cup'], ['curd', 0.5, 'cup']], 'South Indian'], ['moong', 'Moong Dal Vada', [['moong_dal', 1, 'cup', 'soaked 3 hours']], 'North Indian'],
  ['ambode', 'Ambode (Dal Vada)', [['chana_dal', 0.75, 'cup', 'soaked'], ['dill', 0.25, 'cup']], 'Karnataka'], ['thavala', 'Thavala Vadai', [['idli_rice', 0.25, 'cup'], ['chana_dal', 0.25, 'cup'], ['toor_dal', 0.25, 'cup'], ['moong_dal', 0.25, 'cup']], 'Tamil'],
  ['maddur', 'Maddur Vada', [['rice_flour', 0.5, 'cup'], ['semolina', 0.25, 'cup'], ['maida', 0.25, 'cup']], 'Karnataka', true], ['keerai', 'Keerai Vadai', [['urad_dal', 1, 'cup', 'soaked'], ['spinach', 1, 'cup', 'chopped']], 'Tamil'],
  ['cabbage', 'Cabbage Vada', [['chana_dal', 1, 'cup', 'soaked'], ['cabbage', 1, 'cup', 'shredded']], 'South Indian'], ['dahi_bhalla', 'Dahi Bhalla', [['urad_dal', 0.75, 'cup', 'soaked'], ['moong_dal', 0.25, 'cup', 'soaked'], ['curd', 2, 'cup'], ['imli_chutney', 3, 'tbsp'], ['green_chutney', 2, 'tbsp']], 'Punjabi']];
const vada = {
  id: 'vada',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['deep_fried', 'appe_pan', 'air_fryer'],
  *enumerate() { for (const v of VADAS) yield { v }; },
  build(ctx) {
    const { v, method, diet } = ctx;
    if (v[4] && diet === 'jain') throw new Invalid('onion');
    if (diet === 'vegan' && v[2].some(([k]) => k === 'curd')) throw new Invalid('dahi');
    if (diet === 'jain' && v[2].some(([k]) => k === 'potato')) throw new Invalid('potato');
    if (method === 'air_fryer' && ['medu', 'sambar', 'dahi', 'dahi_bhalla'].includes(v[0])) throw new Invalid('batter vada');
    const r = new Recipe(ctx);
    const name = v[1];
    const l = r.addAll(v[2].filter(([k]) => !['curd', 'imli_chutney', 'green_chutney'].includes(k)));
    r.addAll([['green_chili', 2, 'pcs', 'chopped'], ['curry_leaves', 1, 'sprig', 'chopped'], ['ginger', 1, 'tsp', 'chopped'], ['black_pepper', 0.5, 'tsp', 'crushed'], ['salt', 1, 'tsp']]);
    if (diet === 'regular' && !['dahi', 'dahi_bhalla', 'sabudana'].includes(v[0])) r.add('onion', 1, 'pcs', 'finely chopped');
    r.step(['batata'].includes(v[0]) ? 'Temper the mashed potatoes with mustard seeds, curry leaves, green chillies, ginger and turmeric; shape into balls. Make a thick besan batter with salt and a pinch of soda.'
      : ['sabudana'].includes(v[0]) ? 'Mix the soaked sabudana, mashed potato, crushed peanuts, green chillies and rock salt into a dough; shape into flat discs.'
        : ['rava', 'maddur'].includes(v[0]) ? `Mix ${C.list(l)} with the spices${r.has('onion') ? ', onion' : ''} and a little water or curd into a stiff dough; rest 15 minutes and shape into flat discs.`
          : `Drain the soaked dal and grind with minimal water to a ${['medu', 'dahi', 'dahi_bhalla', 'keerai', 'sambar'].includes(v[0]) ? 'thick, fluffy batter — beat it with your hand for 3 minutes to incorporate air' : 'coarse, thick paste'}. Mix in the chopped aromatics${r.has('onion') ? ', onion' : ''}${l.length > 1 ? ` and ${l.slice(1).join(', ')}` : ''}.`);
    if (method === 'deep_fried') {
      r.add('oil', null, null, 'for deep-frying'); r.add('oil', 3, 'tbsp', 'absorbed while frying');
      r.step(`With wet hands, shape portions into ${v[0] === 'medu' || v[0] === 'sambar' || v[0] === 'keerai' ? 'doughnut-shaped vadas with a hole in the centre' : 'flat discs or balls'}${v[0] === 'batata' ? ' (dip the potato balls in the besan batter)' : ''} and fry in medium-hot oil until deep golden and crisp.`);
    } else if (method === 'appe_pan') { r.add('oil', 2, 'tbsp'); r.step('Spoon the mixture into a greased appe pan, cover and cook 4 minutes per side on medium-low, until golden all over.'); }
    else { r.add('oil', 1, 'tbsp', 'for brushing'); r.step('Shape into flat discs, brush with oil and air fry at 190°C for 14–16 minutes, flipping halfway.'); }
    if (v[0] === 'sambar') { r.add('sambar_powder', 1, 'tbsp'); r.add('tamarind', 1, 'tsp'); r.step('Soak the hot vadas in hot sambar for 10 minutes before serving.'); }
    if (v[0] === 'dahi' || v[0] === 'dahi_bhalla') {
      r.addAll(v[2].filter(([k]) => ['curd', 'imli_chutney', 'green_chutney'].includes(k)));
      r.add('sugar', 2, 'tbsp'); r.add('cumin_powder', 1, 'tsp'); r.add('red_chili_powder', 0.5, 'tsp');
      r.step('Soak the fried vadas in warm salted water for 20 minutes, squeeze gently and arrange in a dish. Pour over chilled sweetened curd, drizzle with chutneys and sprinkle roasted cumin and chilli powder.');
    }
    const s = C.serve(r, v[0].startsWith('dahi') ? ['Chilled, as a chaat'] : v[0] === 'batata' ? ['Pav', 'Dry Coconut Chutney', 'Fried Green Chillies'] : ['Coconut Chutney', 'Sambar']);
    r.step(s.text);
    r.tip('Grind urad dal with ice-cold water and minimal liquid for the fluffiest vadas.');
    return {
      name, english_name: `${v[1]} (Indian savoury fritter)`, cuisine: v[3], zone: ['Maharashtrian'].includes(v[3]) ? 'West' : ['North Indian', 'Punjabi'].includes(v[3]) ? 'North' : 'South', state: null,
      course: 'Snack', category: 'Vada', main_ingredient: l[0], prep_time: 20, soak_time: v[2][0][2] && v[2][0][2].includes('soak') ? 240 : 0, cook_time: 25, difficulty: 'Medium', spice_level: 2,
      pairs_with: s.pairs, flavour: null, tags: ['vada', 'snack', 'tea-time', v[0], ...(v[0] === 'sabudana' ? ['vrat'] : [])],
    };
  },
};

// ---------------- Roasted snacks ----------------
const ROAST_BASES = [['makhana', 'Makhana', [3, 'cup']], ['black_chana', 'Roasted Chana', [1.5, 'cup', 'soaked overnight and pat dry']], ['peanuts', 'Peanuts', [1.5, 'cup', 'raw']], ['poha', 'Poha Chivda', [3, 'cup', 'thin poha']],
  ['puffed_rice', 'Murmura', [4, 'cup']], ['oats', 'Oats Namkeen', [2, 'cup']], ['chickpeas', 'Crispy Chickpeas', [1.5, 'cup', 'boiled and dried']], ['cashew', 'Masala Cashews', [1.5, 'cup']], ['almond', 'Masala Almonds', [1.5, 'cup']], ['soya_chunks', 'Soya Chunk Crunchies', [1.5, 'cup', 'boiled and squeezed']]];
const FLAVOURS = [['masala', 'Masala', [['red_chili_powder', 1, 'tsp'], ['chaat_masala', 1, 'tsp'], ['turmeric', 0.25, 'tsp']]], ['peri_peri', 'Peri Peri', [['kashmiri_chili', 1.5, 'tsp'], ['dry_red_chili', 2, 'pcs', 'crushed'], ['amchur', 0.5, 'tsp']]],
  ['pudina', 'Pudina', [['mint', 2, 'tbsp', 'dried and powdered'], ['chaat_masala', 1, 'tsp']]], ['salt_pepper', 'Salt & Pepper', [['black_pepper', 1, 'tsp']]], ['chaat', 'Chatpata', [['chaat_masala', 1.5, 'tsp'], ['amchur', 0.5, 'tsp'], ['black_salt', 0.5, 'tsp']]],
  ['tandoori', 'Tandoori', [['tandoori_masala', 1.5, 'tsp']]], ['cheese', 'Cheesy', [['cheese', 2, 'tbsp', 'powdered or grated']]], ['curry_leaf', 'Curry Leaf', [['curry_leaves', 3, 'sprig'], ['dry_red_chili', 2, 'pcs']]],
  ['jaggery', 'Gud (Jaggery-Coated)', [['jaggery', 0.33, 'cup'], ['dry_ginger', 0.25, 'tsp']], true], ['hing_jeera', 'Hing-Jeera', [['hing', 0.25, 'tsp'], ['cumin', 1, 'tsp']]]];
const roasted = {
  id: 'roasted_snack',
  diets: ['regular', 'vegan'],
  methods: () => ['stovetop', 'air_fryer', 'microwave'],
  *enumerate() { for (const b of ROAST_BASES) for (const f of FLAVOURS) { if (b[0] === 'poha' && f[0] === 'jaggery') continue; yield { b, f }; } },
  build(ctx) {
    const { b, f, method, diet } = ctx;
    if (diet === 'vegan' && f[0] === 'cheese') throw new Invalid('cheese');
    const r = new Recipe(ctx);
    const name = `${f[1]} ${b[1]}`;
    const main = r.add(b[0], ...b[2]);
    const fl = r.addAll(f[2]);
    r.add(diet === 'vegan' ? 'oil' : 'ghee', 1, 'tbsp'); r.add('salt', 0.5, 'tsp');
    if (f[3]) {
      r.step(`Roast the ${main} in a dry pan until crisp; keep aside.`);
      r.step('Melt the jaggery with 1 tbsp water and a little ghee until it reaches the soft-ball stage (a drop in water forms a soft ball). Add dry ginger.');
      r.step(`Toss in the roasted ${main} and stir quickly until coated; spread on a greased plate to set and break apart once cool.`);
    } else {
      if (method === 'air_fryer') r.step(`Toss the ${main} with a little oil or ghee and air fry at 170°C for 8–15 minutes, shaking every few minutes, until crunchy.`);
      else if (method === 'microwave') r.step(`Spread the ${main} on a microwave-safe plate with a little ghee and microwave in 1-minute bursts, stirring in between, until crisp (4–6 minutes).`);
      else r.step(`Roast the ${main} in a heavy pan with the ghee on low heat, stirring constantly, for 8–12 minutes until crunchy.`);
      r.step(`While hot, toss with ${C.list(fl)} and salt until evenly coated.`);
    }
    r.step('Cool completely and store in an airtight jar for up to 2 weeks.');
    r.tip(`Test one piece after cooling — if it isn't crunchy, roast for a few more minutes.`);
    return {
      name, english_name: `${f[1]} roasted ${b[1].toLowerCase()}`, cuisine: 'Pan-Indian', zone: 'Pan-India', state: null, course: 'Snack', category: 'Roasted Snack', main_ingredient: b[1],
      prep_time: 5, cook_time: 15, difficulty: 'Easy', spice_level: ['peri_peri', 'masala'].includes(f[0]) ? 3 : 1, pairs_with: ['Masala Chai'], flavour: 'crunchy',
      tags: ['snack', 'healthy-snack', 'tea-time', 'travel-food', 'make-ahead', b[0], f[0]],
    };
  },
};

module.exports = [pakora, tikki, tikka, samosa, dhokla, muthia, vada, roasted];
