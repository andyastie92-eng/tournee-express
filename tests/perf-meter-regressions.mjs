import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFrameMeter, frameStatsLine, viewOf, createRenderBudget } from '../public/render-budget.mjs';

// Vues : mêmes seuils que les niveaux de détail du rendu.
assert.equal(viewOf(0), 'large'); assert.equal(viewOf(.39), 'large');
assert.equal(viewOf(.5), 'quartier'); assert.equal(viewOf(.8), 'rue'); assert.equal(viewOf(1), 'rue');

// Ligne du compteur.
assert.equal(frameStatsLine({ fps: 59.6, cost: 3.21, view: 'rue', draws: 84, triangles: 61234, scale: 100 }),
  '60 img/s · 3.2 ms CPU · 84 dessins · 61 k tri. · vue rue · réso. 100 %');
assert.equal(frameStatsLine({ fps: null, cost: 1, view: 'large' }), '— img/s · 1.0 ms CPU · vue large');

// Compteur : désactivé par défaut, sans toucher à la sauvegarde principale, n'influence pas la qualité automatique.
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const output = { hidden: false, textContent: 'x' };
const listeners = {};
const toggle = { checked: true, addEventListener: (type, fn) => { listeners[type] = fn; } };
const meter = createFrameMeter(output, toggle, () => 100);
assert.equal(meter.enabled, false); assert.equal(output.hidden, true); assert.equal(toggle.checked, false);
for (let i = 0; i < 30; i += 1) meter.sample(i * 16.7, 2, { view: 'rue', draws: 80, triangles: 50000 });
assert.equal(output.textContent, '', 'rien affiché tant que le compteur est coupé');
assert.match(meter.byView(), /vue rue 2\.0 ms/);
toggle.checked = true; listeners.change();
assert.equal(store.get('tournee-express-perf-hud'), 'on'); assert.equal(output.hidden, false);
assert.ok(![...store.keys()].some(k => k.startsWith('tournee-express-v1')), 'clé de sauvegarde intacte');
for (let i = 30; i < 60; i += 1) meter.sample(i * 16.7, 2.5, { view: 'large', draws: 40, triangles: 900 });
assert.match(output.textContent, /^60 img\/s · 2\.5 ms CPU · 40 dessins · 900 tri. · vue large/);
// Appareil lent : 3 images par seconde doivent s'afficher comme telles.
for (let i = 0; i < 8; i += 1) meter.sample(5000 + i * 350, 9, { view: 'rue', draws: 80, triangles: 50000 });
assert.match(output.textContent, /^3 img\/s · 9\.0 ms CPU/);
meter.reset(); assert.equal(meter.byView(), '');
meter.sample(1, NaN, { view: 'rue' }); assert.equal(meter.byView(), '');

// La qualité automatique reste pilotée par le seul budget existant.
const budget = createRenderBudget(); assert.equal(budget.scale, 1);

// Rendu : un VAO par maillage quand l'extension existe, avec repli, et mesures exposées.
const live = await readFile(new URL('../public/map-live.mjs', import.meta.url), 'utf8');
assert.match(live, /getExtension\('OES_vertex_array_object'\)/);
assert.match(live, /if \(vaoExt && model\.vao\) vaoExt\.bindVertexArrayOES\(model\.vao\);\s*else \{/);
assert.match(live, /get stats\(\)/);
const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
assert.match(html, /id="perf-hud" class="perf-hud" hidden aria-hidden="true"/);
assert.match(html, /id="perf-hud-toggle" type="checkbox">/);
console.log('OK · compteur d’images facultatif, vues, ligne de mesure, clé séparée, VAO avec repli');
