import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../worker/app.mjs';
import { loadAssets } from './site-assets.mjs';

export function localD1(sqlite) {
  return {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => sqlite.prepare(sql).get(...values) ?? null,
            run: () => Promise.resolve({ meta: { changes: sqlite.prepare(sql).run(...values).changes } }),
          };
        },
      };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const sqlite = new DatabaseSync(':memory:');
for (const name of (await readdir('drizzle')).filter(name => name.endsWith('.sql')).sort()) {
  sqlite.exec(await readFile(`drizzle/${name}`, 'utf8'));
}
const email = 'preview@tournee-express.test';
const env = { DB: localD1(sqlite), SPEED_FOOD_ADMIN_EMAIL: email };
// Réglages Hyperzod facultatifs, pour l'aperçu local seulement (pointer HYPERZOD_API_BASE vers un faux serveur pour tester).
for (const name of ['HYPERZOD_COUPONS', 'HYPERZOD_API_KEY', 'HYPERZOD_TENANT', 'HYPERZOD_API_BASE', 'HYPERZOD_COUPON_PATH', 'HYPERZOD_COUPON_DAYS', 'HYPERZOD_STORE_HOSTS', 'PREVIEW_ADMIN']) {
  if (process.env[name] !== undefined) env[name] = process.env[name];
}
if (env.PREVIEW_ADMIN === '0') env.SPEED_FOOD_ADMIN_EMAIL = 'personne@preview.invalid';
// Aperçu seulement : crédits de départ pour tester l'échange (PREVIEW_CREDITS=14000).
const startingCredits = Number.parseInt(process.env.PREVIEW_CREDITS ?? '0', 10);
for (let index = 0; index < Math.floor(startingCredits / 200); index += 1) {
  sqlite.prepare('INSERT INTO reward_earnings (player, day, round_id, seq, credits) VALUES (?, ?, ?, ?, 200)')
    .run('preview-account', '2026-01-01', `preview-seed-${Math.floor(index / 12)}`, index % 12);
}
const app = createApp(await loadAssets());
const portArg = process.argv.findIndex(arg => arg === '--port');
const port = Number(process.env.PORT ?? (portArg >= 0 ? process.argv[portArg + 1] : 4173));

createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers(incoming.headers);
    headers.set('oai-authenticated-user-id', 'preview-account');
    headers.set('oai-authenticated-user-email', email);
    const body = [];
    for await (const chunk of incoming) body.push(chunk);
    const request = new Request(new URL(incoming.url, 'http://127.0.0.1'), {
      method: incoming.method, headers,
      body: body.length ? Buffer.concat(body) : undefined,
    });
    const response = await app.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(500).end();
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Tournée Express preview http://127.0.0.1:${port}/`);
});
