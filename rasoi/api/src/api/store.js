'use strict';
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'recipes.db');

let db;
let DICT;
function open() {
  if (db) return db;
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`Database not found at ${DB_PATH}. Run "npm run build-db" first.`);
  }
  db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
  db.pragma('cache_size = -64000'); // 64 MB page cache
  db.pragma('mmap_size = 268435456');
  DICT = Buffer.from(db.prepare("SELECT value FROM meta WHERE key = 'zlib_dictionary'").get().value, 'base64');
  return db;
}

function decode(blob) {
  return JSON.parse(zlib.inflateRawSync(blob, { dictionary: DICT }).toString('utf8'));
}

const cache = new Map();
function stmt(sql) {
  let s = cache.get(sql);
  if (!s) { s = open().prepare(sql); cache.set(sql, s); }
  return s;
}

module.exports = { open, decode, stmt, DB_PATH };
