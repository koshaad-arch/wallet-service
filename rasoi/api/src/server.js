'use strict';
const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

let app;
try {
  app = createApp();
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const server = app.listen(PORT, HOST, () => {
  console.log(`Indian Vegetarian Recipes API listening on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`Docs: http://localhost:${PORT}/docs`);
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)));
