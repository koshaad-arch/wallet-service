'use strict';
const { INGREDIENTS } = require('./ingredients');

// Staples most Indian kitchens always have; ignored when matching "what can I cook with X".
const PANTRY_CATEGORIES = new Set(['spice', 'seasoning', 'fat', 'liquid', 'flavouring', 'leavening']);
const PANTRY_EXTRA = new Set(['coriander_leaves', 'curry_leaves', 'green_chili', 'ginger', 'garlic', 'ginger_garlic_paste', 'lemon', 'sugar', 'jaggery', 'tamarind', 'tomato_ketchup']);

const PANTRY = new Set(Object.values(INGREDIENTS).filter((i) => PANTRY_CATEGORIES.has(i.category) || PANTRY_EXTRA.has(i.key)).map((i) => i.key));
module.exports = { PANTRY };
