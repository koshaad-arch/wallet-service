'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

let server; let base;
before(async () => {
  process.env.RATE_LIMIT_PER_MINUTE = '10000';
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api/v1`;
});
after(() => server.close());
const get = async (p) => { const r = await fetch(base + p); return { status: r.status, body: await r.json() }; };

test('stats reports 100,000 recipes', async () => {
  const { body } = await get('/stats');
  assert.strictEqual(body.data.total, 100000);
});

test('search returns paginated summaries with links', async () => {
  const { status, body } = await get('/recipes?q=dosa&limit=5');
  assert.strictEqual(status, 200);
  assert.strictEqual(body.data.length, 5);
  assert.ok(body.meta.total > 50);
  assert.ok(body.links.next.includes('page=2'));
  assert.ok(body.data.every((r) => /dosa/i.test(r.name + r.category)));
});

test('diet filters are respected', async () => {
  const { body } = await get('/recipes?diet=jain,gluten_free&limit=50&fields=full');
  assert.ok(body.data.length > 0);
  for (const r of body.data) {
    assert.ok(r.diet.jain && r.diet.gluten_free);
    assert.ok(!r.ingredients.some((i) => ['onion', 'garlic', 'potato'].includes(i.key)));
  }
});

test('include / exclude ingredients', async () => {
  const { body } = await get('/recipes?include_ingredients=paneer,spinach&exclude_ingredients=onion&limit=20&fields=full');
  assert.ok(body.data.length > 0);
  for (const r of body.data) {
    const keys = r.ingredients.map((i) => i.key);
    assert.ok(keys.includes('paneer') && keys.includes('spinach') && !keys.includes('onion'));
  }
});

test('get by slug and scale servings', async () => {
  const { body } = await get('/recipes/masala-dosa');
  assert.strictEqual(body.data.slug, 'masala-dosa');
  const scaled = await get(`/recipes/${body.data.id}?servings=8`);
  assert.strictEqual(scaled.body.data.servings, 8);
  assert.strictEqual(scaled.body.data.scaled_from_servings, 4);
});

test('variants endpoint groups base and variants', async () => {
  const { body } = await get('/recipes/punjabi-aloo-sabzi/variants');
  assert.ok(body.data.length > 1);
  assert.ok(body.data.some((r) => r.variant.kind === 'base'));
});

test('by-ingredients returns matches with missing list', async () => {
  const { body } = await get('/recipes/by-ingredients?have=potato,peas,tomato,onion&max_missing=0&limit=5');
  assert.ok(body.data.length > 0);
  assert.ok(body.data.every((r) => r.match.missing.length === 0));
});

test('seeded random is stable', async () => {
  const a = await get('/recipes/random?count=3&seed=abc');
  const b = await get('/recipes/random?count=3&seed=abc');
  assert.deepStrictEqual(a.body.data.map((r) => r.id), b.body.data.map((r) => r.id));
});

test('bad parameters return 400, unknown recipe 404', async () => {
  assert.strictEqual((await get('/recipes?diet=keto')).status, 400);
  assert.strictEqual((await get('/recipes?limit=500')).status, 400);
  assert.strictEqual((await get('/recipes/does-not-exist')).status, 404);
});

test('suggest and taxonomy', async () => {
  const s = await get('/search/suggest?q=pav%20bh');
  assert.ok(s.body.data.some((r) => /Pav Bhaji/.test(r.name)));
  const t = await get('/taxonomy');
  assert.ok(t.body.courses.length > 5 && t.body.cuisines.length > 20);
});

test('meal suggestions scale for family and understand Hindi names', async () => {
  const { status, body } = await get('/meals/suggest?meal=lunch&have=aloo,pyaz,tamatar&adults=2&kids=2&seed=t&count=3');
  assert.strictEqual(status, 200);
  assert.deepStrictEqual(body.meta.have.sort(), ['onion', 'potato', 'tomato']);
  assert.strictEqual(body.meta.servings, 4);
  assert.ok(body.data.length >= 1);
  const m = body.data[0];
  assert.ok(m.items.length >= 2);
  assert.ok(m.family.nutrition.total.kcal > m.family.nutrition.per_adult.kcal);
});
