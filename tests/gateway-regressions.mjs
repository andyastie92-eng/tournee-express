import assert from 'node:assert/strict';
import { withVerifiedIdentity } from '../worker/gateway.mjs';

const seen = [];
const app = { fetch: async request => { seen.push(Object.fromEntries(['oai-authenticated-user-id', 'oai-authenticated-user-email'].map(name => [name, request.headers.get(name)]))); return new Response('ok'); } };
const forged = new Request('https://jeu.test/api/rewards', { headers: { 'oai-authenticated-user-id': 'pirate', 'oai-authenticated-user-email': 'admin@speed-food.test' } });

await withVerifiedIdentity(app).fetch(forged, {});
assert.deepEqual(seen.at(-1), { 'oai-authenticated-user-id': null, 'oai-authenticated-user-email': null }, 'forged identity headers are removed');

await withVerifiedIdentity(app, async () => ({ id: 'joueur-1', email: ' Joueur@Exemple.FR ' })).fetch(forged, {});
assert.deepEqual(seen.at(-1), { 'oai-authenticated-user-id': 'joueur-1', 'oai-authenticated-user-email': 'joueur@exemple.fr' }, 'only the verified identity is passed on');

await withVerifiedIdentity(app, async () => { throw new Error('jeton invalide'); }).fetch(forged, {});
assert.equal(seen.at(-1)['oai-authenticated-user-id'], null, 'a failed check leaves the visitor signed out');
console.log('OK · passerelle : en-têtes d’identité du navigateur ignorés, identité vérifiée seule transmise, échec = non connecté');
