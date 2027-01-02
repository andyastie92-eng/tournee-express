// Préparation de la ville 3D en petites étapes (01/01/2027) : mêmes sommets qu'une construction d'un seul coup,
// plusieurs étapes avec retour à la main entre elles, et branchement sur l'accueil du jeu.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Faux canevas 2D : accepte tout dessin (les textures ne sont pas comparées ici, seuls les sommets le sont).
const anything = new Proxy(function () {}, {
  get: (_, key) => key === Symbol.toPrimitive ? () => 0 : key === 'data' ? new Uint8ClampedArray(4) : anything,
  set: () => true,
  apply: () => anything,
  construct: () => anything,
});
const canvases = [];
globalThis.document = { createElement: () => { const canvas = { width: 1, height: 1, getContext: () => anything }; canvases.push(canvas); return canvas; } };
globalThis.DOMMatrix = function () { return anything; };
globalThis.Path2D = function () { return anything; };
globalThis.Image = function () { return { addEventListener() {}, naturalWidth: 0 }; };

const { prepareLiveCity, createLiveCity } = await import('../public/map-live.mjs');

// Faux WebGL : garde les sommets envoyés, dans l'ordre.
function fakeGl() {
  const uploads = [];
  const gl = new Proxy({}, {
    get(_, key) {
      if (key === 'bufferData') return (target, data) => uploads.push(data);
      if (key === 'getExtension') return () => null;
      if (key === 'getShaderParameter' || key === 'getProgramParameter') return () => true;
      if (key === 'getAttribLocation') return () => 0;
      if (typeof key === 'string' && /^[A-Z_0-9]+$/.test(key)) return 0;
      return () => ({});
    },
  });
  return { canvas: { getContext: () => gl, width: 1, height: 1 }, uploads };
}

// 1. Construction d'un seul coup (le joueur touche « Jouer » avant toute préparation).
const direct = fakeGl();
assert.ok(createLiveCity(direct.canvas), 'ville construite');

// 2. Préparation par étapes, puis construction.
let pauses = 0;
const ready = await prepareLiveCity(async () => { pauses += 1; });
assert.equal(ready, true, 'préparation terminée');
assert.ok(pauses >= 5, `plusieurs étapes avec retour à la main (${pauses})`);
assert.equal(await prepareLiveCity(async () => { pauses += 1; }), true, 'rien à refaire quand tout est prêt');
const staged = fakeGl();
assert.ok(createLiveCity(staged.canvas), 'ville construite depuis la préparation');

// 3. Préparation interrompue à mi-chemin : la construction termine ce qui manque.
let count = 0;
const halfway = prepareLiveCity(() => new Promise(resolve => { count += 1; if (count < 3) setTimeout(resolve, 0); }));
await new Promise(resolve => setTimeout(resolve, 20));
const partial = fakeGl();
assert.ok(createLiveCity(partial.canvas), 'ville construite depuis une préparation partielle');

const bytes = list => list.map(data => Buffer.from(data.buffer, data.byteOffset, data.byteLength));
const reference = bytes(direct.uploads);
assert.ok(reference.length > 50, 'maillages envoyés');
for (const [label, run] of [['préparée', staged], ['partielle', partial]]) {
  const got = bytes(run.uploads);
  assert.equal(got.length, reference.length, `${label} : même nombre de maillages`);
  got.forEach((data, index) => assert.ok(data.equals(reference[index]), `${label} : maillage ${index} identique`));
}
void halfway;

// Branchement dans le jeu : préparation à l'accueil, quand le navigateur est libre, jamais une fois la 3D ouverte.
const game = await readFile(new URL('../public/game.mjs', import.meta.url), 'utf8');
assert.match(game, /import \{ createLiveCity, prepareLiveCity,/);
assert.match(game, /requestIdleCallback/);
assert.match(game, /document\.body\.classList\.remove\('is-loading'\);\nvoid warmLiveCity\(\);/);
// Rien n'est reconstruit si la 3D existe déjà (02/01/2027 : l'accueil passe alors seulement en 3D).
assert.match(game, /if \(webglAttempted\) \{ arriveIn3D\(\); return; \}\n  if \(view === '3d'\) return;/);
const live = await readFile(new URL('../public/map-live.mjs', import.meta.url), 'utf8');
assert.match(live, /= takePreparedCity\(\);/);

console.log(`Ville 3D préparée par étapes : ${pauses} étapes, ${reference.length} maillages identiques octet pour octet.`);
