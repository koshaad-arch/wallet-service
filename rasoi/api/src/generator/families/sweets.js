'use strict';
const { Recipe, Invalid } = require('../recipe');
const C = require('../common');

const SWEETENER = {
  stovetop: { key: 'sugar', n: 'sugar', note: undefined },
  jaggery: { key: 'jaggery', n: 'jaggery', note: 'grated' },
  dates: { key: 'date_syrup', n: 'date paste', note: 'or 10 soft dates blended' },
};
const FLAVOUR = {
  cardamom: { label: '', add: [['cardamom_powder', 0.5, 'tsp']], text: 'cardamom powder' },
  kesar_pista: { label: 'Kesar Pista ', add: [['saffron', 1, 'pinch'], ['pistachio', 2, 'tbsp', 'slivered']], text: 'saffron and slivered pistachios' },
  rose: { label: 'Rose ', add: [['rose_water', 1, 'tsp'], ['cardamom_powder', 0.25, 'tsp']], text: 'rose water and a little cardamom' },
  dry_fruit: { label: 'Dry Fruit ', add: [['cashew', 10, 'pcs', 'chopped'], ['almond', 10, 'pcs', 'slivered'], ['raisins', 1, 'tbsp']], text: 'chopped cashews, almonds and raisins' },
};

// ---------------- Halwa ----------------
const HALWA = [
  ['carrot', 'Gajar', [500, 'g', 'grated'], 'milk'], ['semolina', 'Sooji', [0.5, 'cup'], 'water'], ['moong_dal', 'Moong Dal', [0.5, 'cup', 'soaked and ground'], 'milk', 'Hard'],
  ['bottle_gourd', 'Lauki', [500, 'g', 'grated'], 'milk'], ['beetroot', 'Beetroot', [400, 'g', 'grated'], 'milk'], ['wheat_flour', 'Aate Ka', [0.5, 'cup'], 'water'],
  ['almond', 'Badam', [1, 'cup', 'soaked, peeled and ground'], 'milk', 'Medium'], ['besan', 'Besan', [0.75, 'cup'], 'milk'], ['pumpkin', 'Kaddu', [500, 'g', 'grated'], 'milk'],
  ['sweet_potato', 'Shakarkandi', [400, 'g', 'boiled and mashed'], 'milk'], ['banana', 'Kele Ka', [3, 'pcs', 'ripe, mashed'], 'water'], ['pineapple', 'Pineapple Sheera', [1, 'cup', 'finely chopped'], 'water', 'Easy', 'semolina'],
  ['papaya', 'Papita', [2, 'cup', 'ripe, mashed'], 'milk'], ['apple', 'Seb Ka', [3, 'pcs', 'grated'], 'milk'], ['dates', 'Khajur', [1.5, 'cup', 'chopped'], 'milk'],
  ['ragi_flour', 'Ragi', [0.5, 'cup'], 'water'], ['oats', 'Oats', [0.75, 'cup', 'powdered'], 'milk'], ['chana_dal', 'Chana Dal', [0.5, 'cup', 'soaked and ground'], 'milk', 'Hard'],
  ['ash_gourd', 'Kasi (Ash Gourd)', [500, 'g', 'grated and squeezed'], 'water'], ['mango', 'Aam Ka', [2, 'cup', 'pulp'], 'water', 'Easy', 'semolina'], ['singhara_flour', 'Singhare Ka', [0.5, 'cup'], 'water'],
  ['makhana', 'Makhana', [2, 'cup', 'roasted and powdered'], 'milk'], ['dalia', 'Dalia', [0.5, 'cup'], 'milk'], ['kuttu_flour', 'Kuttu Ka', [0.5, 'cup'], 'water'],
];
const halwa = {
  id: 'halwa',
  diets: ['regular', 'vegan'],
  methods: () => ['stovetop', 'jaggery', 'dates'],
  *enumerate() { for (const h of HALWA) for (const fk of Object.keys(FLAVOUR)) yield { h, fk, f: FLAVOUR[fk] }; },
  build(ctx) {
    const { h, f, method, diet } = ctx;
    const [hk, hn, hq, liquid, diff, extraBase] = h;
    if (method === 'dates' && ['dates'].includes(hk)) throw new Invalid('dates');
    const r = new Recipe(ctx);
    const name = `${f.label}${hn}${/Halwa|Sheera/.test(hn) ? '' : ' Halwa'}`.replace(/\s{2,}/g, ' ');
    const main = r.add(hk, ...hq);
    if (extraBase) r.add(extraBase, 0.5, 'cup');
    const fat = r.add(diet === 'vegan' ? 'coconut_oil' : 'ghee', 4, 'tbsp');
    const sw = SWEETENER[method];
    const swName = r.add(sw.key, method === 'dates' ? 0.5 : 0.75, 'cup', sw.note);
    const liq = liquid === 'milk' ? r.add('milk', 2, 'cup') : r.add('water', 1.5, 'cup');
    const fl = r.addAll(f.add);
    const flour = ['semolina', 'wheat_flour', 'besan', 'ragi_flour', 'singhara_flour', 'kuttu_flour', 'oats', 'dalia', 'makhana'].includes(hk) || extraBase;
    const paste = ['moong_dal', 'chana_dal', 'almond'].includes(hk);
    if (flour) {
      r.step(`Heat the ${fat} in a heavy kadai and roast the ${extraBase ? r.n(extraBase) : main} on low heat, stirring constantly, until golden and aromatic (${hk === 'besan' || hk === 'wheat_flour' ? '12–15' : '6–8'} minutes).`);
      r.step(`Meanwhile, heat the ${liq}${method === 'jaggery' ? '' : ` with the ${swName}`}. Carefully pour it into the roasted ${extraBase ? 'semolina' : 'flour'} — it will splutter — and stir vigorously to avoid lumps.`);
      if (extraBase) r.step(`Fold in the ${main} and cook for 2 minutes.`);
    } else if (paste) {
      r.step(`Cook the ${main} in the ${fat} on low heat, stirring continuously, until it turns golden, grainy and releases ghee (25–30 minutes for dal, 10 for almonds). This needs patience.`);
      r.step(`Add the warm ${liq}${method === 'jaggery' ? '' : ` and ${swName}`} and stir until absorbed.`);
    } else {
      r.step(`Cook the ${main} with the ${liq} in a heavy pan, stirring often, until ${liquid === 'milk' ? 'the milk is completely absorbed' : 'soft and the water evaporates'} (20–30 minutes).`);
      r.step(`Add the ${fat} and ${method === 'jaggery' ? '' : `${swName} and `}cook, stirring, until the mixture leaves the sides of the pan and turns glossy.`);
    }
    if (method === 'jaggery') r.step(`Switch off the heat, let it cool for 2 minutes, then stir in the ${swName} (adding jaggery off the heat prevents milk from curdling).`);
    r.step(`Stir in ${f.text} and serve warm.`);
    r.tip(method === 'dates' ? 'Date paste caramelises quickly — keep the heat low after adding it.' : 'Halwa thickens as it cools; add a splash of warm milk while reheating.');
    return {
      name, english_name: `${hn.replace(/ Ka$/, '')} pudding (halwa)`, cuisine: ['Kasi (Ash Gourd)'].includes(hn) ? 'Karnataka' : 'North Indian', zone: 'North', state: null, course: 'Dessert', category: 'Halwa',
      main_ingredient: hn.replace(/ Ka$| Sheera/, ''), prep_time: 10, cook_time: paste ? 45 : flour ? 20 : 35, difficulty: diff || 'Easy', spice_level: 1, pairs_with: ['Puri'], flavour: 'rich, ghee-roasted',
      tags: ['dessert', 'halwa', 'festive', 'mithai', hk, ...(method !== 'stovetop' ? ['refined-sugar-free'] : [])],
    };
  },
};

// ---------------- Kheer / Payasam ----------------
const KHEER = [['basmati_rice', 'Chawal Ki Kheer', [0.25, 'cup', 'soaked']], ['vermicelli', 'Semiya Kheer', [0.5, 'cup', 'roasted']], ['sabudana', 'Sabudana Kheer', [0.33, 'cup', 'soaked']], ['bottle_gourd', 'Lauki Ki Kheer', [1.5, 'cup', 'grated']],
  ['makhana', 'Makhana Kheer', [1.5, 'cup', 'roasted and crushed']], ['dalia', 'Dalia Kheer', [0.33, 'cup', 'roasted']], ['carrot', 'Gajar Ki Kheer', [1.5, 'cup', 'grated']], ['sweet_corn', 'Corn Kheer', [1, 'cup', 'coarsely ground']],
  ['moong_dal', 'Paruppu Payasam', [0.33, 'cup', 'roasted']], ['chana_dal', 'Kadala Parippu Payasam', [0.33, 'cup']], ['foxtail_millet', 'Millet Kheer', [0.33, 'cup']], ['samak_rice', 'Samak Rice Kheer', [0.33, 'cup']],
  ['oats', 'Oats Kheer', [0.5, 'cup']], ['apple', 'Apple Kheer', [2, 'pcs', 'grated and sautéed']], ['mango', 'Aam Ki Kheer', [1, 'cup', 'pulp, added after cooling']], ['beetroot', 'Beetroot Kheer', [1, 'cup', 'grated']],
  ['paneer', 'Paneer Kheer', [150, 'g', 'grated']], ['dates', 'Khajur Kheer', [0.5, 'cup', 'chopped']], ['pumpkin', 'Kaddu Ki Kheer', [1.5, 'cup', 'grated']], ['quinoa', 'Quinoa Kheer', [0.33, 'cup']], ['idli_rice', 'Ada Pradhaman', [0.5, 'cup', 'rice ada (flakes)']], ['poha', 'Aval Payasam', [0.5, 'cup']]];
const PAYASAM = new Set(['moong_dal', 'chana_dal', 'idli_rice', 'poha']);
const kheer = {
  id: 'kheer',
  diets: ['regular', 'vegan'],
  methods: () => ['stovetop', 'jaggery', 'instant_pot'],
  *enumerate() { for (const k of KHEER) for (const fk of Object.keys(FLAVOUR)) { if (PAYASAM.has(k[0]) && fk === 'rose') continue; yield { k, fk, f: FLAVOUR[fk] }; } },
  build(ctx) {
    const { k, f, method, diet } = ctx;
    const [kk, kn, kq] = k;
    if (diet === 'vegan' && kk === 'paneer') throw new Invalid('paneer');
    const r = new Recipe(ctx);
    const south = PAYASAM.has(kk);
    const name = `${f.label}${kn}`;
    const main = r.add(kk, ...kq);
    const milk = south || diet === 'vegan' ? r.add('coconut_milk', 2, 'cup') : r.add('milk', 1, 'l', 'full-fat');
    const sw = method === 'jaggery' || south ? r.add('jaggery', 0.75, 'cup', 'grated') : r.add('sugar', 0.5, 'cup');
    const fat = r.add('ghee', 1, 'tbsp');
    const fl = r.addAll(f.add);
    if (south) {
      r.add('water', 2, 'cup');
      r.step(`Roast the ${main} in the ${fat} until fragrant, then pressure-cook or simmer with 2 cups water until soft.`);
      r.step(`Melt the ${sw} with ¼ cup water, strain to remove impurities and add to the cooked ${main}. Simmer for 5 minutes.`);
      r.step(`Lower the heat, stir in the ${milk} and warm through without boiling.`);
    } else if (method === 'instant_pot') {
      r.step(`Add the ${main}, ${milk} and ${fat} to the Instant Pot. Use the "Porridge" or Pressure Cook (High) setting for 15 minutes; natural release fully.`);
      r.step(`Switch to Sauté, add the ${sw} and simmer, stirring, until slightly thick.`);
    } else {
      r.step(`Bring the ${milk} to a boil in a heavy-bottomed pan. Add the ${main}${kk === 'mango' ? ' only after the kheer cools — skip this step for now' : ''} and simmer on low heat, stirring and scraping the sides often, for 25–40 minutes until thick and creamy.`);
      r.step(method === 'jaggery' ? `Switch off the heat, cool for 5 minutes and stir in the ${sw} (adding jaggery to boiling milk can curdle it).` : `Stir in the ${sw} and simmer for 5 more minutes.`);
    }
    r.step(`Add ${f.text}${south ? ' and ghee-fried cashews, raisins and coconut slivers' : ''}.`);
    if (south) { r.add('cashew', 10, 'pcs'); r.add('raisins', 1, 'tbsp'); }
    r.step(kk === 'mango' ? 'Cool completely, fold in the mango pulp and chill before serving.' : 'Serve warm or chilled.');
    r.tip('A heavy-bottomed pan and frequent stirring prevent the milk from scorching.');
    return {
      name, english_name: `${kn.replace(/ Ki| Ka/, '')} (Indian ${south ? 'coconut-milk pudding' : 'milk pudding'})`, cuisine: south ? 'South Indian' : 'North Indian', zone: south ? 'South' : 'North', state: null,
      course: 'Dessert', category: south ? 'Payasam' : 'Kheer', main_ingredient: kn.split(' ')[0], prep_time: 10, cook_time: method === 'instant_pot' ? 30 : 45, difficulty: 'Easy', spice_level: 1,
      pairs_with: ['Puri', 'Festive thali'], flavour: 'creamy, fragrant', tags: ['dessert', south ? 'payasam' : 'kheer', 'festive', kk, ...(kk === 'sabudana' || kk === 'makhana' || kk === 'samak_rice' ? ['vrat'] : [])],
    };
  },
};

// ---------------- Ladoo / Barfi / Chikki ----------------
const LADOO = [['besan', 'Besan Ladoo', [1.5, 'cup']], ['semolina', 'Rava Ladoo', [1.5, 'cup']], ['desiccated_coconut', 'Coconut Ladoo', [2, 'cup']], ['sesame', 'Til Ladoo', [1, 'cup']],
  ['dates', 'Dry Fruit Ladoo', [1, 'cup', 'seedless']], ['oats', 'Oats Ladoo', [1.5, 'cup']], ['ragi_flour', 'Ragi Ladoo', [1.5, 'cup']], ['peanuts', 'Peanut Ladoo', [1.5, 'cup']],
  ['makhana', 'Makhana Ladoo', [2, 'cup', 'roasted']], ['wheat_flour', 'Atta Pinni', [1.5, 'cup']], ['moong_dal', 'Moong Dal Ladoo', [1, 'cup', 'roasted and powdered']], ['poha', 'Poha Ladoo', [1.5, 'cup', 'roasted and powdered']],
  ['boondi', 'Boondi Ladoo', [2, 'cup']], ['methi_seeds', 'Methi Ladoo', [0.25, 'cup', 'powdered']], ['bajra_flour', 'Bajra Ladoo', [1.5, 'cup']], ['almond', 'Badam Ladoo', [1.5, 'cup', 'powdered']],
  ['cashew', 'Kaju Ladoo', [1.5, 'cup', 'powdered']], ['rajgira_flour', 'Rajgira Ladoo', [1.5, 'cup']], ['flaxseed', 'Alsi Ladoo', [1, 'cup']], ['puffed_rice', 'Murmura Ladoo', [3, 'cup']]];
const ladoo = {
  id: 'ladoo',
  diets: ['regular', 'vegan'],
  methods: () => ['stovetop', 'jaggery', 'dates'],
  *enumerate() { for (const l of LADOO) for (const fk of ['cardamom', 'dry_fruit', 'kesar_pista']) { if (l[0] === 'flaxseed') continue; yield { l, fk, f: FLAVOUR[fk] }; } },
  build(ctx) {
    const { l, f, method, diet } = ctx;
    const [lk, ln, lq] = l;
    if (method === 'dates' && lk === 'dates') throw new Invalid('dates');
    const r = new Recipe(ctx);
    const name = `${f.label}${ln}`.replace('Dry Fruit Dry Fruit', 'Mixed Dry Fruit');
    const main = r.add(lk, ...lq);
    const fat = r.add(diet === 'vegan' ? 'coconut_oil' : 'ghee', lk === 'besan' || lk === 'wheat_flour' ? 0.5 : 0.25, 'cup');
    const sw = method === 'dates' ? r.add('dates', 12, 'pcs', 'blended to a paste') : method === 'jaggery' || ['sesame', 'peanuts', 'puffed_rice'].includes(lk) ? r.add('jaggery', 0.75, 'cup', 'grated') : r.add('sugar', 0.75, 'cup', 'powdered');
    r.addAll(f.add);
    const jaggerySyrup = sw.includes('jaggery') && ['sesame', 'peanuts', 'puffed_rice'].includes(lk);
    r.step(`Roast the ${main}${['besan', 'wheat_flour', 'ragi_flour', 'bajra_flour', 'semolina', 'rajgira_flour'].includes(lk) ? ` in the ${fat} on low heat, stirring constantly, until it turns golden and nutty` : ' in a dry pan until crisp and fragrant'} (${lk === 'besan' ? '15–20' : '6–8'} minutes). Cool slightly.`);
    if (jaggerySyrup) r.step(`Melt the ${sw} with 2 tbsp water to a one-string syrup, add the roasted ${main} and mix quickly.`);
    else r.step(`Mix in the ${sw}${!['besan', 'wheat_flour', 'ragi_flour', 'bajra_flour', 'semolina', 'rajgira_flour'].includes(lk) ? ` and melted ${fat}` : ''} and ${f.text}.`);
    r.step('While still warm, grease your palms and shape into lemon-sized ladoos, pressing firmly.');
    r.step('Cool completely and store in an airtight container for up to 2 weeks.');
    r.tip('If the mixture is too dry to bind, add a spoon of warm ghee or milk.');
    return {
      name, english_name: `${ln.replace('Ladoo', '').trim()} sweet balls`, cuisine: 'Pan-Indian', zone: 'Pan-India', state: null, course: 'Dessert', category: 'Ladoo', main_ingredient: ln.split(' ')[0],
      prep_time: 10, cook_time: lk === 'besan' ? 25 : 15, difficulty: lk === 'boondi' ? 'Hard' : 'Easy', spice_level: 1, pairs_with: [], flavour: 'nutty, festive',
      tags: ['dessert', 'mithai', 'ladoo', 'festive', 'diwali', 'make-ahead', lk, ...(method !== 'stovetop' ? ['refined-sugar-free'] : [])],
    };
  },
};

const BARFI = [['desiccated_coconut', 'Coconut Barfi'], ['cashew', 'Kaju Katli'], ['milk', 'Kalakand'], ['besan', 'Besan Barfi'], ['pistachio', 'Pista Barfi'], ['almond', 'Badam Barfi'], ['cocoa', 'Chocolate Barfi'],
  ['mango', 'Mango Barfi'], ['khoya', 'Mawa Barfi'], ['carrot', 'Gajar Barfi'], ['dates', 'Khajur Barfi'], ['peanuts', 'Peanut Barfi'], ['bottle_gourd', 'Lauki Barfi'], ['sesame', 'Til Barfi'], ['oats', 'Oats Barfi'], ['beetroot', 'Beetroot Barfi']];
const barfi = {
  id: 'barfi',
  diets: ['regular', 'vegan'],
  methods: () => ['stovetop', 'jaggery', 'microwave'],
  *enumerate() { for (const b of BARFI) for (const fk of ['cardamom', 'kesar_pista', 'rose']) yield { b, fk, f: FLAVOUR[fk] }; },
  build(ctx) {
    const { b, f, method, diet } = ctx;
    const [bk, bn] = b;
    if (diet === 'vegan' && ['milk', 'khoya', 'cocoa'].includes(bk)) throw new Invalid('dairy barfi');
    const r = new Recipe(ctx);
    const name = `${f.label}${bn}`.replace('Kesar Pista Pista', 'Kesar Pista');
    const main = bk === 'milk' ? r.add('milk', 1, 'l', 'full-fat') : bk === 'cocoa' ? (r.add('khoya', 1, 'cup'), r.add('cocoa', 3, 'tbsp')) : r.add(bk, ['mango'].includes(bk) ? 1 : 1.5, 'cup', bk === 'mango' ? 'pulp' : undefined);
    if (bk === 'milk') { r.add('lemon', 1, 'tbsp', 'to split part of the milk'); }
    if (!['khoya', 'milk', 'cashew'].includes(bk) && diet !== 'vegan') r.add('condensed_milk', 0.5, 'cup');
    if (diet === 'vegan') r.add('coconut_milk', 0.5, 'cup');
    const sw = method === 'jaggery' ? r.add('jaggery', 0.5, 'cup') : r.add('sugar', 0.5, 'cup');
    const fat = r.add(diet === 'vegan' ? 'coconut_oil' : 'ghee', 2, 'tbsp');
    r.addAll(f.add);
    if (method === 'microwave') r.step(`Combine the ${main} with the ${sw}${r.has('condensed_milk') ? ', condensed milk' : ''} and ${fat} in a large microwave-safe bowl. Microwave on high in 2-minute bursts, stirring each time, until the mixture thickens and leaves the sides (8–12 minutes).`);
    else r.step(`Cook the ${main}${bk === 'milk' ? ', adding the lemon juice once it reduces by half so it turns grainy,' : ''} with the ${sw}${r.has('condensed_milk') ? ', condensed milk' : ''}${r.has('coconut_milk') ? ', coconut milk' : ''} and ${fat} in a non-stick pan on medium-low heat, stirring continuously, until it forms a mass that leaves the sides of the pan (15–25 minutes).`);
    r.step(`Stir in ${f.text}, transfer to a greased tray and spread to 1.5 cm thick. Smooth the top and garnish with nuts.`);
    r.step('Cool for 2 hours, cut into squares or diamonds and store refrigerated for up to a week.');
    r.tip('To check if it is ready, roll a little between your fingers — it should form a soft ball that does not stick.');
    return {
      name, english_name: `${bn} (Indian fudge)`, cuisine: bk === 'milk' ? 'Rajasthani' : 'North Indian', zone: 'North', state: null, course: 'Dessert', category: 'Barfi', main_ingredient: bn.split(' ')[0],
      prep_time: 10, cook_time: method === 'microwave' ? 12 : 25, difficulty: bk === 'cashew' ? 'Hard' : 'Medium', spice_level: 1, pairs_with: [], flavour: 'fudgy, festive',
      tags: ['dessert', 'mithai', 'barfi', 'festive', 'diwali', bk],
    };
  },
};

const CHIKKI = [['peanuts', 'Peanut Chikki'], ['sesame', 'Til Chikki'], ['mixed_seeds', 'Mixed Seed Chikki'], ['dry_fruit', 'Dry Fruit Chikki'], ['rajgira', 'Rajgira Chikki'], ['coconut', 'Coconut Chikki'], ['cashew', 'Kaju Chikki'], ['makhana', 'Makhana Chikki'], ['puffed_rice', 'Murmura Chikki'], ['almond', 'Badam Chikki']];
const CHIKKI_ING = { peanuts: [['peanuts', 1.5, 'cup']], sesame: [['sesame', 1, 'cup']], mixed_seeds: [['sesame', 0.5, 'cup'], ['melon_seeds', 0.5, 'cup'], ['peanuts', 0.5, 'cup']], dry_fruit: [['cashew', 0.5, 'cup'], ['almond', 0.5, 'cup'], ['pistachio', 0.25, 'cup']], rajgira: [['puffed_rice', 2, 'cup', 'or puffed rajgira']], coconut: [['desiccated_coconut', 1.5, 'cup']], cashew: [['cashew', 1.5, 'cup']], makhana: [['makhana', 2, 'cup', 'roasted, crushed']], puffed_rice: [['puffed_rice', 3, 'cup']], almond: [['almond', 1.5, 'cup']] };
const chikki = {
  id: 'chikki',
  diets: ['regular'],
  methods: () => ['jaggery', 'stovetop'],
  *enumerate() { for (const c of CHIKKI) yield { c }; },
  build(ctx) {
    const { c, method } = ctx;
    const r = new Recipe(ctx);
    const name = method === 'jaggery' ? c[1] : `${c[1]} with Sugar`;
    const nuts = r.addAll(CHIKKI_ING[c[0]]);
    const sw = r.add(method === 'jaggery' ? 'jaggery' : 'sugar', 1, 'cup');
    r.add('ghee', 1, 'tbsp'); r.add('cardamom_powder', 0.25, 'tsp');
    r.step(`Dry-roast the ${C.list(nuts)} until crisp; keep warm.`);
    r.step(`Melt the ${sw} with 1 tsp ghee on low heat, stirring, until it turns frothy and reaches the hard-crack stage — a drop in cold water should snap.`);
    r.step('Quickly stir in the roasted nuts and cardamom, pour onto a greased surface and roll thin with a greased rolling pin.');
    r.step('Score into squares while warm and break once completely cool.');
    r.tip('Work fast once the syrup is ready — it hardens within a minute.');
    return {
      name, english_name: `${c[1].replace('Chikki', '')}brittle`, cuisine: 'Maharashtrian', zone: 'West', state: 'Lonavala, Maharashtra', course: 'Dessert', category: 'Chikki', main_ingredient: c[1].split(' ')[0],
      prep_time: 5, cook_time: 15, difficulty: 'Medium', spice_level: 1, pairs_with: [], flavour: 'crunchy, caramelised', tags: ['dessert', 'chikki', 'winter', 'makar-sankranti', 'make-ahead', c[0]],
    };
  },
};

// ---------------- Milk sweets: shrikhand, phirni, kulfi, rabdi, basundi ----------------
const MILKY = [
  ['shrikhand', 'Shrikhand', [['hung_curd', 2, 'cup']], 'Maharashtrian'], ['phirni', 'Phirni', [['milk', 1, 'l'], ['basmati_rice', 3, 'tbsp', 'soaked and coarsely ground']], 'North Indian'],
  ['kulfi', 'Kulfi', [['milk', 1, 'l'], ['condensed_milk', 0.33, 'cup']], 'North Indian'], ['rabdi', 'Rabdi', [['milk', 1.5, 'l']], 'North Indian'], ['basundi', 'Basundi', [['milk', 1.5, 'l']], 'Gujarati'],
];
const MILK_FLAV = [['elaichi', 'Elaichi', [['cardamom_powder', 0.5, 'tsp']]], ['kesar', 'Kesar', [['saffron', 1, 'pinch']]], ['mango', 'Mango', [['mango', 1, 'cup', 'pulp']]], ['strawberry', 'Strawberry', [['strawberry', 1, 'cup', 'puréed']]],
  ['pista', 'Pista', [['pistachio', 0.25, 'cup', 'ground']]], ['rose', 'Gulkand Rose', [['rose_water', 1, 'tsp']]], ['chocolate', 'Chocolate', [['cocoa', 2, 'tbsp']]], ['sitaphal', 'Sitaphal', [['apple', 1, 'cup', 'or custard-apple pulp']]],
  ['chikoo', 'Chikoo', [['chikoo', 3, 'pcs', 'pulp']]], ['dry_fruit', 'Dry Fruit', [['almond', 10, 'pcs'], ['cashew', 10, 'pcs'], ['pistachio', 1, 'tbsp']]], ['badam', 'Badam', [['almond', 0.33, 'cup', 'ground']]], ['paan', 'Paan', [['fennel', 1, 'tsp'], ['rose_water', 0.5, 'tsp']]]];
const milky = {
  id: 'milk_sweet',
  diets: ['regular'],
  methods: () => ['stovetop', 'jaggery'],
  *enumerate() { for (const m of MILKY) for (const f of MILK_FLAV) { if (m[0] === 'shrikhand' && ['paan', 'badam'].includes(f[0])) continue; yield { m, f }; } },
  build(ctx) {
    const { m, f, method } = ctx;
    if (m[0] === 'shrikhand' && f[0] === 'mango' && method === 'stovetop') { /* amrakhand */ }
    const r = new Recipe(ctx);
    const name = m[0] === 'shrikhand' && f[0] === 'mango' ? 'Amrakhand' : `${f[1]} ${m[1]}`;
    const base = r.addAll(m[2]);
    const sw = method === 'jaggery' ? r.add('jaggery', 0.5, 'cup', 'powdered') : r.add('sugar', m[0] === 'shrikhand' ? 0.75 : 0.5, 'cup', m[0] === 'shrikhand' ? 'powdered' : undefined);
    const fl = r.addAll(f[2]);
    if (m[0] === 'shrikhand') {
      r.pre('Hang the curd in a muslin cloth in the fridge for 6–8 hours until thick (chakka).');
      r.step(`Whisk the hung curd with the ${sw} until silky smooth.`);
      r.step(`Fold in the ${C.list(fl)}. Chill for at least 2 hours.`);
    } else if (m[0] === 'phirni') {
      r.step(`Bring the milk to a boil, stir in the ground rice and cook on low heat, stirring constantly, for 15–20 minutes until thick.`);
      r.step(method === 'jaggery' ? `Cool slightly, then stir in the ${sw} and ${C.list(fl)}.` : `Add the ${sw} and ${C.list(fl)} and cook for 2 more minutes.`);
      r.step('Pour into clay bowls (shikoras) and chill for 3 hours until set.');
    } else {
      r.step(`Boil the milk in a wide, heavy pan and simmer on low heat, stirring often and scraping the cream from the sides back in, until it reduces to ${m[0] === 'kulfi' ? 'one-third' : m[0] === 'rabdi' ? 'one-quarter with thick layers of malai' : 'half and turns creamy'} (${m[0] === 'basundi' ? 40 : 60} minutes).`);
      r.step(method === 'jaggery' ? `Cool for 10 minutes, then stir in the ${sw} and ${C.list(fl)}.` : `Add the ${sw}${r.has('condensed_milk') ? ' and condensed milk' : ''} and ${C.list(fl)}; simmer for 5 minutes.`);
      if (m[0] === 'kulfi') r.step('Cool completely, pour into kulfi moulds and freeze for 8 hours. Dip the moulds briefly in warm water to unmould.');
      else r.step('Chill and serve cold, or warm with jalebi.');
    }
    r.tip(m[0] === 'shrikhand' ? 'Use fresh curd — sour curd makes bitter shrikhand.' : 'Use full-fat milk and a heavy pan; reduce patiently on low heat for the best texture.');
    return {
      name, english_name: `${f[1]} ${m[1]} (Indian milk dessert)`, cuisine: m[3], zone: m[3] === 'Maharashtrian' || m[3] === 'Gujarati' ? 'West' : 'North', state: null, course: 'Dessert', category: m[1],
      main_ingredient: base[0], prep_time: m[0] === 'shrikhand' ? 480 : 5, cook_time: m[0] === 'shrikhand' ? 0 : m[0] === 'phirni' ? 25 : 65, difficulty: m[0] === 'rabdi' ? 'Medium' : 'Easy', spice_level: 1,
      pairs_with: m[0] === 'shrikhand' ? ['Puri'] : [], flavour: 'creamy, chilled', tags: ['dessert', 'milk-sweet', m[0], f[0], ...(m[0] === 'kulfi' ? ['summer', 'frozen'] : [])],
    };
  },
};

module.exports = [halwa, kheer, ladoo, barfi, chikki, milky];
