'use strict';
const { Recipe, Invalid, fmtQty } = require('../recipe');
const C = require('../common');

// grains: key, name, water ratio, pressure whistles, IP minutes, open-pot minutes
const GRAINS = {
  basmati: { key: 'basmati_rice', n: 'Basmati', label: '', ratio: 1.75, pc: 2, ip: 6, pot: 15, soak: 20 },
  sona: { key: 'sona_masoori', n: 'Sona Masoori', label: '', ratio: 2.25, pc: 3, ip: 8, pot: 18, soak: 15 },
  brown: { key: 'brown_rice', n: 'Brown Rice', label: 'Brown Rice ', ratio: 2.5, pc: 5, ip: 22, pot: 40, soak: 60 },
  foxtail: { key: 'foxtail_millet', n: 'Foxtail Millet', label: 'Foxtail Millet ', ratio: 2.5, pc: 3, ip: 10, pot: 20, soak: 120, millet: true },
  little: { key: 'little_millet', n: 'Little Millet', label: 'Little Millet ', ratio: 2.5, pc: 3, ip: 10, pot: 20, soak: 120, millet: true },
  kodo: { key: 'kodo_millet', n: 'Kodo Millet', label: 'Kodo Millet ', ratio: 2.5, pc: 3, ip: 10, pot: 22, soak: 180, millet: true },
  quinoa: { key: 'quinoa', n: 'Quinoa', label: 'Quinoa ', ratio: 1.75, pc: 1, ip: 1, pot: 15, soak: 0, rinse: true },
  samak: { key: 'samak_rice', n: 'Samak Rice', label: 'Samak Rice ', ratio: 2, pc: 2, ip: 4, pot: 12, soak: 20, vrat: true },
  dalia: { key: 'dalia', n: 'Dalia', label: 'Dalia ', ratio: 2.5, pc: 3, ip: 8, pot: 20, soak: 0 },
};

// ---------------- Pulao ----------------
const PULAO_VEG = [
  ['peas', 'Matar', [1, 'cup']], ['mixed_veg', 'Veg', [2, 'cup', 'diced']], ['mushroom', 'Mushroom', [200, 'g', 'sliced']], ['paneer', 'Paneer', [200, 'g', 'cubed and lightly fried']],
  ['sweet_corn', 'Corn', [1, 'cup']], ['soya_chunks', 'Soya', [0.75, 'cup', 'boiled and squeezed']], ['chickpeas', 'Chana', [0.5, 'cup', 'soaked and boiled']],
  ['capsicum', 'Capsicum', [2, 'pcs', 'diced']], ['carrot', 'Gajar', [2, 'pcs', 'diced']], ['cauliflower', 'Gobi', [1.5, 'cup', 'small florets']],
  ['french_beans', 'Beans', [1, 'cup', 'chopped']], ['spinach', 'Palak', [2, 'cup', 'puréed']], ['methi_leaves', 'Methi', [1, 'cup', 'chopped']],
  ['tomato', 'Tomato', [3, 'pcs', 'puréed']], ['coconut_milk', 'Coconut Milk', [1, 'cup']], ['rajma', 'Rajma', [0.5, 'cup', 'soaked and boiled']],
  ['moong_sprouts', 'Sprouts', [1, 'cup']], ['beetroot', 'Beetroot', [1, 'pcs', 'grated']], ['cabbage', 'Cabbage', [1.5, 'cup', 'shredded']],
  ['tofu', 'Tofu', [200, 'g', 'cubed and seared']], ['baby_corn', 'Baby Corn', [1, 'cup', 'sliced']], ['makhana', 'Makhana', [1, 'cup', 'roasted']],
  ['pumpkin', 'Kaddu', [1.5, 'cup', 'cubed']], ['raw_jackfruit', 'Kathal', [1.5, 'cup', 'boiled']],
];
const PULAO_STYLES = [
  { id: 'classic', tpl: '{v} Pulao', cuisine: 'North Indian', whole: [['bay_leaf', 1, 'pcs'], ['cinnamon', 1, 'pcs'], ['cloves', 4, 'pcs'], ['green_cardamom', 3, 'pcs'], ['cumin', 1, 'tsp']], fat: 'ghee', spice: 1, pairs: ['Boondi Raita', 'Dal Tadka'] },
  { id: 'kashmiri', tpl: 'Kashmiri {v} Pulao', cuisine: 'Kashmiri', whole: [['bay_leaf', 1, 'pcs'], ['cinnamon', 1, 'pcs'], ['green_cardamom', 4, 'pcs'], ['fennel', 1, 'tsp']], fat: 'ghee', extra: [['saffron', 1, 'pinch'], ['cashew', 10, 'pcs'], ['raisins', 2, 'tbsp'], ['almond', 8, 'pcs', 'slivered'], ['apple', 0.5, 'pcs', 'diced']], extraText: 'saffron milk, fried cashews, almonds, raisins and diced apple', sweet: true, spice: 1, pairs: ['Kashmiri Rajma', 'Raita'] },
  { id: 'bengali', tpl: 'Bengali {v} Pulao (Basanti)', cuisine: 'Bengali', whole: [['bay_leaf', 2, 'pcs'], ['cinnamon', 1, 'pcs'], ['cloves', 4, 'pcs'], ['green_cardamom', 4, 'pcs']], fat: 'ghee', extra: [['sugar', 1, 'tbsp'], ['cashew', 10, 'pcs'], ['raisins', 1, 'tbsp']], extraText: 'sugar, cashews and raisins', turmeric: true, sweet: true, spice: 1, pairs: ['Shahi Paneer', 'Chholar Dal'] },
  { id: 'hyderabadi', tpl: 'Hyderabadi {v} Pulao', cuisine: 'Hyderabadi', whole: [['bay_leaf', 1, 'pcs'], ['star_anise', 1, 'pcs'], ['cloves', 4, 'pcs'], ['green_cardamom', 3, 'pcs'], ['cumin', 1, 'tsp']], fat: 'oil', arom: true, extra: [['mint', 0.5, 'cup'], ['coriander_leaves', 0.25, 'cup'], ['green_chili', 3, 'pcs'], ['biryani_masala', 1, 'tsp']], extraText: 'mint, coriander, slit green chillies and biryani masala', spice: 3, pairs: ['Mirchi Ka Salan', 'Raita'] },
  { id: 'ghee_rice', tpl: 'South Indian {v} Ghee Rice', cuisine: 'Kerala', whole: [['bay_leaf', 1, 'pcs'], ['cinnamon', 1, 'pcs'], ['cloves', 3, 'pcs'], ['green_cardamom', 3, 'pcs'], ['fennel', 0.5, 'tsp']], fat: 'ghee', arom: true, extra: [['cashew', 10, 'pcs'], ['raisins', 1, 'tbsp']], extraText: 'ghee-fried cashews and raisins', spice: 1, pairs: ['Kerala Veg Kurma', 'Dal Fry'], notVegan: true },
  { id: 'coconut_milk', tpl: 'Kerala Coconut Milk {v} Pulao', cuisine: 'Kerala', whole: [['bay_leaf', 1, 'pcs'], ['cinnamon', 1, 'pcs'], ['cloves', 3, 'pcs'], ['green_cardamom', 2, 'pcs']], fat: 'coconut_oil', arom: true, coconutMilk: true, spice: 2, pairs: ['Veg Stew', 'Raita'] },
  { id: 'tawa', tpl: 'Mumbai Tawa {v} Pulao', cuisine: 'Mumbai Street Food', whole: [['cumin', 1, 'tsp']], fat: 'butter', arom: true, extra: [['pav_bhaji_masala', 2, 'tsp'], ['tomato', 2, 'pcs', 'chopped'], ['capsicum', 0.5, 'pcs', 'chopped'], ['lemon', 1, 'tbsp']], extraText: 'tomatoes, capsicum, pav bhaji masala and lemon juice', leftover: true, spice: 3, pairs: ['Raita', 'Papad'] },
  { id: 'masala', tpl: 'Masala {v} Pulao', cuisine: 'North Indian', whole: [['cumin', 1, 'tsp'], ['bay_leaf', 1, 'pcs'], ['cloves', 3, 'pcs']], fat: 'oil', arom: true, extra: [['garam_masala', 1, 'tsp'], ['red_chili_powder', 1, 'tsp'], ['tomato', 1, 'pcs', 'chopped']], extraText: 'tomato, red chilli and garam masala', spice: 3, pairs: ['Boondi Raita', 'Papad'] },
  { id: 'jeera', tpl: 'Jeera {v} Pulao', cuisine: 'North Indian', whole: [['cumin', 2, 'tsp'], ['bay_leaf', 1, 'pcs']], fat: 'ghee', spice: 1, pairs: ['Dal Fry', 'Raita'] },
  { id: 'pudina', tpl: 'Pudina {v} Pulao', cuisine: 'North Indian', whole: [['cumin', 1, 'tsp'], ['bay_leaf', 1, 'pcs'], ['cloves', 3, 'pcs']], fat: 'ghee', arom: true, extra: [['mint', 1, 'cup', 'ground with green chillies'], ['green_chili', 2, 'pcs']], extraText: 'the ground mint-chilli paste', spice: 2, pairs: ['Raita'] },
];

const pulao = {
  id: 'pulao',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: (b) => (b.style.id === 'tawa' ? ['stovetop'] : ['pressure_cooker', 'instant_pot', 'open_pot']),
  *enumerate() {
    const gs = ['basmati', 'brown', 'foxtail', 'little', 'kodo', 'quinoa', 'dalia', 'samak'];
    for (const style of PULAO_STYLES) for (const v of PULAO_VEG) for (const g of gs) {
      if (style.id === 'coconut_milk' && v[0] === 'coconut_milk') continue;
      if (g === 'samak' && !['peas', 'sweet_corn', 'makhana', 'pumpkin'].includes(v[0])) continue;
      if (g === 'samak' && !['classic', 'jeera'].includes(style.id)) continue;
      if (g === 'dalia' && !['classic', 'masala', 'jeera', 'tawa'].includes(style.id)) continue;
      if ((style.id === 'kashmiri' || style.id === 'bengali') && !['peas', 'mixed_veg', 'paneer', 'makhana', 'carrot', 'cauliflower'].includes(v[0])) continue;
      yield { style, v, g: GRAINS[g] };
    }
  },
  build(ctx) {
    const { style, v, g, method, diet } = ctx;
    const [vk, vn, vq] = v;
    if (style.notVegan && diet === 'vegan') throw new Invalid('ghee rice');
    if (diet === 'vegan' && vk === 'paneer') throw new Invalid('paneer');
    C.guardMain(ctx, [vk]);
    const r = new Recipe(ctx);
    const vegLabel = style.id === 'kashmiri' && vk === 'mixed_veg' ? 'Dry Fruit & Veg' : vn;
    const name = style.tpl.replace('{v}', `${vegLabel} ${g.label}`.trim()).replace(/\s{2,}/g, ' ').replace('Pulao Pulao', 'Pulao');
    r.add(g.key, 1.5, 'cup');
    if (style.leftover) r.pre(`Cook the ${g.n.toLowerCase()} until each grain is separate, spread on a plate and cool completely (leftover rice is ideal).`);
    else if (g.soak) r.pre(`Rinse the ${g.n.toLowerCase()} until the water runs clear and soak for ${g.soak >= 60 ? `${g.soak / 60} hour${g.soak > 60 ? 's' : ''}` : `${g.soak} minutes`}; drain.`);
    else r.pre(`Rinse the ${g.n.toLowerCase()} well${g.rinse ? ' (rub quinoa between your palms to remove bitterness)' : ''} and drain.`);
    const fat = r.add(style.fat, 2, 'tbsp');
    const w = r.addAll(style.whole);
    if (diet === 'jain') w.push(r.add('hing', 0.25, 'tsp'));
    r.step(`Heat the ${fat} in a ${method === 'instant_pot' ? 'Instant Pot on Sauté' : method === 'pressure_cooker' ? 'pressure cooker' : 'heavy pot'} and add ${C.list(w)}; sauté until fragrant.`);
    if (style.arom || style.id === 'classic') { const a = C.aromatics(r, style.id === 'classic' ? 'onion_only' : 'onion_ginger_garlic', { gravy: true }); if (a) r.step(a.replace('deep golden', 'golden brown and crisp at the edges')); }
    const vegName = vk === 'coconut_milk' ? '' : r.add(vk, ...vq);
    if (vegName) r.step(`Add the ${vegName} and sauté for 2–3 minutes.`);
    if (style.turmeric) { r.add('turmeric', 0.5, 'tsp'); }
    if (style.extra) { r.addAll(style.extra); r.step(`Stir in ${C.dietText(r, style.extraText)}.`); }
    r.add('salt', 1.25, 'tsp');
    const liquid = style.coconutMilk || vk === 'coconut_milk' ? 'coconut milk and water' : 'water';
    if (style.coconutMilk || vk === 'coconut_milk') r.add('coconut_milk', 1, 'cup');
    const wq = Math.round(g.ratio * 1.5 * 4) / 4;
    r.add('water', style.coconutMilk || vk === 'coconut_milk' ? wq - 1 : wq, 'cup');
    if (style.leftover) {
      r.step(`Add the cooled ${g.n.toLowerCase()} and salt, and toss on high heat for 3–4 minutes, gently mashing nothing — just folding so every grain is coated.`);
    } else {
      r.step(`Add the drained ${g.n.toLowerCase()} and fry gently for 1 minute. Pour in ${fmtQty(wq)} cups ${liquid} with salt.`);
      if (method === 'pressure_cooker') r.step(`Close the lid and cook for ${g.pc} whistle${g.pc > 1 ? 's' : ''} on medium heat. Let the pressure release naturally.`);
      else if (method === 'instant_pot') r.step(`Pressure cook on High for ${g.ip} minute${g.ip > 1 ? 's' : ''}, then allow a 10-minute natural release.`);
      else r.step(`Bring to a boil, then cover tightly and cook on the lowest heat for ${g.pot} minutes. Switch off and rest, covered, for 10 minutes.`);
      r.step(`Fluff gently with a fork${style.id === 'kashmiri' ? ' and fold in the dry fruit' : ''}.`);
    }
    if (!r.has('coriander_leaves') && !style.sweet) r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = C.serve(r, style.pairs);
    r.step(`${r.has('coriander_leaves') ? 'Garnish with coriander. ' : ''}${s.text}`);
    if (g.millet) r.tip('Millets cook best when soaked; they turn fluffy and separate like rice.');
    if (g.vrat) r.tip('For a fasting (vrat) version, use sendha namak instead of regular salt and skip turmeric.');
    return {
      name, english_name: `${style.cuisine} ${vn} ${g.n} Pilaf`, cuisine: style.cuisine, zone: ['ghee_rice', 'coconut_milk', 'hyderabadi'].includes(style.id) ? 'South' : style.id === 'bengali' ? 'East' : style.id === 'tawa' ? 'West' : 'North', state: null,
      course: 'Main Course', category: 'Pulao', main_ingredient: `${vn} & ${g.n}`, prep_time: 10 + Math.min(g.soak, 30), cook_time: method === 'open_pot' ? g.pot + 15 : method === 'instant_pot' ? g.ip + 20 : 20,
      soak_time: g.soak, difficulty: 'Easy', spice_level: style.spice, pairs_with: s.pairs, flavour: style.sweet ? 'fragrant and gently sweet' : 'fragrant, whole-spiced',
      tags: ['rice', 'pulao', 'one-pot', style.id, vk, g.key, ...(g.millet ? ['millet'] : [])],
    };
  },
};

// ---------------- Biryani ----------------
const BIRYANI_MAINS = [
  ['mixed_veg', 'Veg', [2.5, 'cup', 'chopped']], ['paneer', 'Paneer', [250, 'g', 'cubed']], ['mushroom', 'Mushroom', [300, 'g', 'halved']],
  ['soya_chunks', 'Soya Chunk', [1, 'cup', 'boiled and squeezed']], ['raw_jackfruit', 'Kathal', [400, 'g', 'cubed and par-boiled']], ['potato', 'Aloo', [4, 'pcs', 'baby potatoes, halved and fried']],
  ['baby_corn', 'Baby Corn', [200, 'g', 'halved']], ['chickpeas', 'Chana', [1, 'cup', 'soaked and boiled']], ['tofu', 'Tofu', [300, 'g', 'cubed and seared']],
  ['cauliflower', 'Gobi', [400, 'g', 'florets, fried']], ['raw_banana', 'Vazhakkai', [2, 'pcs', 'cubed and fried']], ['makhana', 'Makhana', [1.5, 'cup', 'roasted']],
];
const BIRYANI_STYLES = [
  { id: 'hyderabadi', tpl: 'Hyderabadi {m} Dum Biryani', cuisine: 'Hyderabadi', spice: 3, layered: true, mint: true, saffron: true, fried: true },
  { id: 'lucknowi', tpl: 'Lucknowi {m} Biryani', cuisine: 'Awadhi', spice: 2, layered: true, kewra: true, saffron: true, fried: true },
  { id: 'kolkata', tpl: 'Kolkata {m} Biryani', cuisine: 'Bengali', spice: 2, layered: true, potato: true, kewra: true, sweet: true },
  { id: 'ambur', tpl: 'Ambur {m} Biryani', cuisine: 'Tamil', spice: 4, oneRice: 'seeraga', chili: true },
  { id: 'dindigul', tpl: 'Dindigul {m} Biryani', cuisine: 'Tamil', spice: 4, oneRice: 'seeraga', pepper: true, curd: true },
  { id: 'thalassery', tpl: 'Thalassery {m} Biryani', cuisine: 'Kerala', spice: 2, layered: true, fried: true, ghee: true },
  { id: 'bombay', tpl: 'Bombay {m} Biryani', cuisine: 'Mumbai', spice: 3, layered: true, potato: true, plum: true },
  { id: 'sindhi', tpl: 'Sindhi {m} Biryani', cuisine: 'Sindhi', spice: 4, layered: true, potato: true, chili: true, plum: true },
  { id: 'donne', tpl: 'Bangalore Donne {m} Biryani', cuisine: 'Karnataka', spice: 3, oneRice: 'sona', green: true },
  { id: 'one_pot', tpl: 'One-Pot {m} Biryani', cuisine: 'North Indian', spice: 3, oneRice: 'basmati', mint: true },
];

const biryani = {
  id: 'biryani',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: (b) => (b.style.layered ? ['stovetop', 'baked', 'instant_pot'] : ['stovetop', 'pressure_cooker', 'instant_pot']),
  *enumerate() {
    for (const style of BIRYANI_STYLES) for (const m of BIRYANI_MAINS) for (const gk of ['basmati', 'brown', 'foxtail', 'little', 'kodo', 'quinoa']) {
      if (m[0] === 'raw_banana' && !['ambur', 'dindigul', 'thalassery', 'donne'].includes(style.id)) continue;
      if (gk === 'quinoa' && !['one_pot', 'hyderabadi'].includes(style.id)) continue;
      yield { style, m, g: GRAINS[gk] };
    }
  },
  build(ctx) {
    const { style, m, g, method, diet } = ctx;
    const [mk, mn, mq] = m;
    if (diet === 'vegan' && mk === 'paneer') throw new Invalid('paneer');
    C.guardMain(ctx, [mk]);
    if (style.potato && diet === 'jain') throw new Invalid('potato biryani');
    const r = new Recipe(ctx);
    const rice = style.oneRice === 'seeraga' && g.key === 'basmati_rice' ? { ...g, n: 'Seeraga Samba rice', key: 'sona_masoori' } : style.oneRice === 'sona' && g.key === 'basmati_rice' ? GRAINS.sona : g;
    const name = style.tpl.replace('{m}', mn) + (g.key !== 'basmati_rice' ? ` with ${g.n}` : '');
    r.add(rice.key, 2, 'cup', rice.n === 'Seeraga Samba rice' ? 'seeraga samba (or short-grain) rice' : undefined);
    r.pre(`Rinse the ${rice.n.toLowerCase()} and soak for ${Math.max(20, rice.soak)} minutes.`);
    const mainName = r.add(mk, ...mq);
    const y = r.add('curd', 0.75, 'cup', 'whisked');
    r.add('biryani_masala', 2, 'tsp'); r.add('kashmiri_chili', style.chili ? 2.5 : 1.5, 'tsp'); r.add('turmeric', 0.25, 'tsp'); r.add('salt', 2, 'tsp', 'divided');
    if (diet !== 'jain' && diet !== 'nog') r.add('ginger_garlic_paste', 1.5, 'tbsp'); else if (diet === 'nog') r.add('ginger', 1, 'tbsp', 'grated'); else r.add('dry_ginger', 0.5, 'tsp');
    if (style.mint || style.green) { r.add('mint', 0.75, 'cup'); r.add('coriander_leaves', 0.5, 'cup'); }
    if (style.pepper) r.add('black_pepper', 1, 'tsp', 'crushed');
    r.pre(`Marinate the ${mainName} in the ${y}, biryani masala, chilli powder, turmeric, ${diet === 'jain' ? 'dry ginger' : diet === 'nog' ? 'grated ginger' : 'ginger-garlic paste'}${style.mint || style.green ? ', half the mint and coriander' : ''} and 1 tsp salt for 30 minutes.`);
    if (style.potato && mk !== 'potato') { r.add('potato', 2, 'pcs', 'halved, par-boiled and fried golden'); r.pre('Par-boil the halved potatoes in salted water with a pinch of turmeric and fry until golden.'); }
    if (style.plum) r.add('dates', 4, 'pcs', 'or dried plums (aloo bukhara)');
    const noOG = diet === 'jain' || diet === 'nog';
    if (!noOG) { r.add('onion', 3, 'pcs', 'thinly sliced'); r.pre(`Fry the sliced onions in hot ${r.n('oil')} until deep golden and crisp (birista); drain and keep aside.`); }
    r.add('oil', 4, 'tbsp');
    const whole = r.addAll([['bay_leaf', 2, 'pcs'], ['cinnamon', 1, 'pcs'], ['cloves', 4, 'pcs'], ['green_cardamom', 4, 'pcs'], ['star_anise', 1, 'pcs']]);
    if (style.green) { r.add('green_chili', 4, 'pcs'); r.pre('Grind the mint, coriander and green chillies into a smooth green paste — this gives Donne biryani its colour.'); }
    if (style.layered) {
      r.add('water', 10, 'cup', 'for boiling rice');
      r.step(`Bring 10 cups of water to a rolling boil with 1 tsp salt and ${C.list(whole.slice(0, 3))}. Add the drained ${rice.n.toLowerCase()} and cook until 70% done (about ${rice.millet ? 4 : 5} minutes) — it should still have a bite. Drain immediately.`);
      r.step(`In a heavy-bottomed pot, heat 2 tbsp oil and cook the marinated ${mainName} for ${['raw_jackfruit', 'chickpeas', 'soya_chunks'].includes(mk) ? 8 : 5} minutes until the masala thickens.`);
      if (style.saffron || style.kewra) { r.add('saffron', 1, 'pinch'); r.add('milk', 3, 'tbsp', 'warm'); }
      if (style.kewra) r.add('kewra', 0.5, 'tsp');
      const ghee = r.add(style.ghee || style.layered ? 'ghee' : 'oil', 2, 'tbsp');
      r.step(`Layer the par-cooked ${rice.n.toLowerCase()} over the masala${style.potato ? ' with the fried potatoes tucked in' : ''}${noOG ? '' : ', scatter the fried onions'}${style.mint ? ', mint' : ''}${r.has('saffron') ? `, saffron soaked in warm ${r.n('milk')}` : ''}${style.kewra ? ', a few drops of kewra' : ''} and drizzle with ${ghee}.`);
      if (method === 'baked') r.step('Cover the pot tightly with foil and a lid and bake at 180°C for 25 minutes.');
      else if (method === 'instant_pot') r.step('Seal the Instant Pot lid and cook on Low Pressure for 3 minutes (or "Keep Warm" dum for 20 minutes); natural release.');
      else r.step('Seal the pot with a tight lid (or dough) and cook on high heat for 3 minutes, then on the lowest heat on a tawa for 20–25 minutes (dum).');
      r.step('Rest for 10 minutes before opening, then gently mix from the sides with a flat spoon so the layers stay distinct.');
    } else {
      r.step(`Heat the oil in a ${method === 'pressure_cooker' ? 'pressure cooker' : method === 'instant_pot' ? 'Instant Pot on Sauté' : 'heavy pot'}, add ${C.list(whole)}${noOG ? '' : ' and the sliced onions; fry until golden'}.`);
      if (style.green) r.step('Add the green paste and cook for 3 minutes.');
      r.step(`Add the marinated ${mainName} and cook for 5 minutes until the masala thickens.`);
      const wq = Math.round(rice.ratio * 2 * 4) / 4;
      r.add('water', wq, 'cup');
      r.step(`Add the drained ${rice.n.toLowerCase()} and ${fmtQty(wq)} cups water; adjust salt.`);
      if (method === 'pressure_cooker') r.step(`Pressure-cook for ${rice.pc} whistles and let the pressure release naturally.`);
      else if (method === 'instant_pot') r.step(`Pressure cook on High for ${rice.ip} minutes; natural release for 10 minutes.`);
      else r.step(`Cover tightly and cook on the lowest heat for ${rice.pot + 3} minutes; rest 10 minutes.`);
      if (style.pepper) r.step('Fold in the crushed pepper and a spoon of ghee for the signature Dindigul aroma.');
    }
    const s = C.serve(r, ['Raita', 'Mirchi Ka Salan', 'Kachumber'], 'Serve warm');
    r.step(s.text);
    r.tip('Par-cook the rice to just 70% for layered biryani — it finishes cooking in the steam.');
    if (style.layered) r.tip('A tawa under the pot during dum prevents the bottom layer from burning.');
    return {
      name, english_name: `${style.cuisine} ${mn} Biryani`, cuisine: style.cuisine, zone: ['ambur', 'dindigul', 'thalassery', 'donne', 'hyderabadi'].includes(style.id) ? 'South' : ['kolkata'].includes(style.id) ? 'East' : ['bombay', 'sindhi'].includes(style.id) ? 'West' : 'North', state: null,
      course: 'Main Course', category: 'Biryani', main_ingredient: mn, prep_time: 40, cook_time: style.layered ? (method === 'baked' ? 45 : 50) : 30,
      difficulty: style.layered ? 'Hard' : 'Medium', spice_level: style.spice, pairs_with: s.pairs, flavour: style.layered ? 'layered, aromatic dum-cooked' : 'one-pot, robust',
      tags: ['biryani', 'rice', 'festive', 'party', style.id, mk, ...(g.millet ? ['millet'] : [])],
    };
  },
};

// ---------------- South Indian variety rice ----------------
const VARIETY = [
  { id: 'lemon', n: 'Lemon Rice', add: [['lemon', 3, 'tbsp'], ['peanuts', 3, 'tbsp'], ['green_chili', 2, 'pcs'], ['ginger', 1, 'tsp', 'grated'], ['turmeric', 0.5, 'tsp']], how: 'Fry the peanuts in the tempering, add green chillies, ginger and turmeric, then switch off the heat and add the lemon juice.' },
  { id: 'tamarind', n: 'Puliyodharai (Tamarind Rice)', add: [['tamarind', 3, 'tbsp'], ['peanuts', 2, 'tbsp'], ['sesame', 1, 'tbsp', 'roasted and powdered'], ['jaggery', 1, 'tsp'], ['sambar_powder', 1, 'tbsp'], ['turmeric', 0.25, 'tsp']], how: 'Add the thick tamarind extract, sambar powder, turmeric and jaggery to the tempering and cook until it reduces to a glossy paste (pulikachal). Stir in the sesame powder.' },
  { id: 'coconut', n: 'Coconut Rice', add: [['coconut', 0.75, 'cup'], ['cashew', 10, 'pcs'], ['green_chili', 2, 'pcs']], how: 'Fry the cashews, add green chillies and the grated coconut and roast lightly for 2 minutes without browning.' },
  { id: 'tomato', n: 'Tomato Rice', add: [['tomato', 4, 'pcs', 'puréed'], ['red_chili_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp'], ['turmeric', 0.25, 'tsp']], arom: true, how: 'Add the tomato purée and spices and cook until thick and oil separates.' },
  { id: 'curd', n: 'Curd Rice (Thayir Sadam)', add: [['curd', 1.5, 'cup'], ['milk', 0.25, 'cup'], ['ginger', 1, 'tsp', 'finely chopped'], ['green_chili', 1, 'pcs'], ['pomegranate', 2, 'tbsp']], how: 'Mash the cooked rice while warm, mix in the curd and milk, then pour the tempering with ginger and green chilli over. Top with pomegranate.', cold: true, notVegan: false },
  { id: 'mango', n: 'Mangai Sadam (Raw Mango Rice)', add: [['raw_mango', 1, 'pcs', 'grated'], ['peanuts', 2, 'tbsp'], ['green_chili', 2, 'pcs'], ['turmeric', 0.25, 'tsp']], how: 'Add the grated raw mango with green chillies and turmeric to the tempering and sauté for 3 minutes until softened.' },
  { id: 'sesame', n: 'Ellu Sadam (Sesame Rice)', add: [['sesame', 4, 'tbsp', 'roasted'], ['dry_red_chili', 3, 'pcs'], ['urad_tempering', 1, 'tbsp']], how: 'Dry-roast the sesame, red chillies and urad dal and powder them coarsely; stir into the tempering.' },
  { id: 'peanut', n: 'Peanut Rice', add: [['peanuts', 0.5, 'cup'], ['dry_red_chili', 3, 'pcs'], ['desiccated_coconut', 2, 'tbsp']], how: 'Roast and coarsely powder the peanuts with red chillies and coconut; stir into the tempering.' },
  { id: 'bisi_bele', n: 'Bisi Bele Bath', add: [['toor_dal', 0.5, 'cup'], ['mixed_veg', 1.5, 'cup'], ['tamarind', 1, 'tbsp'], ['sambar_powder', 2, 'tbsp'], ['jaggery', 1, 'tsp'], ['cashew', 10, 'pcs']], how: 'Cook the rice and dal together until mushy, add the vegetables, tamarind, bisi bele bath powder and jaggery and simmer to a porridge-like consistency.', mushy: true },
  { id: 'vangi', n: 'Vangi Bath', add: [['brinjal', 4, 'pcs', 'small, sliced'], ['sambar_powder', 1.5, 'tbsp'], ['tamarind', 1, 'tsp'], ['coconut', 2, 'tbsp']], how: 'Sauté the brinjal slices in the tempering, add vangi bath powder and tamarind and cook until the brinjal is soft.' },
  { id: 'capsicum', n: 'Capsicum Rice', add: [['capsicum', 2, 'pcs', 'sliced'], ['sambar_powder', 1, 'tbsp'], ['peanuts', 2, 'tbsp']], arom: true, how: 'Stir-fry the capsicum in the tempering until just tender, then add the spice powder.' },
  { id: 'coriander', n: 'Kothamalli Sadam (Coriander Rice)', add: [['coriander_leaves', 1.5, 'cup'], ['green_chili', 3, 'pcs'], ['coconut', 3, 'tbsp']], arom: true, how: 'Grind the coriander, green chillies and coconut to a paste and cook it in the tempering for 3 minutes.' },
  { id: 'mint', n: 'Pudina Sadam (Mint Rice)', add: [['mint', 1, 'cup'], ['green_chili', 3, 'pcs'], ['coconut', 2, 'tbsp']], arom: true, how: 'Grind the mint, chillies and coconut to a paste and cook it in the tempering for 3 minutes.' },
  { id: 'pepper', n: 'Milagu Sadam (Pepper Rice)', add: [['black_pepper', 1.5, 'tsp', 'crushed'], ['cumin', 1, 'tsp', 'crushed'], ['cashew', 10, 'pcs']], how: 'Fry the cashews, then add the crushed pepper and cumin to the tempering.' },
  { id: 'curry_leaf', n: 'Karuveppilai Sadam (Curry Leaf Rice)', add: [['curry_leaves', 4, 'sprig'], ['urad_tempering', 1, 'tbsp'], ['dry_red_chili', 3, 'pcs']], how: 'Roast the curry leaves with urad dal and red chillies until crisp, powder and stir into the tempering.' },
  { id: 'jeera', n: 'Jeera Rice', add: [['cumin', 2, 'tsp']], how: 'Let the cumin turn deep brown in the hot fat.', north: true },
  { id: 'sambar_sadam', n: 'Sambar Sadam', add: [['toor_dal', 0.5, 'cup'], ['mixed_veg', 1.5, 'cup'], ['tamarind', 1, 'tbsp'], ['sambar_powder', 2, 'tbsp']], how: 'Cook rice, dal and vegetables together with tamarind and sambar powder until soft and porridge-like.', mushy: true },
  { id: 'pongal', n: 'Ven Pongal', add: [['moong_dal', 0.5, 'cup'], ['black_pepper', 1, 'tsp', 'whole'], ['cumin', 1, 'tsp'], ['ginger', 1, 'tsp', 'grated'], ['cashew', 10, 'pcs']], how: 'Cook the rice and roasted moong dal together until very soft and mushy; temper with pepper, cumin, ginger, cashews and curry leaves.', mushy: true },
  { id: 'sweet_pongal', n: 'Sakkarai Pongal', add: [['moong_dal', 0.33, 'cup'], ['jaggery', 1, 'cup'], ['cashew', 10, 'pcs'], ['raisins', 1, 'tbsp'], ['cardamom_powder', 0.5, 'tsp']], how: 'Cook rice and moong dal until mushy, stir in melted, strained jaggery and cardamom, and finish with ghee-fried cashews and raisins.', mushy: true, sweet: true },
  { id: 'kara_pongal', n: 'Kara Pongal with Vegetables', add: [['moong_dal', 0.5, 'cup'], ['mixed_veg', 1, 'cup'], ['black_pepper', 1, 'tsp'], ['cumin', 1, 'tsp']], how: 'Cook rice, moong dal and vegetables until soft; temper with pepper, cumin and curry leaves.', mushy: true },
];

const variety = {
  id: 'variety_rice',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['stovetop', 'instant_pot'],
  *enumerate() {
    for (const v of VARIETY) for (const gk of ['sona', 'basmati', 'brown', 'foxtail', 'little', 'kodo', 'quinoa', 'samak']) {
      if (gk === 'samak' && !['lemon', 'curd', 'peanut', 'jeera', 'coconut'].includes(v.id)) continue;
      yield { v, g: GRAINS[gk] };
    }
  },
  build(ctx) {
    const { v, g, method, diet } = ctx;
    if (diet === 'vegan' && v.id === 'curd') { /* plant-based curd rice is allowed */ }
    const r = new Recipe(ctx);
    const base = v.n.replace(/\s*\(.*\)/, '');
    const name = g.key === 'sona_masoori' ? v.n
      : g.key === 'brown_rice' ? (base.includes(' Rice') ? base.replace(' Rice', ' Brown Rice') : `Brown Rice ${base}`)
        : `${g.n} ${base}`;
    r.add(g.key, 1, 'cup');
    r.pre(`Rinse the ${g.n.toLowerCase()}${g.soak ? ` and soak for ${g.soak >= 60 ? `${g.soak / 60} hour${g.soak > 60 ? 's' : ''}` : `${g.soak} minutes`}` : ''}.`);
    r.add('salt', 1, 'tsp');
    const ip = method === 'instant_pot';
    const wq = v.mushy ? 4 : Math.round(g.ratio * 4) / 4;
    r.add('water', wq, 'cup');
    if (v.mushy) {
      const firstAdds = v.add.filter(([k]) => ['toor_dal', 'moong_dal', 'mixed_veg'].includes(k));
      r.addAll(firstAdds);
      r.step(`${ip ? 'Pressure cook on High for 12 minutes' : 'Pressure-cook for 4–5 whistles'} the ${g.n.toLowerCase()} with ${C.list(firstAdds.map(([k]) => r.n(k)))} and ${fmtQty(wq)} cups water until very soft. Mash lightly.`);
      r.addAll(v.add.filter(([k]) => !['toor_dal', 'moong_dal', 'mixed_veg'].includes(k)));
      r.step(C.dietText(r, v.how));
    } else {
      r.step(ip ? `Cook the ${g.n.toLowerCase()} with ${fmtQty(wq)} cups water in the Instant Pot on High for ${g.ip} minutes; natural release. Spread out to cool so the grains stay separate.` : `Cook the ${g.n.toLowerCase()} with ${fmtQty(wq)} cups water until each grain is separate; spread on a plate to cool.`);
      const fat = r.add(v.sweet ? 'ghee' : v.north ? 'ghee' : 'sesame_oil', 2, 'tbsp');
      const t = v.north ? [] : r.addAll([['mustard_seeds', 1, 'tsp'], ['urad_tempering', 1, 'tsp'], ['chana_tempering', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']]);
      r.step(`Heat the ${fat} and ${t.length ? `add ${C.list(t)}; let them splutter` : 'warm it through'}.`);
      if (v.arom) { const a = C.aromatics(r, 'onion_only'); if (a) r.step(a); }
      r.addAll(v.add);
      r.step(C.dietText(r, v.how));
      r.step(`Add the cooled ${g.n.toLowerCase()} and salt and gently fold until every grain is coated. ${v.cold ? 'Chill for 30 minutes before serving.' : 'Cover and let it rest for 5 minutes for the flavours to soak in.'}`);
    }
    if (v.mushy) {
      const fat = r.add('ghee', 2, 'tbsp');
      const t = r.addAll([['mustard_seeds', 0.5, 'tsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']]);
      if (!v.sweet) r.step(`Temper with ${fat}, ${C.list(t)} and pour over.`);
      else r.step(`Finish with a generous spoon of ${fat}.`);
    }
    const s = C.serve(r, v.sweet ? ['Festive meals'] : v.cold ? ['Pickle', 'Papad'] : ['Papad', 'Vadam', 'Raita'], v.cold ? 'Serve chilled' : 'Serve');
    r.step(s.text);
    if (v.id === 'curd') r.tip('Add the curd just before serving if packing for a lunchbox so it does not turn sour.');
    r.tip('Variety rice is best made with day-old or completely cooled rice so the grains do not break.');
    return {
      name, english_name: `${v.n.replace(/\s*\(.*\)/, '')} with ${g.n}`, cuisine: v.north ? 'North Indian' : 'South Indian', zone: v.north ? 'North' : 'South', state: null,
      course: v.sweet ? 'Dessert' : 'Main Course', category: v.sweet ? 'Pongal' : 'Variety Rice', main_ingredient: g.n, prep_time: 10, cook_time: v.mushy ? 35 : ip ? g.ip + 15 : 25,
      difficulty: 'Easy', spice_level: v.sweet || v.cold ? 1 : 2, pairs_with: s.pairs, flavour: v.cold ? 'cooling' : v.sweet ? 'sweet, ghee-rich' : 'tempered, tangy',
      tags: ['rice', 'lunchbox', 'south-indian', v.id, g.key, ...(g.millet ? ['millet'] : [])],
    };
  },
};

// ---------------- Khichdi ----------------
const KH_DALS = [['moong_dal', 'Moong Dal'], ['toor_dal', 'Toor Dal'], ['masoor_dal', 'Masoor Dal'], ['moong_whole', 'Sabut Moong'], ['mixed', 'Mixed Dal']];
const KH_GRAINS = ['sona', 'brown', 'foxtail', 'little', 'kodo', 'quinoa', 'dalia'];
const KH_STYLES = [
  { id: 'plain', tpl: '{d} Khichdi', veg: null, cuisine: 'North Indian', spice: 1 },
  { id: 'masala', tpl: 'Masala {d} Khichdi', veg: [['mixed_veg', 1, 'cup'], ['tomato', 1, 'pcs']], arom: true, powders: [['red_chili_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']], cuisine: 'North Indian', spice: 3 },
  { id: 'gujarati', tpl: 'Gujarati Vaghareli {d} Khichdi', veg: [['peanuts', 2, 'tbsp']], cuisine: 'Gujarati', spice: 1, gujarati: true },
  { id: 'khichuri', tpl: 'Bengali {d} Bhoger Khichuri', veg: [['cauliflower', 1, 'cup', 'florets'], ['potato', 1, 'pcs', 'cubed'], ['peas', 0.5, 'cup']], cuisine: 'Bengali', spice: 2, roastDal: true, bengali: true },
  { id: 'palak', tpl: 'Palak {d} Khichdi', veg: [['spinach', 2, 'cup', 'puréed']], arom: true, cuisine: 'North Indian', spice: 2 },
  { id: 'veg', tpl: 'Vegetable {d} Khichdi', veg: [['carrot', 1, 'pcs'], ['peas', 0.5, 'cup'], ['french_beans', 0.5, 'cup'], ['bottle_gourd', 0.5, 'cup']], arom: true, cuisine: 'North Indian', spice: 2 },
  { id: 'lauki', tpl: 'Lauki {d} Khichdi', veg: [['bottle_gourd', 1.5, 'cup', 'cubed']], cuisine: 'North Indian', spice: 1 },
  { id: 'pumpkin', tpl: 'Kaddu {d} Khichdi', veg: [['pumpkin', 1.5, 'cup', 'cubed']], cuisine: 'North Indian', spice: 1 },
];
const khichdi = {
  id: 'khichdi',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['pressure_cooker', 'instant_pot'],
  *enumerate() { for (const style of KH_STYLES) for (const [dk, dn] of KH_DALS) for (const gk of KH_GRAINS) yield { style, d: { key: dk, n: dn }, g: GRAINS[gk] }; },
  build(ctx) {
    const { style, d, g, method } = ctx;
    if (style.veg) C.guardMain(ctx, style.veg.map((x) => x[0]).filter((k) => !['tomato', 'peanuts'].includes(k)));
    const r = new Recipe(ctx);
    const name = style.tpl.replace('{d}', g.key === 'sona_masoori' ? d.n : `${g.n} ${d.n}`);
    if (d.key === 'mixed') { r.add('moong_dal', 0.25, 'cup'); r.add('toor_dal', 0.25, 'cup'); } else r.add(d.key, 0.5, 'cup');
    r.add(g.key, 0.75, 'cup');
    r.pre(`Rinse the ${g.n.toLowerCase()} and ${d.n.toLowerCase()} together and soak for ${Math.max(15, Math.min(g.soak, 60))} minutes${d.key === 'moong_whole' ? ' (soak whole moong for 4 hours)' : ''}.`);
    if (style.roastDal) r.pre('Dry-roast the dal in a pan until golden and nutty before rinsing — this is the secret of bhoger khichuri.');
    const fat = r.add('ghee', 2, 'tbsp');
    const t = style.bengali ? r.addAll([['bay_leaf', 2, 'pcs'], ['cumin', 1, 'tsp'], ['cinnamon', 1, 'pcs'], ['cloves', 3, 'pcs']])
      : style.gujarati ? r.addAll([['mustard_seeds', 0.5, 'tsp'], ['cumin', 0.5, 'tsp'], ['cloves', 3, 'pcs'], ['cinnamon', 1, 'pcs'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']])
        : r.addAll([['cumin', 1, 'tsp'], ['hing', 0.25, 'tsp'], ['bay_leaf', 1, 'pcs']]);
    r.step(`Heat the ${fat} in a ${method === 'instant_pot' ? 'Instant Pot on Sauté' : 'pressure cooker'} and add ${C.list(t)}.`);
    if (style.arom) { const a = C.aromatics(r, 'onion_ginger_garlic'); if (a) r.step(a); }
    else { const gi = r.add('ginger', 1, 'tsp', 'grated'); r.step(`Add the ${gi} and sauté briefly.`); }
    if (style.veg) { const v = r.addAll(style.veg); r.step(`Add ${C.list(v)} and sauté for 2 minutes.`); }
    r.addAll([['turmeric', 0.5, 'tsp'], ['salt', 1.25, 'tsp']]);
    if (style.powders) r.addAll(style.powders);
    r.add('water', 4, 'cup');
    r.step(`Add the drained ${g.n.toLowerCase()} and dal, turmeric${style.powders ? ', spice powders' : ''}, salt and 4 cups water.`);
    r.step(method === 'instant_pot' ? `Pressure cook on High for ${Math.max(10, g.ip + 4)} minutes with a 10-minute natural release.` : `Pressure-cook for ${Math.max(4, g.pc + 1)} whistles and let the pressure drop naturally.`);
    r.step('Stir well — khichdi should be soft and porridge-like. Add hot water to loosen if needed.');
    if (style.bengali) { r.add('sugar', 1, 'tsp'); r.add('garam_masala', 0.5, 'tsp'); r.step('Finish with a pinch of sugar, garam masala and a spoon of ghee.'); }
    const s = C.serve(r, style.gujarati ? ['Gujarati Kadhi', 'Papad'] : style.bengali ? ['Begun Bhaja', 'Papad'] : ['Curd', 'Papad', 'Pickle']);
    r.step(ctx.diet === 'vegan' ? s.text : s.text.replace('Serve hot with', 'Serve hot with a spoon of ghee, along with').replace(/^Serve hot\.$/, 'Serve hot with a spoon of ghee.'));
    r.tip('Khichdi is the classic comfort food for sick days — keep it plain and loose for easy digestion.');
    return {
      name, english_name: `${style.cuisine} ${d.n} and ${g.n} Porridge`, cuisine: style.cuisine, zone: style.bengali ? 'East' : style.gujarati ? 'West' : 'North', state: null,
      course: 'Main Course', category: 'Khichdi', main_ingredient: `${d.n} & ${g.n}`, prep_time: 15, cook_time: 25, difficulty: 'Easy', spice_level: style.spice,
      pairs_with: s.pairs, flavour: 'soft, comforting', tags: ['khichdi', 'comfort-food', 'one-pot', 'easy-to-digest', style.id, g.key, ...(g.millet ? ['millet'] : [])],
    };
  },
};

module.exports = [pulao, biryani, variety, khichdi];
