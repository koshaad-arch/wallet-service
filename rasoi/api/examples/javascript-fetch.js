// Works in browsers, React/Vite, React Native and Node 18+
const API = 'http://localhost:3000/api/v1';
const headers = { /* 'x-api-key': 'your-key' */ };

// 1. Search: quick Jain breakfasts under 30 minutes
const res = await fetch(`${API}/recipes?diet=jain&course=Breakfast&max_time=30&limit=10`, { headers });
const { data, meta } = await res.json();
console.log(`${meta.total} matches`, data.map((r) => r.name));

// 2. Full recipe, scaled to 6 servings
const recipe = (await (await fetch(`${API}/recipes/masala-dosa?servings=6`, { headers })).json()).data;
recipe.ingredients.forEach((i) => console.log('-', i.display));
recipe.steps.forEach((s) => console.log(`${s.step}. ${s.text}`));

// 3. What can I cook with what's in the fridge?
const fridge = await (await fetch(`${API}/recipes/by-ingredients?have=paneer,capsicum,tomato,onion&max_missing=1`, { headers })).json();
fridge.data.forEach((r) => console.log(r.name, 'missing:', r.match.missing.join(', ') || 'nothing'));

// 4. Recipe of the day (same for everyone today)
const today = new Date().toISOString().slice(0, 10);
const rotd = await (await fetch(`${API}/recipes/random?seed=${today}&kind=base`, { headers })).json();
console.log('Recipe of the day:', rotd.data[0].name);
