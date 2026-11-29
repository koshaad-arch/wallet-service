'use strict';
/**
 * Vegetable mains for sabzi / curry families, with local names by language.
 * langs: hi (Hindi/common), gu, mr, ta, ml, te, kn, bn
 * prep: how to prepare; cut: cut shape; cook: minutes to cook (dry); grams: per 4 servings
 * only: restrict to these region ids (optional); tip: vegetable-specific tip
 */

const V = (key, en, names, o = {}) => ({ key, en, names, grams: 500, cook: 15, prep: 'Wash and cut into bite-sized pieces', ...o });

const VEGETABLES = [
  V('potato', 'Potato', { hi: 'Aloo', gu: 'Bateta', mr: 'Batata', ta: 'Urulaikizhangu', ml: 'Urulakizhangu', te: 'Bangaladumpa', kn: 'Alugadde', bn: 'Aloo' },
    { cook: 15, prep: 'Peel and cut into 2 cm cubes; keep in water until needed', tip: 'Par-boiling the potatoes for 5 minutes speeds up cooking and gives crisp edges.' }),
  V('cauliflower', 'Cauliflower', { hi: 'Gobi', gu: 'Flower', mr: 'Phulkobi', ta: 'Cauliflower', ml: 'Cauliflower', te: 'Cauliflower', kn: 'Hookosu', bn: 'Phulkopi' },
    { cook: 14, prep: 'Cut into medium florets and soak in warm salted water for 10 minutes', tip: 'Soaking florets in warm salted water removes any hidden insects.' }),
  V('cabbage', 'Cabbage', { hi: 'Patta Gobi', gu: 'Kobi', mr: 'Kobi', ta: 'Muttaikose', ml: 'Cabbage', te: 'Cabbage', kn: 'Ele Kosu', bn: 'Bandhakopi' },
    { grams: 450, cook: 10, prep: 'Shred finely', tip: 'Cook uncovered on high heat so the cabbage stays crunchy, not soggy.' }),
  V('okra', 'Okra', { hi: 'Bhindi', gu: 'Bhinda', mr: 'Bhendi', ta: 'Vendakkai', ml: 'Vendakka', te: 'Bendakaya', kn: 'Bende', bn: 'Dherosh' },
    { grams: 400, cook: 15, prep: 'Wash, pat completely dry, then cut into 2 cm pieces', tip: 'Make sure okra is bone-dry before cutting and add salt only at the end to avoid sliminess.' }),
  V('brinjal', 'Brinjal', { hi: 'Baingan', gu: 'Ringan', mr: 'Vangi', ta: 'Kathirikai', ml: 'Vazhuthananga', te: 'Vankaya', kn: 'Badanekai', bn: 'Begun' },
    { grams: 450, cook: 14, prep: 'Cut into cubes and keep in salted water to prevent browning', tip: 'Small purple brinjals give the best flavour and hold their shape.' }),
  V('bottle_gourd', 'Bottle Gourd', { hi: 'Lauki', gu: 'Dudhi', mr: 'Dudhi', ta: 'Suraikkai', ml: 'Churakka', te: 'Sorakaya', kn: 'Sorekai', bn: 'Lau' },
    { grams: 550, cook: 12, prep: 'Peel, remove seeds if mature, and cut into small cubes', tip: 'Taste a small piece raw first — bitter bottle gourd should always be discarded.' }),
  V('ridge_gourd', 'Ridge Gourd', { hi: 'Turai', gu: 'Turiya', mr: 'Dodka', ta: 'Peerkangai', ml: 'Peechinga', te: 'Beerakaya', kn: 'Heerekai', bn: 'Jhinge' },
    { grams: 500, cook: 10, prep: 'Lightly peel the ridges and cut into cubes', tip: 'Ridge gourd releases water — cook uncovered so the masala clings.' }),
  V('bitter_gourd', 'Bitter Gourd', { hi: 'Karela', gu: 'Karela', mr: 'Karle', ta: 'Pavakkai', ml: 'Pavakka', te: 'Kakarakaya', kn: 'Hagalkai', bn: 'Korola' },
    { grams: 400, cook: 18, prep: 'Scrape, slice thinly, rub with salt and turmeric, rest 20 minutes, then squeeze out the juice', tip: 'Salting and squeezing removes much of the bitterness; a little jaggery balances the rest.' }),
  V('pumpkin', 'Pumpkin', { hi: 'Kaddu', gu: 'Kohlu', mr: 'Lal Bhopla', ta: 'Parangikai', ml: 'Mathanga', te: 'Gummadikaya', kn: 'Kumbalakai', bn: 'Kumro' },
    { grams: 550, cook: 12, prep: 'Peel and cut into 2 cm cubes', tip: 'Pumpkin is naturally sweet; finish with amchur or lemon for contrast.' }),
  V('spinach', 'Spinach', { hi: 'Palak', gu: 'Palak', mr: 'Palak', ta: 'Pasalai Keerai', ml: 'Palak Cheera', te: 'Palakura', kn: 'Palak Soppu', bn: 'Palong Shak' },
    { grams: 500, cook: 8, prep: 'Wash thoroughly in several changes of water and chop', tip: 'Add spinach towards the end and cook only until wilted to keep it green.' }),
  V('methi_leaves', 'Fenugreek Leaves', { hi: 'Methi', gu: 'Methi', mr: 'Methi', ta: 'Vendhaya Keerai', ml: 'Uluva Ila', te: 'Menthikura', kn: 'Menthya Soppu', bn: 'Methi Shak' },
    { grams: 300, cook: 8, prep: 'Pick the leaves, wash well and chop', tip: 'Sprinkle a little salt on chopped methi for 10 minutes and squeeze to reduce bitterness.' }),
  V('amaranth_leaves', 'Amaranth Leaves', { hi: 'Chaulai', gu: 'Tandaljo', mr: 'Math', ta: 'Mulai Keerai', ml: 'Cheera', te: 'Thotakura', kn: 'Dantina Soppu', bn: 'Lal Shak' },
    { grams: 400, cook: 7, prep: 'Wash well and chop leaves and tender stems', tip: 'Tender stems are edible and add a nice bite.' }),
  V('carrot', 'Carrot', { hi: 'Gajar', gu: 'Gajar', mr: 'Gajar', ta: 'Carrot', ml: 'Carrot', te: 'Carrot', kn: 'Carrot', bn: 'Gajor' },
    { cook: 10, prep: 'Peel and dice finely', tip: 'Finely diced carrots cook evenly and soak up the tempering.' }),
  V('french_beans', 'French Beans', { hi: 'French Beans', gu: 'Fansi', mr: 'Farasbi', ta: 'Beans', ml: 'Beans', te: 'Beans', kn: 'Beans', bn: 'Beans' },
    { grams: 450, cook: 12, prep: 'String the beans and chop finely', tip: 'Cover and cook with a splash of water, then uncover to dry out.' }),
  V('cluster_beans', 'Cluster Beans', { hi: 'Gawar', gu: 'Guvar', mr: 'Gavar', ta: 'Kothavarangai', ml: 'Kothamara', te: 'Goru Chikkudu', kn: 'Gori Kayi', bn: 'Jhar Sheem' },
    { grams: 400, cook: 16, prep: 'Top and tail, then cut into 2 cm pieces', tip: 'A pinch of carom seeds aids digestion with cluster beans.' }),
  V('drumstick', 'Drumstick', { hi: 'Sahjan', gu: 'Saragva', mr: 'Shevga', ta: 'Murungakkai', ml: 'Muringakka', te: 'Munagakaya', kn: 'Nuggekai', bn: 'Sajne Data' },
    { grams: 400, cook: 15, prep: 'Scrape lightly and cut into 7 cm batons', tip: 'Eat drumstick by scraping the soft pulp from the fibrous skin.', noDry: true }),
  V('raw_banana', 'Raw Banana', { hi: 'Kacha Kela', gu: 'Kacha Kela', mr: 'Kachi Keli', ta: 'Vazhakkai', ml: 'Kaya', te: 'Aratikaya', kn: 'Balekai', bn: 'Kach Kola' },
    { cook: 14, prep: 'Peel, cube and keep in turmeric water to prevent darkening', tip: 'Oil your palms before peeling raw bananas to prevent the sap from staining.' }),
  V('yam', 'Elephant Yam', { hi: 'Suran', gu: 'Suran', mr: 'Suran', ta: 'Senai Kizhangu', ml: 'Chena', te: 'Kanda Gadda', kn: 'Suvarna Gadde', bn: 'Ol' },
    { cook: 18, prep: 'Peel (wear gloves), cube and boil in tamarind water for 8 minutes', tip: 'Boiling yam with tamarind or kokum prevents the itchy feeling in the throat.' }),
  V('colocasia', 'Colocasia', { hi: 'Arbi', gu: 'Arvi', mr: 'Arvi', ta: 'Seppankizhangu', ml: 'Chembu', te: 'Chamadumpa', kn: 'Kesavina Gadde', bn: 'Kochu' },
    { cook: 15, prep: 'Pressure-cook for 1 whistle, peel and cut into rounds', tip: 'Add ajwain and amchur — both pair beautifully with arbi.' }),
  V('capsicum', 'Capsicum', { hi: 'Shimla Mirch', gu: 'Simla Mirch', mr: 'Dhobli Mirchi', ta: 'Kudamilagai', ml: 'Capsicum', te: 'Capsicum', kn: 'Capsicum', bn: 'Capsicum' },
    { grams: 400, cook: 8, prep: 'Deseed and cut into squares', tip: 'Keep capsicum slightly crunchy — overcooking makes it bitter.' }),
  V('mushroom', 'Mushroom', { hi: 'Mushroom', gu: 'Mushroom', mr: 'Mushroom', ta: 'Kaalan', ml: 'Koon', te: 'Puttagodugu', kn: 'Anabe', bn: 'Mashroom' },
    { grams: 400, cook: 10, prep: 'Wipe clean with a damp cloth and slice', tip: 'Sear mushrooms on high heat in a single layer so they brown instead of steaming.' }),
  V('sweet_corn', 'Sweet Corn', { hi: 'Makai', gu: 'Makai', mr: 'Makai', ta: 'Makkacholam', ml: 'Cholam', te: 'Mokkajonna', kn: 'Musukina Jola', bn: 'Bhutta' },
    { grams: 400, cook: 8, prep: 'Boil the kernels for 5 minutes and drain', tip: 'Frozen sweet corn works just as well — thaw before using.' }),
  V('ivy_gourd', 'Ivy Gourd', { hi: 'Tindora', gu: 'Tindora', mr: 'Tondli', ta: 'Kovakkai', ml: 'Kovakka', te: 'Dondakaya', kn: 'Tondekai', bn: 'Kundri' },
    { grams: 450, cook: 18, prep: 'Slice lengthwise into thin wedges', tip: 'Thin, lengthwise slices cook faster and turn crisp.' }),
  V('pointed_gourd', 'Pointed Gourd', { hi: 'Parwal', gu: 'Parval', mr: 'Parval', bn: 'Potol' },
    { grams: 450, cook: 15, prep: 'Lightly scrape, halve and remove hard seeds', only: ['punjabi', 'homestyle', 'bihari', 'bengali', 'odia', 'gujarati', 'dhaba', 'awadhi'] }),
  V('tinda', 'Apple Gourd', { hi: 'Tinda' },
    { grams: 500, cook: 15, prep: 'Peel and cut into wedges', only: ['punjabi', 'homestyle', 'dhaba', 'rajasthani', 'sindhi'] }),
  V('beetroot', 'Beetroot', { hi: 'Chukandar', gu: 'Beet', mr: 'Beet', ta: 'Beetroot', ml: 'Beetroot', te: 'Beetroot', kn: 'Beetroot', bn: 'Beet' },
    { cook: 14, prep: 'Peel and grate or dice finely', tip: 'Add a squeeze of lemon at the end to brighten the earthy flavour.' }),
  V('radish', 'Radish', { hi: 'Mooli', gu: 'Mula', mr: 'Mula', ta: 'Mullangi', ml: 'Mullangi', te: 'Mullangi', kn: 'Mullangi', bn: 'Mulo' },
    { cook: 12, prep: 'Peel and dice; chop the tender leaves too', tip: 'Cooking radish with its leaves adds flavour and nutrition.' }),
  V('sweet_potato', 'Sweet Potato', { hi: 'Shakarkandi', gu: 'Shakkariya', mr: 'Ratale', ta: 'Sakkaraivalli', ml: 'Madhurakizhangu', te: 'Chilagada Dumpa', kn: 'Genasu', bn: 'Ranga Aloo' },
    { cook: 14, prep: 'Peel and cut into cubes', tip: 'Sweet potato loves black pepper and lemon.' }),
  V('raw_jackfruit', 'Raw Jackfruit', { hi: 'Kathal', gu: 'Fanas', mr: 'Phanas', ta: 'Pala Kai', ml: 'Idichakka', te: 'Panasa', kn: 'Halasina Kai', bn: 'Echor' },
    { cook: 20, prep: 'Oil your hands and knife, peel, cube and pressure-cook for 2 whistles', tip: 'Ready-cut raw jackfruit from the market saves a lot of effort.' }),
  V('lotus_stem', 'Lotus Stem', { hi: 'Kamal Kakdi', gu: 'Kamal Kakdi' },
    { grams: 400, cook: 18, prep: 'Peel, slice diagonally and pressure-cook for 2 whistles', only: ['punjabi', 'kashmiri', 'kashmiri_rogan', 'sindhi', 'dhaba', 'awadhi'] }),
  V('baby_corn', 'Baby Corn', { hi: 'Baby Corn' },
    { grams: 350, cook: 8, prep: 'Cut diagonally into 2 cm pieces and blanch for 3 minutes' }),
  V('snake_gourd', 'Snake Gourd', { hi: 'Chichinda', gu: 'Padval', mr: 'Padwal', ta: 'Pudalangai', ml: 'Padavalanga', te: 'Potlakaya', kn: 'Padavalakai', bn: 'Chichinga' },
    { cook: 10, prep: 'Scrape, deseed and slice into rings', only: ['tamil', 'kerala', 'karnataka', 'andhra', 'maharashtrian', 'bengali', 'mangalorean', 'hyderabadi'] }),
  V('ash_gourd', 'Ash Gourd', { hi: 'Petha', ta: 'Pooshanikai', ml: 'Kumbalanga', te: 'Boodida Gummadikaya', kn: 'Boodu Kumbalakai', bn: 'Chal Kumro' },
    { grams: 550, cook: 12, prep: 'Peel, deseed and cube', only: ['tamil', 'kerala', 'karnataka', 'andhra', 'bengali', 'mangalorean'] }),
  V('banana_flower', 'Banana Flower', { hi: 'Kele Ka Phool', mr: 'Kelphool', ta: 'Vazhaipoo', ml: 'Vazhakoombu', te: 'Arati Puvvu', kn: 'Bale Hoovu', bn: 'Mochar' },
    { grams: 400, cook: 15, prep: 'Remove the stamen from each floret, chop finely and soak in buttermilk', only: ['tamil', 'kerala', 'karnataka', 'andhra', 'bengali', 'odia', 'maharashtrian', 'mangalorean'] }),
  V('long_beans', 'Long Beans', { hi: 'Lobia Phali', mr: 'Chawli', ta: 'Karamani', ml: 'Achinga Payar', te: 'Bobbarlu', kn: 'Alasande', bn: 'Barbati', gu: 'Chori' },
    { grams: 400, cook: 12, prep: 'Cut into 3 cm lengths' }),
  V('broccoli', 'Broccoli', { hi: 'Broccoli' }, { grams: 400, cook: 7, prep: 'Cut into small florets' }),
  V('chayote', 'Chayote', { hi: 'Chow Chow', ta: 'Chow Chow', ml: 'Chow Chow', te: 'Bangalore Vankaya', kn: 'Seeme Badanekai', bn: 'Squash', mr: 'Chow Chow', gu: 'Chow Chow' },
    { cook: 12, prep: 'Peel, remove the seed and cube', only: ['tamil', 'iyer', 'kerala', 'kerala_nadan', 'kerala_olan', 'karnataka', 'udupi_huli', 'andhra', 'telangana', 'kongunadu', 'mangalorean', 'konkani', 'assamese', 'bengali'] }),
  V('kohlrabi', 'Kohlrabi', { hi: 'Ganth Gobhi', bn: 'Olkopi', ta: 'Noolkol', kn: 'Knol Khol', te: 'Knol Khol', ml: 'Knol Khol' },
    { cook: 14, prep: 'Peel and dice; chop the tender leaves too', only: ['kashmiri', 'kashmiri_rogan', 'punjabi', 'homestyle', 'bengali', 'tamil', 'iyer', 'karnataka', 'himachali', 'kumaoni'] }),
  V('raw_papaya', 'Raw Papaya', { hi: 'Kacha Papita', gu: 'Kachu Papaiyu', mr: 'Kachi Papai', ta: 'Pappali Kai', ml: 'Pappaya', te: 'Boppayi Kaya', kn: 'Parangi Kai', bn: 'Kancha Pepe' },
    { cook: 12, prep: 'Peel, deseed and grate or cube' }),
  V('cucumber', 'Cucumber (cooking)', { hi: 'Kheera', mr: 'Kakdi', ta: 'Vellarikai', ml: 'Vellari', te: 'Dosakaya', kn: 'Southekai', bn: 'Sasha', gu: 'Kakdi' },
    { cook: 10, prep: 'Peel, deseed and cube (yellow cooking cucumber is ideal)', only: ['andhra', 'telangana', 'karnataka', 'udupi_huli', 'kerala', 'kerala_nadan', 'kerala_olan', 'konkani', 'mangalorean', 'maharashtrian', 'tamil', 'iyer', 'bengali'] }),
  V('zucchini', 'Zucchini', { hi: 'Zucchini' }, { grams: 450, cook: 7, prep: 'Halve lengthwise and slice into half-moons' }),
  V('moringa_leaves', 'Moringa Leaves', { hi: 'Sahjan Patta', ta: 'Murungai Keerai', ml: 'Muringa Ila', te: 'Munaga Aaku', kn: 'Nugge Soppu', bn: 'Sajne Pata', mr: 'Shevga Pala', gu: 'Saragva Na Paan' },
    { grams: 250, cook: 6, prep: 'Strip the tiny leaves from the stems and wash well', only: ['tamil', 'iyer', 'kerala', 'kerala_nadan', 'karnataka', 'andhra', 'telangana', 'kongunadu', 'bengali', 'maharashtrian'] }),
  V('paneer', 'Paneer', { hi: 'Paneer' }, { grams: 300, cook: 5, prep: 'Cut into cubes and soak in hot water for 10 minutes', tip: 'Add paneer at the end and simmer briefly so it stays soft.' }),
  V('tofu', 'Tofu', { hi: 'Tofu' }, { grams: 350, cook: 5, prep: 'Press for 15 minutes and cut into cubes', tip: 'Pan-sear the tofu cubes first for a better texture.' }),
  V('soya_chunks', 'Soya Chunks', { hi: 'Soya Chunks' }, { grams: 100, cook: 8, prep: 'Boil for 5 minutes, rinse in cold water and squeeze out all the water' }),
  V('mixed_veg', 'Mixed Vegetable', { hi: 'Mixed Veg', gu: 'Mix Shaak', mr: 'Mix Bhaji', ta: 'Mixed Vegetable', ml: 'Mixed Vegetable', te: 'Mixed Vegetable', kn: 'Mixed Vegetable', bn: 'Mixed Sabji' },
    { grams: 550, cook: 14, prep: 'Dice carrots, beans and potato; cut cauliflower into small florets', tip: 'Cut all vegetables to a similar size so they cook evenly.' }),

  // ---- combinations: parts listed; names joined from parts ----
  ...[
    ['potato', 'cauliflower'], ['potato', 'peas'], ['potato', 'methi_leaves'], ['potato', 'spinach'],
    ['potato', 'brinjal'], ['potato', 'capsicum'], ['potato', 'french_beans'], ['potato', 'tomato'],
    ['potato', 'cabbage'], ['potato', 'okra'], ['cauliflower', 'peas'], ['carrot', 'peas'], ['cabbage', 'peas'],
    ['methi_leaves', 'peas'], ['spinach', 'sweet_corn'], ['mushroom', 'peas'], ['raw_banana', 'potato'],
    ['pumpkin', 'potato'], ['brinjal', 'tomato'], ['capsicum', 'sweet_corn'], ['carrot', 'french_beans'],
    ['potato', 'colocasia'], ['bottle_gourd', 'peas'], ['potato', 'drumstick'],
    ['paneer', 'capsicum'], ['paneer', 'peas'], ['paneer', 'spinach'], ['paneer', 'sweet_corn'], ['mushroom', 'capsicum'],
    ['baby_corn', 'capsicum'], ['potato', 'mushroom'], ['brinjal', 'peas'], ['cauliflower', 'carrot'], ['potato', 'carrot'],
    ['potato', 'radish'], ['cabbage', 'carrot'], ['tofu', 'capsicum'], ['soya_chunks', 'peas'], ['raw_banana', 'peas'],
    ['pumpkin', 'peas'], ['sweet_potato', 'peas'], ['bitter_gourd', 'potato'], ['ivy_gourd', 'potato'], ['cluster_beans', 'potato'],
  ].map(([a, b]) => ({ key: `${a}+${b}`, parts: [a, b] })),
];

// Local names for parts used only in combos
const EXTRA = {
  peas: { en: 'Peas', prep: 'Use fresh or thawed frozen peas', names: { hi: 'Matar', gu: 'Vatana', mr: 'Matar', ta: 'Pattani', ml: 'Green Peas', te: 'Batani', kn: 'Batani', bn: 'Motorshuti' } },
  tomato: { en: 'Tomato', prep: 'Cut into wedges', names: { hi: 'Tamatar', gu: 'Tameta', mr: 'Tomato', ta: 'Thakkali', ml: 'Thakkali', te: 'Tomato', kn: 'Tomato', bn: 'Tomato' } },
};

const BY_KEY = {};
for (const v of VEGETABLES) if (!v.parts) BY_KEY[v.key] = v;
for (const [k, v] of Object.entries(EXTRA)) BY_KEY[k] = { key: k, grams: 250, cook: 8, ...v };

// Resolve combos
for (const v of VEGETABLES) {
  if (!v.parts) continue;
  const ps = v.parts.map((p) => BY_KEY[p]);
  v.en = ps.map((p) => p.en).join(' & ');
  v.names = {};
  for (const l of ['hi', 'gu', 'mr', 'ta', 'ml', 'te', 'kn', 'bn']) v.names[l] = ps.map((p) => p.names[l] || p.names.hi).join(' ');
  v.grams = 550;
  v.cook = Math.max(...ps.map((p) => p.cook));
  v.prep = ps.map((p) => `${p.en}: ${(p.prep || 'wash and chop').replace(/^./, (c) => c.toLowerCase())}`).join('. ');
  v.only = ps.find((p) => p.only)?.only;
  v.noDry = ps.some((p) => p.noDry);
  v.tip = ps.map((p) => p.tip).filter(Boolean)[0];
}

function localName(veg, lang) {
  return veg.names[lang] || veg.names.hi || veg.en;
}

/** ingredient lines for a vegetable main (4 servings) */
const DAIRY_MAIN = new Set(['paneer']);
function vegLines(veg) {
  if (!veg.parts) return [[veg.key, veg.grams, 'g']];
  const share = [0.6, 0.4];
  return veg.parts.map((p, i) => [p, Math.round((veg.grams * share[i]) / 10) * 10, 'g']);
}

module.exports = { VEGETABLES, VEG_BY_KEY: BY_KEY, localName, vegLines };
