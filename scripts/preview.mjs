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
