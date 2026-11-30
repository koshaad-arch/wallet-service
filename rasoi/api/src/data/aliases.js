'use strict';
/**
 * Everyday names people type or say for ingredients (Hindi / regional / English).
 * An alias can map to several keys (e.g. "rice" matches any rice), which are treated as one group.
 */
const { VEGETABLES } = require('./vegetables');
const { INGREDIENTS } = require('./ingredients');

const MANUAL = {
  // Gujarati kitchen words
  tameta: ['tomato'], bataka: ['potato'], lasan: ['garlic'], limbu: ['lemon'], limdo: ['curry_leaves'], kothmir: ['coriander_leaves'], marcha: ['green_chili'], mircha: ['green_chili'],
  vatana: ['peas', 'white_peas'], 'lila vatana': ['peas'], 'safed vatana': ['white_peas'], mag: ['moong_whole', 'moong_dal'], 'mag ni dal': ['moong_dal'], chokha: ['sona_masoori', 'basmati_rice'], ghau: ['wheat_flour'], lot: ['wheat_flour'],
  palak: ['spinach'], suran: ['yam'], shakkariya: ['sweet_potato'], galka: ['ridge_gourd'], karela: ['bitter_gourd'], kakdi: ['cucumber'], ringna: ['brinjal'], gajar: ['carrot'], mogri: ['radish'],
  rice: ['basmati_rice', 'sona_masoori', 'idli_rice'], chawal: ['basmati_rice', 'sona_masoori', 'idli_rice'], basmati: ['basmati_rice'],
  'brown rice': ['brown_rice'], dal: ['toor_dal', 'moong_dal', 'masoor_dal', 'chana_dal', 'urad_dal'], daal: ['toor_dal', 'moong_dal', 'masoor_dal', 'chana_dal'],
  arhar: ['toor_dal'], tuvar: ['toor_dal'], toor: ['toor_dal'], moong: ['moong_dal', 'moong_whole'], masoor: ['masoor_dal'], urad: ['urad_dal', 'urad_whole'],
  chana: ['chickpeas', 'black_chana', 'chana_dal'], chole: ['chickpeas'], 'kabuli chana': ['chickpeas'], chickpea: ['chickpeas'], 'kala chana': ['black_chana'],
  rajma: ['rajma'], 'kidney beans': ['rajma'], lobia: ['lobia'], sprouts: ['moong_sprouts', 'matki_sprouts'], matki: ['matki', 'matki_sprouts'],
  atta: ['wheat_flour'], 'wheat flour': ['wheat_flour'], flour: ['wheat_flour', 'maida'], maida: ['maida'], besan: ['besan'], 'gram flour': ['besan'],
  sooji: ['semolina'], suji: ['semolina'], rava: ['semolina'], semolina: ['semolina'], poha: ['poha'], chivda: ['poha'], dalia: ['dalia'],
  ragi: ['ragi_flour'], nachni: ['ragi_flour'], jowar: ['jowar_flour'], bajra: ['bajra_flour'], millet: ['foxtail_millet', 'little_millet', 'kodo_millet'],
  makki: ['makki_flour', 'sweet_corn'], oats: ['oats'], quinoa: ['quinoa'], sabudana: ['sabudana'], sago: ['sabudana'], vermicelli: ['vermicelli'], semiya: ['vermicelli'],
  bread: ['bread'], pav: ['pav'], noodles: ['noodles'],
  doodh: ['milk'], milk: ['milk'], dahi: ['curd'], curd: ['curd', 'hung_curd'], yogurt: ['curd'], yoghurt: ['curd'], chaas: ['buttermilk'],
  makhan: ['butter'], butter: ['butter'], malai: ['cream'], cream: ['cream'], ghee: ['ghee'], cheese: ['cheese'], khoya: ['khoya'], mawa: ['khoya'],
  pyaz: ['onion'], pyaaz: ['onion'], kanda: ['onion'], onion: ['onion'], lehsun: ['garlic'], lasun: ['garlic'], garlic: ['garlic'], adrak: ['ginger'], ginger: ['ginger'],
  mirchi: ['green_chili'], 'hari mirch': ['green_chili'], chilli: ['green_chili'], chili: ['green_chili'], dhaniya: ['coriander_leaves'], kothmir: ['coriander_leaves'], coriander: ['coriander_leaves'],
  pudina: ['mint'], mint: ['mint'], nimbu: ['lemon'], lemon: ['lemon'], lime: ['lemon'], kadi_patta: ['curry_leaves'], 'curry leaves': ['curry_leaves'],
  tamatar: ['tomato'], tomato: ['tomato'], nariyal: ['coconut', 'desiccated_coconut'], coconut: ['coconut', 'desiccated_coconut'], imli: ['tamarind'], gud: ['jaggery'], gur: ['jaggery'],
  cheeni: ['sugar'], kaju: ['cashew'], badam: ['almond'], pista: ['pistachio'], moongphali: ['peanuts'], shengdana: ['peanuts'], groundnut: ['peanuts'], peanut: ['peanuts'],
  til: ['sesame'], kishmish: ['raisins'], khajur: ['dates'], makhana: ['makhana'], 'fox nuts': ['makhana'], soya: ['soya_chunks'], nutrela: ['soya_chunks'],
  kela: ['banana', 'raw_banana'], aam: ['mango', 'raw_mango'], kairi: ['raw_mango'], seb: ['apple'], anar: ['pomegranate'], kheera: ['cucumber'], kakdi: ['cucumber'],
  papita: ['papaya', 'raw_papaya'], ananas: ['pineapple'], amrud: ['guava'], tarbuj: ['watermelon'], 'spring onion': ['spring_onion'], hara_pyaz: ['spring_onion'],
  matar: ['peas'], mutter: ['peas'], peas: ['peas'], corn: ['sweet_corn', 'baby_corn'], bhutta: ['sweet_corn'], 'mixed vegetables': ['mixed_veg'], 'mix veg': ['mixed_veg'],
};

function buildAliases() {
  const map = new Map(); // alias -> Set(keys)
  const add = (alias, key) => {
    const a = String(alias).toLowerCase().trim();
    if (!a || !INGREDIENTS[key]) return;
    if (!map.has(a)) map.set(a, new Set());
    map.get(a).add(key);
  };
  for (const [a, keys] of Object.entries(MANUAL)) keys.forEach((k) => add(a.replace(/_/g, ' '), k));
  for (const v of VEGETABLES) {
    if (v.parts) continue;
    add(v.en, v.key);
    for (const n of Object.values(v.names)) add(n, v.key);
  }
  for (const i of Object.values(INGREDIENTS)) {
    add(i.key.replace(/_/g, ' '), i.key);
    const paren = i.name.match(/\(([^)]+)\)/);
    if (paren) paren[1].split(/[\/,]/).forEach((p) => add(p, i.key));
    add(i.name.replace(/\s*\(.*\)/, ''), i.key);
  }
  return map;
}

module.exports = { buildAliases };
