// Visites suivantes : chaque fichier du jeu porte un ETag ; le navigateur revalide (no-cache)
// et reçoit 304 sans corps si rien n'a changé. Les réponses de l'API ne changent pas.
import assert from 'node:assert/strict';
import { createApp, IMMUTABLE, tagMatches } from '../worker/app.mjs';
import { versionOf } from '../scripts/module-graph.mjs';
import { loadAssets } from '../scripts/site-assets.mjs';

const assets = await loadAssets();
const app = createApp(assets);
const get = (path, headers = {}, method = 'GET') => app.fetch(new Request('https://cache.invalid' + path, { method, headers }), {});

for (const path of ['/', '/index.html', '/game.mjs', '/styles.css', '/speed-food-vehicle-logo.webp']) {
  const first = await get(path);
  assert.equal(first.status, 200, path);
  const etag = first.headers.get('ETag');
  assert.match(etag, /^"[0-9a-f]{24}"$/, `${path} : ETag fort entre guillemets.`);
  assert.equal(first.headers.get('Cache-Control'), 'no-cache', `${path} : revalidation à chaque visite conservée.`);
  const body = new Uint8Array(await first.arrayBuffer());
  // Deuxième demande sans validateur : même contenu (tampon jamais partagé entre deux réponses).
  const again = await get(path);
  assert.deepEqual(new Uint8Array(await again.arrayBuffer()), body, `${path} : contenu identique à chaque demande.`);
  assert.equal(again.headers.get('ETag'), etag, `${path} : ETag stable.`);
  for (const sent of [etag, `W/${etag}`, `"autre", ${etag}`, '*']) {
    const cached = await get(path, { 'If-None-Match': sent });
    assert.equal(cached.status, 304, `${path} : 304 pour ${sent}`);
    assert.equal((await cached.arrayBuffer()).byteLength, 0, `${path} : 304 sans corps.`);
    assert.equal(cached.headers.get('ETag'), etag);
    assert.equal(cached.headers.get('Cache-Control'), 'no-cache');
  }
  const changed = await get(path, { 'If-None-Match': '"ancienne-version"' });
  assert.equal(changed.status, 200, `${path} : contenu renvoyé si la version a changé.`);
  assert.equal(new Uint8Array(await changed.arrayBuffer()).byteLength, body.byteLength);
  const head = await get(path, {}, 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('ETag'), etag, `${path} : HEAD donne le même ETag.`);
}
// Le texte servi est exactement le fichier source.
assert.equal(await (await get('/game.mjs')).text(), assets['/game.mjs']);
// Deux fichiers différents n'ont pas le même ETag ; / et /index.html partagent le leur.
const tag = async path => (await get(path)).headers.get('ETag');
assert.notEqual(await tag('/game.mjs'), await tag('/styles.css'));
assert.equal(await tag('/'), await tag('/index.html'));
// Comparaison faible, sans faux positif.
assert.ok(tagMatches('W/"abc"', '"abc"') && tagMatches(' "x" , "abc"', '"abc"'));
assert.ok(!tagMatches('"abcd"', '"abc"') && !tagMatches('', '"abc"') && !tagMatches(null, '"abc"'));
// Adresses à empreinte : gardées un an sans revalidation, seulement si l'empreinte est celle du contenu servi.
for (const file of ['game.mjs', 'boot.mjs', 'map-live.mjs', 'styles.css']) {
  const version = versionOf('public', file);
  const fresh = await get(`/${file}?v=${version}`);
  assert.equal(fresh.status, 200);
  assert.equal(fresh.headers.get('Cache-Control'), IMMUTABLE, `${file} : empreinte juste = cache d'un an, immuable.`);
  assert.equal(await fresh.text(), assets[`/${file}`], `${file} : même contenu sous l'adresse à empreinte.`);
  assert.equal(fresh.headers.get('ETag'), await tag(`/${file}`), `${file} : même ETag.`);
  for (const stale of ['59', 'ancienne', version.slice(0, 11), `${version}0`, '']) {
    assert.equal((await get(`/${file}?v=${stale}`)).headers.get('Cache-Control'), 'no-cache', `${file} : empreinte « ${stale} » non figée.`);
  }
  const revalidated = await get(`/${file}?v=${version}`, { 'If-None-Match': fresh.headers.get('ETag') });
  assert.equal(revalidated.status, 304);
  assert.equal(revalidated.headers.get('Cache-Control'), IMMUTABLE);
}
assert.equal(IMMUTABLE, 'public, max-age=31536000, immutable');
// La page elle-même est toujours revalidée : c'est elle qui annonce les nouvelles empreintes.
const page = await get('/index.html');
for (const path of ['/', '/index.html']) {
  assert.equal((await get(`${path}?v=${(await tag(path)).slice(1, 13)}`)).headers.get('Cache-Control'), 'no-cache', `${path} : jamais figée.`);
}
assert.match(await page.text(), /<script type="module" src="game\.mjs\?v=[0-9a-f]{12}"><\/script>/);
// Inchangé : 404, 405 et API sans ETag.
assert.equal((await get('/inconnu.mjs')).status, 404);
assert.equal((await get('/game.mjs', {}, 'POST')).status, 405);
const api = await get('/api/stats');
assert.equal(api.headers.get('ETag'), null, 'Les réponses de l\'API ne portent pas d\'ETag.');
console.log('OK · ETag et 304 sur les fichiers du jeu, adresses à empreinte gardées un an, page toujours revalidée, API inchangée');
