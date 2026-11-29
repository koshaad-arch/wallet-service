'use strict';
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const Q = require('./api/query');
const M = require('./api/meals');
const { open } = require('./api/store');
const openapi = require('./openapi');

function createApp() {
  open(); // fail fast if the DB is missing
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY : 0);
  app.set('json spaces', process.env.NODE_ENV === 'production' ? 0 : 2);

  const origins = (process.env.CORS_ORIGINS || '*').split(',').map((s) => s.trim());
  app.use(cors({ origin: origins.includes('*') ? '*' : origins, methods: ['GET', 'OPTIONS'] }));
  app.use(compression());

  // Docs and health are always public
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.get('/openapi.json', (req, res) => res.json(openapi));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Indian Vegetarian Recipes API' }));
  app.get('/', (req, res) => res.redirect('/docs'));

  // Optional API-key auth: set API_KEYS="key1,key2" to require a key
  const keys = (process.env.API_KEYS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const api = express.Router();
  if (keys.length) {
    api.use((req, res, next) => {
      const k = req.get('x-api-key') || req.query.api_key;
      if (!k || !keys.includes(k)) return res.status(401).json({ error: { status: 401, message: 'Missing or invalid API key. Send it in the "x-api-key" header.' } });
      return next();
    });
  }
  api.use(rateLimit({
    windowMs: 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_PER_MINUTE || 120),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => req.get('x-api-key') || ipKeyGenerator(req.ip),
    message: { error: { status: 429, message: 'Too many requests, please slow down.' } },
  }));
  // The dataset is read-only, so responses can be cached by browsers and CDNs
  api.use((req, res, next) => { res.set('Cache-Control', `public, max-age=${process.env.CACHE_SECONDS || 3600}`); next(); });

  const h = (fn) => (req, res, next) => { try { res.json(fn(req)); } catch (e) { next(e); } };
  const withLinks = (req, out) => {
    if (!out.meta || !out.meta.total_pages) return out;
    const url = (p) => { const u = new URL(req.originalUrl, `${req.protocol}://${req.get('host')}`); u.searchParams.set('page', p); return u.pathname + u.search; };
    out.links = { self: url(out.meta.page), first: url(1), last: url(out.meta.total_pages), next: out.meta.page < out.meta.total_pages ? url(out.meta.page + 1) : null, prev: out.meta.page > 1 ? url(out.meta.page - 1) : null };
    return out;
  };

  api.get('/recipes', h((req) => withLinks(req, Q.listRecipes(req.query))));
  api.get('/recipes/random', h((req) => Q.randomRecipes(req.query)));
  api.get('/recipes/by-ingredients', h((req) => Q.byIngredients(req.query)));
  api.get('/recipes/:id', h((req) => ({ data: Q.getRecipeForFamily(req.params.id, req.query) })));
  api.get('/meals/suggest', h((req) => M.suggestMeals(req.query)));
  api.get('/recipes/:id/variants', h((req) => Q.variantsOf(req.params.id)));
  api.get('/search/suggest', h((req) => Q.suggest(req.query)));
  api.get('/ingredients', h((req) => Q.ingredients(req.query)));
  api.get('/taxonomy', h(() => Q.taxonomy()));
  api.get('/stats', h(() => ({ data: Q.stats() })));

  app.use('/api/v1', api);

  app.use((req, res) => res.status(404).json({ error: { status: 404, message: `No route for ${req.method} ${req.path}. See /docs.` } }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: { status, message: status >= 500 ? 'Internal server error' : err.message } });
  });
  return app;
}

module.exports = { createApp };
