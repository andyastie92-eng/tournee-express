// Version de test : le serveur du jeu (worker/) tourne dans la page, avec une base SQLite de test.
// Comme `npm run dev`, le compte est un compte de test et les crédits sont fictifs.
// La base est gardée dans ce navigateur (localStorage) pour retrouver ses crédits de test au retour.
import { createApp } from './worker/app.mjs';
import { migrations } from './test-migrations.mjs';

const storageKey = 'tournee-express-test-db';
const identity = { id: 'test-andy', email: 'preview@tournee-express.test' };

function toBase64(bytes) {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}
function fromBase64(text) {
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
const clean = values => values.map(value => value === undefined ? null : value === true ? 1 : value === false ? 0 : value);

export async function startTestServer() {
  const SQL = await globalThis.initSqlJs();
  let db;
  try { const saved = localStorage.getItem(storageKey); if (saved) db = new SQL.Database(fromBase64(saved)); } catch {}
  if (!db) {
    db = new SQL.Database();
    for (const sql of migrations) db.exec(sql);
  }
  let saveTimer;
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(storageKey, toBase64(db.export())); } catch {} }, 300);
  };
  const rows = (sql, values) => {
    const statement = db.prepare(sql), result = [];
    try { statement.bind(clean(values)); while (statement.step()) result.push(statement.getAsObject()); } finally { statement.free(); }
    return result;
  };
  const execute = (sql, values) => { db.run(sql, clean(values)); save(); return { meta: { changes: db.getRowsModified() } }; };
  const bound = (sql, values = []) => ({
    first: async column => { const [row] = rows(sql, values); return row === undefined ? null : column ? row[column] : row; },
    all: async () => ({ results: rows(sql, values) }),
    run: async () => execute(sql, values),
    _run: () => execute(sql, values),
  });
  const DB = {
    prepare(sql) { return { ...bound(sql), bind: (...values) => bound(sql, values) }; },
    async batch(statements) {
      db.run('BEGIN');
      try { const results = statements.map(statement => statement._run()); db.run('COMMIT'); save(); return results; }
      catch (error) { db.run('ROLLBACK'); throw error; }
    },
  };
  const env = { DB, SPEED_FOOD_ADMIN_EMAIL: identity.email };
  const app = createApp({});
  return async (input, init = {}) => {
    const source = input instanceof Request ? input : null;
    const url = new URL(source ? source.url : String(input), location.href);
    const headers = new Headers(init.headers ?? source?.headers);
    headers.set('oai-authenticated-user-id', identity.id);
    headers.set('oai-authenticated-user-email', identity.email);
    const method = init.method ?? source?.method ?? 'GET';
    const body = init.body ?? (source && method !== 'GET' ? await source.text() : undefined);
    const request = new Request(new URL(url.pathname + url.search, 'https://tournee-express.test'), { method, headers, body });
    return app.fetch(request, env);
  };
}
