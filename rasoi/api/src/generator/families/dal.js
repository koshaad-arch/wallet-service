'use strict';
const { Recipe, Invalid, fmtQty } = require('../recipe');
const C = require('../common');

const LENTILS = [
  { key: 'toor_dal', n: 'Toor Dal', q: 0.75, pc: 4, soak: 0 },
  { key: 'moong_dal', n: 'Moong Dal', q: 0.75, pc: 2, soak: 0 },
  { key: 'masoor_dal', n: 'Masoor Dal', q: 0.75, pc: 2, soak: 0 },
  { key: 'chana_dal', n: 'Chana Dal', q: 0.75, pc: 5, soak: 60 },
  { key: 'urad_whole', n: 'Kaali Dal', q: 0.75, pc: 8, soak: 480 },
  { key: 'panchmel', n: 'Panchmel Dal', q: 0.75, pc: 5, soak: 60, mix: [['toor_dal', 0.25], ['moong_dal', 0.15], ['chana_dal', 0.15], ['masoor_dal', 0.1], ['urad_dal', 0.1]] },
  { key: 'moong_whole', n: 'Sabut Moong', q: 0.75, pc: 5, soak: 240 },
  { key: 'matki', n: 'Matki Dal', q: 0.75, pc: 4, soak: 240 },
  { key: 'horse_gram', n: 'Kulith Dal', q: 0.75, pc: 7, soak: 480 },
  { key: 'mixed', n: 'Mixed Dal', q: 0.75, pc: 4, soak: 30, mix: [['toor_dal', 0.25], ['moong_dal', 0.25], ['masoor_dal', 0.25]] },
  { key: 'lobia', n: 'Lobia Dal', q: 0.75, pc: 5, soak: 240 },
  { key: 'urad_dal', n: 'Dhuli Urad Dal', q: 0.75, pc: 3, soak: 30 },
];

const ADDINS = [
  { key: null, n: '' },
  { key: 'spinach', n: 'Palak', q: [2, 'cup', 'chopped'], late: true },
  { key: 'methi_leaves', n: 'Methi', q: [1, 'cup', 'chopped'], late: true },
  { key: 'bottle_gourd', n: 'Lauki', q: [1.5, 'cup', 'cubed'] },
  { key: 'tomato', n: 'Tamatar', q: [3, 'pcs', 'chopped'] },
  { key: 'raw_mango', n: 'Kairi', q: [1, 'pcs', 'peeled and cubed'] },
  { key: 'drumstick', n: 'Drumstick', q: [2, 'pcs', 'cut into batons'] },
  { key: 'pumpkin', n: 'Kaddu', q: [1.5, 'cup', 'cubed'] },
  { key: 'ridge_gourd', n: 'Turai', q: [1.5, 'cup', 'cubed'] },
  { key: 'amaranth_leaves', n: 'Chaulai', q: [2, 'cup', 'chopped'], late: true },
  { key: 'moringa_leaves', n: 'Moringa', q: [1, 'cup'], late: true },
  { key: 'cucumber', n: 'Dosakaya', q: [1.5, 'cup', 'cubed'] },
  { key: 'mixed_veg', n: 'Mixed Veg', q: [1.5, 'cup', 'chopped'] },
];

// tpl: {a} add-in prefix, {l} lentil name
const STYLES = [
  { id: 'punjabi_tadka', tpl: 'Punjabi {a}{l} Tadka', cuisine: 'Punjabi', zone: 'North', fat: 'ghee', spice: 3, tempering: [['cumin', 1, 'tsp'], ['dry_red_chili', 2, 'pcs'], ['hing', 0.25, 'tsp']], arom: 'onion_ginger_garlic', tomato: true, powders: [['kashmiri_chili', 1, 'tsp'], ['garam_masala', 0.25, 'tsp']], pairs: ['Jeera Rice', 'Phulka'], doubleTadka: true },
  { id: 'dhaba_fry', tpl: 'Dhaba-Style {a}{l} Fry', cuisine: 'North Indian (Dhaba-style)', zone: 'North', fat: 'butter', spice: 4, tempering: [['cumin', 1, 'tsp'], ['dry_red_chili', 2, 'pcs']], arom: 'onion_ginger_garlic', tomato: true, powders: [['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']], pairs: ['Jeera Rice', 'Tandoori Roti'] },
  { id: 'gujarati', tpl: 'Gujarati Khatti Meethi {a}{l}', cuisine: 'Gujarati', zone: 'West', fat: 'ghee', spice: 2, tempering: [['mustard_seeds', 1, 'tsp'], ['cumin', 0.5, 'tsp'], ['methi_seeds', 0.25, 'tsp'], ['cloves', 3, 'pcs'], ['cinnamon', 1, 'pcs'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']], arom: 'ginger_chili', tomato: true, powders: [['red_chili_powder', 0.5, 'tsp']], extra: [['jaggery', 2, 'tbsp'], ['kokum', 3, 'pcs'], ['peanuts', 2, 'tbsp']], extraText: 'jaggery, kokum and peanuts', thin: true, pairs: ['Plain Rice', 'Rotli'] },
  { id: 'maharashtrian_amti', tpl: 'Maharashtrian {a}{l} Amti', cuisine: 'Maharashtrian', zone: 'West', fat: 'oil', spice: 3, tempering: [['mustard_seeds', 1, 'tsp'], ['cumin', 0.5, 'tsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']], arom: 'onion_chili', powders: [['goda_masala', 2, 'tsp'], ['red_chili_powder', 0.5, 'tsp']], extra: [['kokum', 3, 'pcs'], ['jaggery', 1, 'tbsp'], ['coconut', 2, 'tbsp']], extraText: 'kokum, jaggery and coconut', thin: true, pairs: ['Steamed Rice', 'Chapati'] },
  { id: 'varan', tpl: 'Varan ({a}{l})', cuisine: 'Maharashtrian', zone: 'West', fat: 'ghee', spice: 1, tempering: [['cumin', 0.5, 'tsp'], ['hing', 0.25, 'tsp']], arom: 'none', powders: [], extra: [['jaggery', 1, 'tsp']], extraText: 'a pinch of jaggery', pairs: ['Steamed Rice with Ghee'], plainOnly: true },
  { id: 'rajasthani', tpl: 'Rajasthani {a}{l}', cuisine: 'Rajasthani', zone: 'West', fat: 'ghee', spice: 4, tempering: [['cumin', 1, 'tsp'], ['cloves', 3, 'pcs'], ['dry_red_chili', 3, 'pcs'], ['hing', 0.25, 'tsp']], arom: 'ginger_garlic_only', tomato: true, powders: [['red_chili_powder', 1.5, 'tsp'], ['coriander_powder', 1, 'tsp']], pairs: ['Bati', 'Bajra Roti'] },
  { id: 'bengali', tpl: 'Bengali {a}{l}', cuisine: 'Bengali', zone: 'East', fat: 'mustard_oil', spice: 2, tempering: [['panch_phoron', 1, 'tsp'], ['bay_leaf', 1, 'pcs'], ['dry_red_chili', 2, 'pcs']], arom: 'ginger_only', powders: [['turmeric', 0.25, 'tsp']], extra: [['sugar', 1, 'tsp'], ['ghee', 1, 'tsp']], extraText: 'a pinch of sugar', pairs: ['Steamed Rice', 'Begun Bhaja'] },
  { id: 'paruppu', tpl: '{a}{l} Paruppu (Tamil-style)', cuisine: 'Tamil', zone: 'South', fat: 'ghee', spice: 1, tempering: [['mustard_seeds', 1, 'tsp'], ['cumin', 0.5, 'tsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']], arom: 'none', powders: [['black_pepper', 0.25, 'tsp']], pairs: ['Steamed Rice with Ghee'] },
  { id: 'andhra_pappu', tpl: 'Andhra {a}{l} Pappu', cuisine: 'Andhra', zone: 'South', fat: 'oil', spice: 4, tempering: [['mustard_seeds', 1, 'tsp'], ['cumin', 0.5, 'tsp'], ['dry_red_chili', 3, 'pcs'], ['curry_leaves', 1, 'sprig']], arom: 'onion_garlic', tomato: true, powders: [['red_chili_powder', 1, 'tsp']], extra: [['tamarind', 1, 'tsp']], extraText: 'a little tamarind', pairs: ['Steamed Rice with Ghee', 'Avakaya'] },
  { id: 'kerala_parippu', tpl: 'Kerala {a}{l} Parippu Curry', cuisine: 'Kerala', zone: 'South', fat: 'coconut_oil', spice: 2, tempering: [['mustard_seeds', 1, 'tsp'], ['dry_red_chili', 2, 'pcs'], ['curry_leaves', 2, 'sprig']], arom: 'shallot_ginger', powders: [['turmeric', 0.25, 'tsp']], extra: [['coconut', 0.33, 'cup', 'ground with cumin'], ['cumin', 0.5, 'tsp']], extraText: 'coconut ground with cumin', pairs: ['Kerala Matta Rice', 'Papad'] },
  { id: 'hyderabadi_khatti', tpl: 'Hyderabadi Khatti {a}{l}', cuisine: 'Hyderabadi', zone: 'South', fat: 'oil', spice: 3, tempering: [['cumin', 0.5, 'tsp'], ['mustard_seeds', 0.5, 'tsp'], ['dry_red_chili', 3, 'pcs'], ['curry_leaves', 1, 'sprig']], arom: 'garlic_only', tomato: true, powders: [['red_chili_powder', 1, 'tsp']], extra: [['tamarind', 1, 'tbsp']], extraText: 'tamarind', pairs: ['Bagara Rice'] },
  { id: 'bihari', tpl: 'Bihari {a}{l} with Jeera-Lehsun Tadka', cuisine: 'Bihari', zone: 'East', fat: 'ghee', spice: 2, tempering: [['cumin', 1, 'tsp'], ['dry_red_chili', 2, 'pcs']], arom: 'garlic_only', powders: [['turmeric', 0.25, 'tsp']], pairs: ['Steamed Rice', 'Baingan Chokha'], requiresOG: true },
  { id: 'lucknowi', tpl: 'Lucknowi Dhuandar {a}{l}', cuisine: 'Awadhi', zone: 'North', fat: 'ghee', spice: 2, tempering: [['cumin', 1, 'tsp'], ['cloves', 2, 'pcs']], arom: 'onion_ginger_garlic', tomato: true, powders: [['kashmiri_chili', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']], smoke: true, pairs: ['Jeera Rice', 'Sheermal'] },
  { id: 'homestyle_arhar', tpl: 'Homestyle {a}{l} (Ghar Ki Dal)', cuisine: 'Uttar Pradesh (Homestyle)', zone: 'North', fat: 'ghee', spice: 1, tempering: [['cumin', 1, 'tsp'], ['hing', 0.25, 'tsp']], arom: 'none', powders: [['red_chili_powder', 0.25, 'tsp']], pairs: ['Plain Rice', 'Phulka'] },
  { id: 'sindhi', tpl: 'Sindhi {a}{l}', cuisine: 'Sindhi', zone: 'West', fat: 'oil', spice: 2, tempering: [['cumin', 1, 'tsp']], arom: 'ginger_chili', tomato: true, powders: [['coriander_powder', 1, 'tsp'], ['amchur', 0.5, 'tsp']], pairs: ['Steamed Rice', 'Papad'] },
  { id: 'kashmiri', tpl: 'Kashmiri {a}{l}', cuisine: 'Kashmiri Pandit', zone: 'North', fat: 'mustard_oil', spice: 2, tempering: [['cumin', 0.5, 'tsp'], ['cloves', 2, 'pcs'], ['hing', 0.25, 'tsp']], arom: 'none', powders: [['kashmiri_chili', 1, 'tsp'], ['fennel_powder', 1, 'tsp'], ['dry_ginger', 0.5, 'tsp']], pairs: ['Steamed Rice'] },
  { id: 'odia_dalma', tpl: 'Odia {a}{l} Dalma', cuisine: 'Odia', zone: 'East', fat: 'ghee', spice: 2, tempering: [['panch_phoron', 1, 'tsp'], ['dry_red_chili', 2, 'pcs']], arom: 'ginger_only', powders: [['cumin_powder', 1, 'tsp']], extra: [['coconut', 2, 'tbsp']], extraText: 'grated coconut and roasted cumin-chilli powder', needsVeg: true, pairs: ['Steamed Rice'] },
  { id: 'dal_makhani', tpl: '{a}Dal Makhani ({l})', cuisine: 'Punjabi', zone: 'North', fat: 'butter', spice: 2, tempering: [['cumin', 0.5, 'tsp']], arom: 'onion_ginger_garlic', tomato: true, powders: [['kashmiri_chili', 1.5, 'tsp'], ['garam_masala', 0.5, 'tsp']], extra: [['cream', 0.25, 'cup'], ['kasuri_methi', 1, 'tsp']], extraText: 'cream and kasuri methi', slow: true, only: ['urad_whole', 'moong_whole', 'lobia'], plainOnly: true, pairs: ['Butter Naan', 'Jeera Rice'], notVegan: true },
];

function lentilLines(r, l) {
  if (l.mix) l.mix.forEach(([k, q]) => r.add(k, q, 'cup'));
  else r.add(l.key, l.q, 'cup');
}

const dal = {
  id: 'dal',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['pressure_cooker', 'instant_pot', 'open_pot'],
  *enumerate() {
    for (const style of STYLES) for (const l of LENTILS) for (const a of ADDINS) {
      if (style.only && !style.only.includes(l.key)) continue;
      if (style.plainOnly && a.key) continue;
      if (style.needsVeg && !a.key) continue;
      if (a.key === 'cucumber' && !['andhra_pappu', 'paruppu', 'kerala_parippu', 'maharashtrian_amti'].includes(style.id)) continue;
      if (a.key === 'moringa_leaves' && !['paruppu', 'kerala_parippu', 'andhra_pappu', 'bengali', 'maharashtrian_amti'].includes(style.id)) continue;
      if (['urad_whole', 'horse_gram', 'lobia'].includes(l.key) && a.late === undefined && a.key && !['tomato', 'mixed_veg'].includes(a.key)) continue;
      yield { style, l, a };
    }
  },
  build(ctx) {
    const { style, l, a, method, diet } = ctx;
    if (style.notVegan && diet === 'vegan') throw new Invalid('dal makhani');
    if (style.requiresOG && (diet === 'jain' || diet === 'nog')) throw new Invalid('og');
    if (a.key) C.guardMain(ctx, [a.key]);
    const r = new Recipe(ctx);
    const name = style.tpl.replace('{a}', a.n ? `${a.n} ` : '').replace('{l}', l.n).replace('( ', '(');
    lentilLines(r, l);
    r.pre(`Rinse the ${l.n.toLowerCase()} 3–4 times${l.soak ? ` and soak for ${l.soak >= 60 ? `${Math.round(l.soak / 60)} hour${l.soak >= 120 ? 's' : ''}` : `${l.soak} minutes`}` : ''}.`);
    r.add('turmeric', 0.5, 'tsp'); r.add('salt', 1, 'tsp', 'or to taste');
    let veg = '';
    if (a.key) { veg = r.add(a.key, ...a.q); }
    const water = style.thin ? 3 : 2.5;
    r.add('water', water, 'cup');
    const pc = style.slow ? l.pc + 4 : l.pc;
    const vegEarly = a.key && !a.late ? ` along with the ${veg}` : '';
    if (method === 'pressure_cooker') r.step(`Pressure-cook the dal with ${C.list(['turmeric', 'salt'])}${vegEarly} and ${fmtQty(water)} cups water for ${pc} whistles. Let the pressure drop naturally, then whisk until smooth${l.key === 'urad_whole' || l.key === 'moong_whole' ? ' (leave whole grains slightly intact)' : ''}.`);
    else if (method === 'instant_pot') r.step(`Add the dal, turmeric, salt${vegEarly} and ${fmtQty(water)} cups water to the Instant Pot. Pressure cook on High for ${pc * 2 + 2} minutes and allow a 10-minute natural release; whisk well.`);
    else r.step(`Bring the dal, turmeric and ${fmtQty(water + 1)} cups water to a boil in a deep pot. Skim off the froth, partly cover and simmer for ${pc * 6 + 10} minutes${vegEarly ? `, adding the ${veg} halfway` : ''}, stirring occasionally, until completely soft. Add salt.`);
    if (a.late) r.step(`Stir the ${veg} into the cooked dal and simmer for 3–4 minutes until just wilted.`);
    if (style.slow) r.step('Simmer the dal on the lowest heat for at least 30–40 minutes (longer is better), mashing some of it against the pot to make it creamy.');
    const fat = r.add(style.fat, 2, 'tbsp');
    const t = r.addAll(style.tempering);
    if (diet === 'jain' && !r.has('hing')) t.push(r.add('hing', 0.25, 'tsp'));
    r.step(`For the tadka, heat the ${fat} in a small pan and add ${C.list(t)}; let them crackle.`);
    const ar = C.aromatics(r, style.arom);
    if (ar) r.step(ar);
    if (style.tomato && a.key !== 'tomato') { r.add('tomato', 1, 'pcs', 'finely chopped'); r.step('Add the chopped tomato and cook until soft and pulpy.'); }
    const pw = r.addAll(style.powders);
    if (pw.length) r.step(`Switch off the heat and stir in ${C.list(pw)} — the residual heat is enough to bloom them without burning.`);
    r.step('Pour the sizzling tadka over the dal, stir well and simmer together for 3 minutes. Adjust the consistency with hot water.');
    if (style.extra) { r.addAll(style.extra); r.step(`Add ${C.dietText(r, style.extraText)} and simmer for 2 more minutes.`); }
    if (style.doubleTadka && diet !== 'vegan') r.step('Optional: for a restaurant-style finish, pour a second tadka of 1 tsp ghee with a pinch of Kashmiri chilli on top just before serving.');
    if (style.smoke) {
      r.step(`Smoke the dal: set a small steel bowl on the dal, place a red-hot coal in it, pour ½ tsp ${C.dietText(r, 'ghee')} over the coal and cover tightly for 3 minutes. Remove the bowl.`);
      r.tip('Use tongs and keep the room ventilated when smoking with charcoal.');
    }
    if (!r.has('coriander_leaves')) r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = C.serve(r, style.pairs);
    r.step(`Garnish with coriander. ${s.text}`);
    if (l.soak >= 240) r.tip('Soak overnight for the best texture and easier digestion.');
    r.tip('Dal thickens on standing — thin it with hot (not cold) water when reheating.');
    return {
      name, english_name: `${style.cuisine.split(' (')[0]} ${a.key ? `${a.n} ` : ''}${l.n} Lentil Curry`,
      cuisine: style.cuisine, zone: style.zone, state: null, course: 'Main Course', category: 'Dal',
      main_ingredient: l.n, prep_time: 10 + (l.soak ? 5 : 0), cook_time: (method === 'open_pot' ? pc * 6 + 20 : pc * 3 + 15) + (style.slow ? 35 : 0),
      difficulty: style.slow || style.smoke ? 'Medium' : 'Easy', spice_level: style.spice, pairs_with: s.pairs,
      flavour: style.id === 'gujarati' ? 'sweet-sour' : style.slow ? 'slow-cooked, creamy' : null,
      tags: ['dal', 'lentils', 'protein', style.id, l.key, ...(a.key ? [a.key] : []), 'comfort-food'],
      soak_time: l.soak || 0,
    };
  },
};

// ---------------- Sambar ----------------
const SAMBAR_VEG = [
  ['drumstick', 'Drumstick', [2, 'pcs', 'cut into batons']], ['brinjal', 'Kathirikai', [3, 'pcs', 'quartered']], ['okra', 'Vendakkai', [10, 'pcs', 'cut and sautéed']],
  ['radish', 'Mullangi', [1, 'pcs', 'sliced into rounds']], ['pumpkin', 'Parangikai', [1.5, 'cup', 'cubed']], ['ash_gourd', 'Pooshanikai', [1.5, 'cup', 'cubed']],
  ['mixed_veg', 'Mixed Vegetable', [2, 'cup', 'chopped']], ['onion', 'Vengaya (Shallot)', [12, 'pcs', 'small shallots, peeled']], ['bottle_gourd', 'Suraikkai', [1.5, 'cup', 'cubed']],
  ['raw_banana', 'Vazhakkai', [1, 'pcs', 'cubed']], ['snake_gourd', 'Pudalangai', [1.5, 'cup', 'sliced']], ['cluster_beans', 'Kothavarangai', [1, 'cup', 'chopped']],
  ['tomato', 'Thakkali', [3, 'pcs', 'quartered']], ['capsicum', 'Kudamilagai', [1, 'pcs', 'diced']], ['chayote', 'Chow Chow', [1.5, 'cup', 'cubed']],
  ['carrot', 'Carrot-Beans', [1, 'cup', 'diced']], ['cucumber', 'Vellarikai', [1.5, 'cup', 'cubed']], ['spinach', 'Keerai', [2, 'cup', 'chopped']],
];
const SAMBAR_STYLES = [
  { id: 'tamil', tpl: '{v} Sambar', cuisine: 'Tamil', powder: true, spice: 3, extra: null },
  { id: 'udupi', tpl: 'Udupi {v} Sambar', cuisine: 'Udupi', powder: false, roast: 'coconut', spice: 2, sweet: true },
  { id: 'arachuvitta', tpl: 'Arachuvitta {v} Sambar', cuisine: 'Tamil', powder: false, roast: 'fresh', spice: 3 },
  { id: 'kerala', tpl: 'Kerala Varutharacha {v} Sambar', cuisine: 'Kerala', powder: false, roast: 'coconut_dark', spice: 3 },
  { id: 'tiffin', tpl: 'Hotel-Style Tiffin {v} Sambar', cuisine: 'Tamil', powder: true, moong: true, spice: 2 },
  { id: 'andhra', tpl: 'Andhra {v} Pappu Charu', cuisine: 'Andhra', powder: false, thin: true, spice: 4 },
];

const sambar = {
  id: 'sambar',
  diets: ['regular', 'nog', 'vegan'],
  methods: () => ['pressure_cooker', 'instant_pot'],
  *enumerate() { for (const style of SAMBAR_STYLES) for (const v of SAMBAR_VEG) yield { style, v }; },
  build(ctx) {
    const { style, v, method, diet } = ctx;
    const [vk, vn, vq] = v;
    if (vk === 'onion' && diet !== 'regular') throw new Invalid('shallot sambar');
    C.guardMain(ctx, [vk]);
    const r = new Recipe(ctx);
    const name = style.tpl.replace('{v}', vn);
    r.add('toor_dal', style.moong ? 0.33 : 0.5, 'cup');
    if (style.moong) r.add('moong_dal', 0.25, 'cup');
    r.add('turmeric', 0.25, 'tsp');
    r.add('water', 2, 'cup');
    r.step(method === 'instant_pot' ? 'Pressure cook the rinsed dal with turmeric and 2 cups water on High for 10 minutes; natural release and mash well.' : 'Pressure-cook the rinsed dal with turmeric and 2 cups water for 4 whistles; mash well.');
    const vegName = r.add(vk, ...vq);
    r.add('tamarind', 1, 'tbsp', 'soaked in 1 cup warm water'); r.add('salt', 1.5, 'tsp');
    r.pre('Soak the tamarind in 1 cup warm water for 10 minutes and extract the juice.');
    if (style.powder) {
      r.add('sambar_powder', 2, 'tbsp');
      r.step(`Boil the ${vegName} in the tamarind water with salt and sambar powder until tender (8–10 minutes).`);
    } else {
      const ground = style.roast === 'fresh' ? [['coriander_powder', 1, 'tbsp', 'or 1 tbsp coriander seeds'], ['chana_tempering', 1, 'tbsp'], ['dry_red_chili', 5, 'pcs'], ['methi_seeds', 0.25, 'tsp'], ['coconut', 3, 'tbsp']]
        : style.roast === 'coconut_dark' ? [['coconut', 0.5, 'cup'], ['coriander_powder', 1, 'tbsp'], ['dry_red_chili', 5, 'pcs'], ['methi_seeds', 0.25, 'tsp']]
          : style.roast === 'coconut' ? [['coconut', 0.33, 'cup'], ['coriander_powder', 2, 'tsp'], ['dry_red_chili', 4, 'pcs'], ['urad_tempering', 1, 'tsp'], ['methi_seeds', 0.25, 'tsp']]
            : [['red_chili_powder', 1.5, 'tsp'], ['coriander_powder', 1, 'tsp'], ['rasam_powder', 1, 'tsp']];
      r.addAll(ground);
      if (style.roast) r.pre(`Roast the spices${style.roast !== 'fresh' || true ? ' and coconut' : ''} in a few drops of oil${style.roast === 'coconut_dark' ? ' until the coconut is deep brown' : ' until fragrant'}; cool and grind to a smooth paste with water.`);
      r.step(`Boil the ${vegName} in the tamarind water with salt until tender (8–10 minutes), then add the ${style.roast ? 'ground masala' : 'spice powders'}.`);
    }
    if (style.sweet) r.add('jaggery', 1, 'tbsp');
    r.step(`Stir in the mashed dal${style.sweet ? ' and jaggery' : ''}, add water to reach a ${style.thin ? 'thin, soupy' : 'pourable'} consistency and simmer for 8 minutes.`);
    const fat = r.add(diet === 'vegan' ? 'oil' : 'ghee', 1, 'tbsp');
    const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['dry_red_chili', 2, 'pcs'], ['curry_leaves', 2, 'sprig'], ['hing', 0.25, 'tsp'], ['methi_seeds', 0.25, 'tsp']]);
    r.step(`Temper with ${fat}, ${C.list(t)}; pour over the sambar.`);
    r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = C.serve(r, ['Steamed Rice', 'Idli', 'Dosa', 'Medu Vada']);
    r.step(`Garnish with coriander. ${s.text}`);
    r.tip('Sambar tastes even better a few hours after it is made, once the flavours settle.');
    return {
      name, english_name: `${style.cuisine} ${vn} Lentil-Tamarind Stew`, cuisine: style.cuisine, zone: 'South', state: null,
      course: 'Main Course', category: 'Sambar', main_ingredient: vn, prep_time: 15, cook_time: 35,
      difficulty: style.roast ? 'Medium' : 'Easy', spice_level: style.spice, pairs_with: s.pairs, flavour: 'tangy, lentil-rich',
      tags: ['sambar', 'south-indian', 'dal', vk, style.id],
    };
  },
};

// ---------------- Rasam ----------------
const RASAMS = [
  ['tomato', 'Tomato Rasam', [['tomato', 3, 'pcs', 'crushed']]], ['lemon', 'Lemon Rasam', [['lemon', 2, 'tbsp'], ['ginger', 1, 'tsp', 'grated']]],
  ['pepper', 'Milagu Rasam (Pepper)', [['black_pepper', 1.5, 'tsp', 'coarsely crushed'], ['cumin', 1, 'tsp', 'crushed']]],
  ['garlic', 'Poondu Rasam (Garlic)', [['garlic', 10, 'pcs', 'crushed']], true], ['pineapple', 'Pineapple Rasam', [['pineapple', 1, 'cup', 'chopped']]],
  ['mysore', 'Mysore Rasam', [['coconut', 2, 'tbsp'], ['chana_tempering', 1, 'tbsp']]], ['paruppu', 'Paruppu Rasam', [['tomato', 2, 'pcs']]],
  ['jeera', 'Jeera Rasam', [['cumin', 2, 'tsp', 'crushed']]], ['ginger', 'Inji Rasam (Ginger)', [['ginger', 1, 'tbsp', 'grated']]],
  ['mango', 'Raw Mango Rasam', [['raw_mango', 1, 'pcs', 'boiled and pulped']]], ['moringa', 'Murungai Keerai Rasam', [['moringa_leaves', 1, 'cup']]],
  ['horse_gram', 'Kollu Rasam', [['horse_gram', 0.33, 'cup', 'cooked; use the cooking water']]], ['beetroot', 'Beetroot Rasam', [['beetroot', 1, 'pcs', 'grated']]],
  ['orange', 'Orange Rasam', [['orange', 0.5, 'cup']]], ['coriander', 'Kothamalli Rasam', [['coriander_leaves', 1, 'cup']]], ['curry_leaf', 'Karuveppilai Rasam', [['curry_leaves', 4, 'sprig']]],
];
const RASAM_STYLES = [
  { id: 'tamil', tpl: '{r}', cuisine: 'Tamil' }, { id: 'saaru', tpl: '{r} (Karnataka Saaru)', cuisine: 'Karnataka (Udupi)', sweet: true },
  { id: 'charu', tpl: '{r} (Andhra Charu)', cuisine: 'Andhra', spicy: true }, { id: 'kerala', tpl: '{r} (Kerala Style)', cuisine: 'Kerala', coconutOil: true },
];
const rasam = {
  id: 'rasam',
  diets: ['regular', 'jain', 'vegan'],
  methods: () => ['stovetop', 'instant_pot'],
  *enumerate() { for (const style of RASAM_STYLES) for (const x of RASAMS) yield { style, x }; },
  build(ctx) {
    const { style, x, method, diet } = ctx;
    const [id, rn, lines, needsGarlic] = x;
    if (needsGarlic && diet === 'jain') throw new Invalid('garlic');
    if (['beetroot'].includes(id) && diet === 'jain') throw new Invalid('root');
    const r = new Recipe(ctx);
    const name = style.tpl.replace('{r}', rn);
    const main = r.addAll(lines);
    r.add('tamarind', 1, 'tsp'); r.add('rasam_powder', style.spicy ? 2 : 1.5, 'tsp'); r.add('turmeric', 0.25, 'tsp'); r.add('salt', 1, 'tsp');
    if (id === 'paruppu' || id === 'mysore') r.add('toor_dal', 0.25, 'cup', 'cooked and mashed');
    r.add('water', 3, 'cup');
    if (method === 'instant_pot') r.step(`Add ${C.list(main)} with the tamarind, rasam powder, turmeric, salt and 3 cups water to the Instant Pot; Sauté until it starts to froth.`);
    else r.step(`In a pot, boil ${C.list(main)} with the tamarind extract, rasam powder, turmeric and salt in 3 cups water for 8 minutes until the raw smell of tamarind goes.`);
    if (r.has('toor_dal')) r.step('Add the mashed toor dal and stir well.');
    r.step('Lower the heat and let the rasam rise and froth at the top — switch off just before it boils. Never boil rasam hard after this point.');
    if (style.sweet) { r.add('jaggery', 1, 'tsp'); r.step('Stir in a little jaggery for the gentle Karnataka-style sweetness.'); }
    const fat = r.add(style.coconutOil ? 'coconut_oil' : 'ghee', 1, 'tbsp');
    const t = r.addAll([['mustard_seeds', 1, 'tsp'], ['cumin', 0.5, 'tsp'], ['dry_red_chili', 2, 'pcs'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']]);
    r.step(`Temper with ${fat}, ${C.list(t)} and pour over the rasam.`);
    if (!r.has('coriander_leaves')) r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = C.serve(r, ['Steamed Rice', 'Papad'], 'Serve hot as a soup, or');
    r.step(s.text.replace('Serve hot as a soup, or with', 'Serve hot as a soup, or with'));
    r.tip('Rasam is a great digestive and is often sipped warm when someone has a cold.');
    return {
      name, english_name: `${style.cuisine.split(' (')[0]} ${rn.replace(/\s*\(.*\)/, '')} (spiced tamarind broth)`, cuisine: style.cuisine, zone: 'South', state: null,
      course: 'Soup', category: 'Rasam', main_ingredient: rn.split(' ')[0], prep_time: 10, cook_time: 20, difficulty: 'Easy', spice_level: style.spicy ? 4 : 3,
      pairs_with: s.pairs, flavour: 'peppery, tangy', tags: ['rasam', 'soup', 'south-indian', id, style.id, 'comfort-food'],
    };
  },
};

// ---------------- Kadhi ----------------
const KADHI_STYLES = [
  { id: 'punjabi', tpl: 'Punjabi {a}Kadhi', cuisine: 'Punjabi', tempering: [['cumin', 1, 'tsp'], ['methi_seeds', 0.25, 'tsp'], ['dry_red_chili', 2, 'pcs'], ['hing', 0.25, 'tsp']], arom: 'onion_ginger_garlic', thick: true, pairs: ['Steamed Rice', 'Jeera Rice'] },
  { id: 'gujarati', tpl: 'Gujarati {a}Kadhi', cuisine: 'Gujarati', tempering: [['mustard_seeds', 0.5, 'tsp'], ['cumin', 0.5, 'tsp'], ['cloves', 3, 'pcs'], ['cinnamon', 1, 'pcs'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']], arom: 'ginger_chili', sweet: true, pairs: ['Khichdi', 'Plain Rice'] },
  { id: 'rajasthani', tpl: 'Rajasthani {a}Kadhi', cuisine: 'Rajasthani', tempering: [['cumin', 1, 'tsp'], ['methi_seeds', 0.25, 'tsp'], ['dry_red_chili', 3, 'pcs'], ['hing', 0.25, 'tsp']], arom: 'ginger_garlic_only', thick: true, pairs: ['Bajra Roti', 'Steamed Rice'] },
  { id: 'sindhi', tpl: 'Sindhi {a}Kadhi', cuisine: 'Sindhi', tempering: [['cumin', 1, 'tsp'], ['methi_seeds', 0.25, 'tsp']], arom: 'ginger_chili', sindhi: true, pairs: ['Steamed Rice', 'Bhindi Fry'] },
  { id: 'maharashtrian', tpl: 'Maharashtrian {a}Kadhi', cuisine: 'Maharashtrian', tempering: [['mustard_seeds', 0.5, 'tsp'], ['cumin', 0.5, 'tsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']], arom: 'ginger_chili', sweet: true, pairs: ['Steamed Rice', 'Masale Bhaat'] },
  { id: 'mor_kuzhambu', tpl: '{a}Mor Kuzhambu', cuisine: 'Tamil', tempering: [['mustard_seeds', 1, 'tsp'], ['dry_red_chili', 2, 'pcs'], ['curry_leaves', 1, 'sprig']], arom: 'none', coconut: true, pairs: ['Steamed Rice'] },
  { id: 'majjige_huli', tpl: '{a}Majjige Huli', cuisine: 'Karnataka (Udupi)', tempering: [['mustard_seeds', 1, 'tsp'], ['curry_leaves', 1, 'sprig'], ['hing', 0.25, 'tsp']], arom: 'none', coconut: true, pairs: ['Steamed Rice'] },
  { id: 'pulissery', tpl: '{a}Pulissery', cuisine: 'Kerala', tempering: [['mustard_seeds', 1, 'tsp'], ['methi_seeds', 0.25, 'tsp'], ['dry_red_chili', 2, 'pcs'], ['curry_leaves', 2, 'sprig']], arom: 'none', coconut: true, pairs: ['Kerala Matta Rice'] },
];
const KADHI_ADD = [
  { key: null, n: '' }, { key: 'pakora', n: 'Pakora ' }, { key: 'boondi', n: 'Boondi ' }, { key: 'okra', n: 'Bhindi ' },
  { key: 'spinach', n: 'Palak ' }, { key: 'methi_leaves', n: 'Methi ' }, { key: 'bottle_gourd', n: 'Lauki ' }, { key: 'ash_gourd', n: 'Kumbalanga ' },
  { key: 'colocasia', n: 'Arbi ' }, { key: 'pumpkin', n: 'Mathanga ' }, { key: 'mango', n: 'Mambazha (Ripe Mango) ' }, { key: 'cucumber', n: 'Vellari ' },
  { key: 'drumstick', n: 'Drumstick ' }, { key: 'mixed_veg', n: 'Mixed Veg ' }, { key: 'chayote', n: 'Chow Chow ' },
];
const SOUTH_K = ['mor_kuzhambu', 'majjige_huli', 'pulissery'];
const kadhi = {
  id: 'kadhi',
  diets: ['regular', 'nog', 'jain'],
  methods: () => ['stovetop'],
  *enumerate() {
    for (const style of KADHI_STYLES) for (const a of KADHI_ADD) {
      const south = SOUTH_K.includes(style.id);
      if (south && ['pakora', 'boondi', 'methi_leaves', 'mixed_veg'].includes(a.key)) continue;
      if (!south && ['ash_gourd', 'mango', 'cucumber', 'chayote', 'pumpkin'].includes(a.key)) continue;
      if (style.id === 'sindhi' && a.key && a.key !== 'mixed_veg' && a.key !== 'drumstick' && a.key !== 'okra') continue;
      yield { style, a };
    }
  },
  build(ctx) {
    const { style, a } = ctx;
    if (a.key && !['pakora', 'boondi'].includes(a.key)) C.guardMain(ctx, [a.key]);
    const r = new Recipe(ctx);
    const south = SOUTH_K.includes(style.id);
    const display = south ? a.n.replace(/^(Bhindi|Palak|Lauki|Arbi|Drumstick) $/, (m) => ({ 'Bhindi ': 'Vendakkai ', 'Palak ': 'Keerai ', 'Lauki ': 'Suraikkai ', 'Arbi ': 'Seppankizhangu ', 'Drumstick ': 'Murungakkai ' }[m])) : a.n;
    const name = style.tpl.replace('{a}', display);
    if (style.sindhi) {
      r.add('besan', 0.5, 'cup'); r.add('tamarind', 1, 'tbsp'); r.add('tomato', 2, 'pcs', 'puréed'); r.add('water', 4, 'cup');
      r.step('Roast the besan in 2 tbsp oil on low heat, stirring constantly, until it turns golden and smells nutty (8–10 minutes).');
    } else {
      const y = r.add('curd', 1.5, 'cup', 'slightly sour');
      r.add('besan', south ? 1 : 4, 'tbsp'); r.add('water', 3, 'cup');
      r.pre(`Whisk the ${y}, ${south ? '1 tbsp' : '4 tbsp'} besan, turmeric and 3 cups water until completely lump-free.`);
    }
    r.add('turmeric', 0.5, 'tsp'); r.add('salt', 1, 'tsp');
    if (style.coconut) {
      r.add('coconut', 0.5, 'cup'); r.add('green_chili', 2, 'pcs'); r.add('cumin', 1, 'tsp');
      if (style.id !== 'pulissery') r.add('chana_tempering', 1, 'tbsp', 'soaked');
      r.pre('Grind the coconut, green chillies and cumin (and soaked chana dal, if using) to a fine paste.');
    }
    let vegText = '';
    if (a.key === 'pakora') {
      r.add('besan', 0.75, 'cup', 'for pakoras'); r.add('carom', 0.25, 'tsp'); r.add('oil', null, null, 'for deep-frying'); r.add('oil', 2, 'tbsp', 'absorbed while frying');
      if (ctx.diet === 'regular') r.add('onion', 1, 'pcs', 'thinly sliced, for pakoras');
      r.pre(`Make a thick batter with the besan, ajwain, salt, chilli powder${ctx.diet === 'regular' ? ' and sliced onion' : ''}; drop spoonfuls into hot oil and fry the pakoras until golden. Drain.`);
      vegText = 'Add the pakoras 5 minutes before serving so they soak up the kadhi.';
    } else if (a.key === 'boondi') {
      r.add('boondi', 0.75, 'cup'); vegText = 'Add the boondi just before serving.';
    } else if (a.key) {
      const qty = { okra: [12, 'pcs', 'cut and shallow-fried'], spinach: [2, 'cup', 'chopped'], methi_leaves: [1, 'cup', 'chopped'], bottle_gourd: [1.5, 'cup', 'cubed and boiled'], ash_gourd: [1.5, 'cup', 'cubed and boiled'], colocasia: [6, 'pcs', 'boiled, peeled and shallow-fried'], pumpkin: [1.5, 'cup', 'cubed and boiled'], mango: [1, 'pcs', 'small ripe mango, peeled'], cucumber: [1.5, 'cup', 'cubed and boiled'], drumstick: [2, 'pcs', 'cut and boiled'], mixed_veg: [1.5, 'cup', 'boiled'], chayote: [1.5, 'cup', 'cubed and boiled'] }[a.key];
      const vn = r.add(a.key, ...qty);
      vegText = `Add the prepared ${vn} and simmer for 5 minutes.`;
    }
    if (style.sindhi) {
      r.add('mixed_veg', a.key ? 0 : 1.5, 'cup');
      r.step('Gradually whisk in the water and tomato purée, add turmeric, salt and tamarind and simmer for 20 minutes, stirring occasionally.');
    } else {
      r.step(`Bring the curd mixture to a boil on medium heat, stirring continuously so it does not split. Lower the heat and simmer for ${south ? 5 : 20} minutes${style.thick ? ' until thick and silky' : ''}.`);
    }
    if (style.coconut) r.step('Stir in the coconut paste and heat through — do not boil after this.');
    if (style.sweet) { r.add('sugar', 1, 'tbsp'); r.step('Add the sugar for the typical sweet-tangy balance.'); }
    if (vegText) r.step(vegText);
    const fat = r.add(south ? 'coconut_oil' : 'ghee', 1.5, 'tbsp');
    const t = r.addAll(style.tempering);
    r.step(`Heat the ${fat} and add ${C.list(t)}.`);
    const ar = C.aromatics(r, style.arom); if (ar) r.step(ar);
    r.step('Pour the tempering over the kadhi and stir.');
    r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = C.serve(r, style.pairs);
    r.step(`Garnish with coriander. ${s.text}`);
    r.tip('Slightly sour curd gives the best kadhi. Keep stirring until the first boil to stop it curdling.');
    return {
      name, english_name: `${style.cuisine.split(' (')[0]} ${a.key ? display.trim() + ' ' : ''}Yoghurt Curry`, cuisine: style.cuisine, zone: south ? 'South' : style.id === 'punjabi' ? 'North' : 'West', state: null,
      course: 'Main Course', category: south ? 'Buttermilk Curry' : 'Kadhi', main_ingredient: a.key ? display.trim() : 'Yoghurt & Besan',
      prep_time: a.key === 'pakora' ? 25 : 10, cook_time: south ? 20 : 35, difficulty: a.key === 'pakora' ? 'Medium' : 'Easy', spice_level: 2,
      pairs_with: s.pairs, flavour: 'tangy, comforting', tags: ['kadhi', 'yoghurt', style.id, ...(a.key ? [a.key] : [])],
    };
  },
};

// ---------------- Legume curries (chole, rajma, usal...) ----------------
const LEGUMES = [
  { key: 'chickpeas', n: 'Chole', ta: 'Kadala', pc: 6 }, { key: 'rajma', n: 'Rajma', pc: 8 }, { key: 'black_chana', n: 'Kala Chana', ta: 'Kala Chana', pc: 7 },
  { key: 'lobia', n: 'Lobia', pc: 5 }, { key: 'white_peas', n: 'Safed Vatana', pc: 5 }, { key: 'matki_sprouts', n: 'Matki', pc: 1, sprout: true },
  { key: 'moong_sprouts', n: 'Moong Sprouts', pc: 1, sprout: true }, { key: 'moong_whole', n: 'Sabut Moong', pc: 4 }, { key: 'horse_gram', n: 'Kulith', pc: 7 },
];
const LEG_STYLES = [
  { id: 'punjabi', tpl: 'Punjabi {a}{l} Masala', cuisine: 'Punjabi', spice: 3, base: 'onion_tomato', powders: [['chole_masala', 2, 'tsp'], ['kashmiri_chili', 1, 'tsp'], ['coriander_powder', 1, 'tsp']], tea: true, pairs: ['Bhature', 'Jeera Rice', 'Kulcha'] },
  { id: 'pindi', tpl: 'Amritsari Pindi {a}{l}', cuisine: 'Punjabi', spice: 4, base: 'dry', powders: [['chole_masala', 1, 'tbsp'], ['amchur', 1, 'tsp'], ['black_pepper', 0.5, 'tsp']], tea: true, dry: true, pairs: ['Kulcha', 'Bhature'] },
  { id: 'dhaba', tpl: 'Dhaba-Style {a}{l} Curry', cuisine: 'North Indian (Dhaba-style)', spice: 4, base: 'onion_tomato', powders: [['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1.5, 'tsp'], ['garam_masala', 1, 'tsp']], pairs: ['Jeera Rice', 'Tandoori Roti'] },
  { id: 'kerala', tpl: 'Kerala {a}{l} Curry', cuisine: 'Kerala', spice: 3, base: 'roasted_coconut', powders: [['coriander_powder', 1.5, 'tsp'], ['kashmiri_chili', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']], fat: 'coconut_oil', pairs: ['Puttu', 'Appam'] },
  { id: 'goan', tpl: 'Goan {a}{l} Xacuti', cuisine: 'Goan', spice: 3, base: 'roasted_coconut', powders: [['xacuti_masala', 2, 'tsp']], fat: 'coconut_oil', pairs: ['Goan Poi', 'Steamed Rice'] },
  { id: 'usal', tpl: 'Maharashtrian {a}{l} Usal', cuisine: 'Maharashtrian', spice: 3, base: 'peanut_coconut', powders: [['goda_masala', 2, 'tsp'], ['red_chili_powder', 1, 'tsp']], pairs: ['Pav', 'Bhakri'], extra: [['kokum', 3, 'pcs'], ['jaggery', 1, 'tsp']] },
  { id: 'misal', tpl: 'Kolhapuri {a}{l} Misal', cuisine: 'Kolhapuri', spice: 5, base: 'roasted_coconut', powders: [['kolhapuri_masala', 1, 'tbsp']], pairs: ['Pav', 'Farsan'], misal: true },
  { id: 'gujarati', tpl: 'Gujarati {a}{l} Nu Shaak', cuisine: 'Gujarati', spice: 2, base: 'tomato', powders: [['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1, 'tsp']], fat: 'groundnut_oil', extra: [['jaggery', 1, 'tbsp'], ['lemon', 1, 'tbsp']], pairs: ['Rotli', 'Plain Rice'] },
  { id: 'rajasthani', tpl: 'Rajasthani {a}{l} Kadhi-Wale', cuisine: 'Rajasthani', spice: 3, base: 'yogurt', powders: [['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1, 'tsp']], fat: 'ghee', pairs: ['Bajra Roti'] },
  { id: 'sundal', tpl: '{a}{l} Sundal', cuisine: 'Tamil', spice: 1, base: 'sundal', powders: [], dry: true, fat: 'coconut_oil', pairs: ['Evening tea'], snack: true },
  { id: 'ghugni', tpl: 'Bengali {a}{l} Ghugni', cuisine: 'Bengali', spice: 2, base: 'tomato', powders: [['cumin_powder', 1, 'tsp'], ['coriander_powder', 1, 'tsp'], ['garam_masala', 0.5, 'tsp']], fat: 'mustard_oil', pairs: ['Luchi', 'Puffed Rice'] },
  { id: 'kashmiri', tpl: 'Kashmiri Dum {a}{l}', cuisine: 'Kashmiri Pandit', spice: 2, base: 'yogurt', powders: [['kashmiri_chili', 2, 'tsp'], ['fennel_powder', 1.5, 'tsp'], ['dry_ginger', 1, 'tsp']], fat: 'mustard_oil', noOG: true, pairs: ['Steamed Rice'] },
  { id: 'chettinad', tpl: 'Chettinad {a}{l} Kuzhambu', cuisine: 'Chettinad', spice: 4, base: 'roasted_coconut', powders: [['chettinad_masala', 2, 'tsp']], fat: 'sesame_oil', pairs: ['Steamed Rice', 'Parotta'] },
  { id: 'andhra', tpl: 'Andhra {a}{l} Curry', cuisine: 'Andhra', spice: 5, base: 'tamarind', powders: [['red_chili_powder', 2, 'tsp'], ['coriander_powder', 1, 'tsp']], pairs: ['Steamed Rice'] },
  { id: 'hyderabadi', tpl: 'Hyderabadi {a}{l} Salan', cuisine: 'Hyderabadi', spice: 4, base: 'peanut_sesame', powders: [['red_chili_powder', 1, 'tsp'], ['coriander_powder', 1, 'tsp']], pairs: ['Bagara Rice'] },
];
const LEG_ADD = [{ key: null, n: '' }, { key: 'potato', n: 'Aloo ', q: [2, 'pcs', 'boiled and cubed'] }, { key: 'spinach', n: 'Palak ', q: [2, 'cup', 'chopped'] }, { key: 'paneer', n: 'Paneer ', q: [150, 'g', 'cubed'] }, { key: 'mushroom', n: 'Mushroom ', q: [150, 'g', 'sliced'] }];

const legume = {
  id: 'legume_curry',
  diets: ['regular', 'nog', 'jain', 'vegan'],
  methods: () => ['pressure_cooker', 'instant_pot'],
  *enumerate() {
    for (const style of LEG_STYLES) for (const l of LEGUMES) for (const a of LEG_ADD) {
      if (style.misal && !['matki_sprouts', 'moong_sprouts', 'white_peas', 'moong_whole'].includes(l.key)) continue;
      if (style.id === 'usal' && !['matki_sprouts', 'moong_sprouts', 'white_peas', 'moong_whole', 'black_chana', 'lobia'].includes(l.key)) continue;
      if (style.id === 'pindi' && l.key !== 'chickpeas' && l.key !== 'black_chana') continue;
      if ((style.snack || style.misal) && a.key) continue;
      if (a.key === 'paneer' && !['punjabi', 'dhaba', 'kashmiri', 'gujarati'].includes(style.id)) continue;
      if (a.key === 'mushroom' && !['punjabi', 'dhaba', 'kerala', 'goan', 'chettinad'].includes(style.id)) continue;
      yield { style, l, a };
    }
  },
  build(ctx) {
    const { style, l, a, method, diet } = ctx;
    if (a.key) C.guardMain(ctx, [a.key]);
    if (a.key === 'paneer' && diet === 'vegan') throw new Invalid('paneer');
    const r = new Recipe(ctx);
    const ln = style.id === 'kerala' && l.key === 'chickpeas' ? 'Kadala' : l.n;
    const name = style.tpl.replace('{a}', a.n || '').replace('{l}', ln);
    r.add(l.key, l.sprout ? 2.5 : 1, 'cup', l.sprout ? 'sprouted' : 'soaked overnight');
    r.add('salt', 1, 'tsp');
    if (l.sprout) r.pre(`Rinse the ${l.n.toLowerCase()} sprouts${l.key === 'matki_sprouts' ? ' (soak matki 8 hours, drain and keep covered 24 hours to sprout)' : ''}.`);
    else r.pre(`Soak the ${l.n.toLowerCase()} overnight in plenty of water; drain.`);
    const pc = method === 'instant_pot' ? `pressure cook on High for ${l.pc * 4 + 8} minutes with a natural release` : `pressure-cook for ${l.pc} whistle${l.pc > 1 ? 's' : ''}`;
    if (style.tea) { r.add('tea_leaves', 1, 'tsp', 'tied in muslin'); r.step(`Add the drained ${l.n.toLowerCase()}, salt, 3 cups water and the tea bundle (for the classic dark colour) and ${pc}. Discard the tea.`); }
    else r.step(`Add the ${l.n.toLowerCase()} with salt and ${l.sprout ? '1 cup' : '3 cups'} water and ${pc}. Keep the cooking water.`);
    const fat = r.add(style.fat || 'oil', 3, 'tbsp');
    const t = [r.add('cumin', 1, 'tsp'), r.add('bay_leaf', 1, 'pcs')];
    if (style.fat === 'coconut_oil' || style.base === 'sundal') t.push(r.add('mustard_seeds', 1, 'tsp'), r.add('curry_leaves', 1, 'sprig'));
    if (diet === 'jain') t.push(r.add('hing', 0.25, 'tsp'));
    r.step(`Heat the ${fat} and add ${C.list(t)}.`);
    if (style.base === 'sundal') {
      r.add('coconut', 4, 'tbsp'); r.add('green_chili', 2, 'pcs', 'chopped'); r.add('urad_tempering', 1, 'tsp'); r.add('hing', 0.25, 'tsp');
      r.step(`Add the urad dal, green chillies and hing, then the drained ${l.n.toLowerCase()}; toss for 2 minutes and finish with grated coconut.`);
    } else {
      if (!style.noOG) { const ar = C.aromatics(r, 'onion_ginger_garlic', { gravy: !style.dry }); if (ar) r.step(ar); } else if (diet !== 'jain') { r.add('hing', 0.25, 'tsp'); }
      const pw = C.powders(r, style.powders.length ? style.powders : [['turmeric', 0.25, 'tsp']]);
      r.step(`Add ${pw}; stir for 30 seconds.`);
      if (style.base === 'dry') { r.add('tomato', 1, 'pcs', 'finely chopped'); r.step('Add the tomato and cook until soft.'); }
      else { const b = C.gravyBase(r, style.base); if (b) r.step(b); }
      const legName = l.n.toLowerCase();
      r.step(`Add the cooked ${legName} with ${style.dry ? 'just a splash' : '1–1½ cups'} of their cooking water${a.key && a.key !== 'spinach' ? ` and the ${r.add(a.key, ...a.q)}` : ''}. Mash a few to thicken and simmer for ${style.dry ? 8 : 15} minutes.`);
      if (a.key === 'spinach') { r.add('spinach', ...a.q); r.step('Stir in the spinach and cook until just wilted.'); }
      if (style.extra) { r.addAll(style.extra); r.step(`Stir in ${C.list(style.extra.map((e) => r.n(e[0])))} to balance the flavours.`); }
      if (style.misal) {
        r.add('sev', 1, 'cup', 'farsan, for topping'); if (diet === 'regular') r.add('onion', 1, 'pcs', 'chopped, for topping'); r.add('lemon', 1, 'pcs', 'wedges');
        r.step(`To serve, ladle the fiery tarri (gravy) into bowls and top with farsan${diet === 'regular' ? ', chopped onion' : ''}, coriander and a squeeze of lemon.`);
      }
      if (style.dry) { r.add('ginger', 1, 'inch', 'julienned'); r.step('Finish with julienned ginger and a drizzle of hot oil poured over the top.'); }
    }
    if (!r.has('coriander_leaves')) r.add('coriander_leaves', 2, 'tbsp', 'chopped');
    const s = C.serve(r, style.pairs);
    r.step(`Garnish with coriander. ${s.text}`);
    r.tip(l.sprout ? 'Do not overcook sprouts — they should keep a slight bite.' : 'Soak overnight for even cooking; add a pinch of baking soda only if your legumes are old and hard.');
    return {
      name, english_name: `${style.cuisine.split(' (')[0]} ${a.key ? a.n : ''}${l.n} Curry`, cuisine: style.cuisine, zone: ['kerala', 'chettinad', 'andhra', 'hyderabadi', 'sundal'].includes(style.id) ? 'South' : ['ghugni'].includes(style.id) ? 'East' : ['punjabi', 'pindi', 'dhaba', 'kashmiri'].includes(style.id) ? 'North' : 'West', state: null,
      course: style.snack ? 'Snack' : 'Main Course', category: style.snack ? 'Sundal' : 'Legume Curry', main_ingredient: l.n,
      prep_time: 15, cook_time: method === 'instant_pot' ? l.pc * 4 + 30 : l.pc * 3 + 25, soak_time: l.sprout ? 0 : 480,
      difficulty: style.base === 'roasted_coconut' || style.misal ? 'Medium' : 'Easy', spice_level: style.spice, pairs_with: s.pairs,
      flavour: style.misal ? 'fiery, street-style' : null, tags: ['legumes', 'protein', 'high-fibre', style.id, l.key, ...(a.key ? [a.key] : [])],
    };
  },
};

module.exports = [dal, sambar, rasam, kadhi, legume];
