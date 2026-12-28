import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFrameMeter, frameStatsLine, viewOf, createRenderBudget, createGpuTimer } from '../public/render-budget.mjs';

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
// Temps GPU : ligne du compteur, extension absente, résultats différés, « disjoint » ignoré, coupé sans compteur.
assert.equal(frameStatsLine({ fps: 60, cost: 1, gpu: 4.26, view: 'rue' }), '60 img/s · 1.0 ms CPU · 4.3 ms GPU · vue rue');
assert.equal(frameStatsLine({ fps: 60, cost: 1, gpu: null }), '60 img/s · 1.0 ms CPU');
const none = createGpuTimer({ getExtension: () => null });
assert.equal(none.available, false); none.begin(true); none.end(); none.poll(); assert.equal(none.ms, null);
assert.equal(createGpuTimer(null).available, false);
function fakeGl() {
  const log = { begun: 0, created: 0, active: 0 }; let disjoint = false, ready = 0; const queries = [];
  const ext = { TIME_ELAPSED_EXT: 1, QUERY_RESULT_EXT: 2, QUERY_RESULT_AVAILABLE_EXT: 3, GPU_DISJOINT_EXT: 4,
    createQueryEXT() { log.created += 1; const q = { id: log.created }; return q; },
    beginQueryEXT(target, q) { assert.equal(log.active, 0, 'une seule mesure à la fois'); log.active = 1; log.begun += 1; q.ns = 2e6 + log.begun * 1e5; q.serial = log.begun; queries.push(q); },
    endQueryEXT() { log.active = 0; },
    getQueryObjectEXT(q, what) { return what === 3 ? q.serial <= ready : q.ns; } };
  const gl = { getExtension: name => name === 'EXT_disjoint_timer_query' ? ext : null, getParameter: p => p === 4 ? disjoint : null };
  return { gl, log, setReady: n => { ready = n; }, setDisjoint: v => { disjoint = v; } };
}
const fake = fakeGl(), timer = createGpuTimer(fake.gl);
assert.equal(timer.available, true);
timer.begin(false); timer.end(); assert.equal(fake.log.begun, 0, 'aucune mesure sans compteur affiché');
for (let i = 0; i < 6; i += 1) { timer.poll(); timer.begin(true); timer.end(); }
assert.equal(fake.log.begun, 4, 'au plus 4 mesures en attente');
assert.equal(timer.ms, null, 'pas de résultat avant disponibilité');
fake.setReady(3); timer.poll();
assert.ok(Math.abs(timer.ms - 2.2) < 1e-9, 'médiane en millisecondes : ' + timer.ms);
timer.begin(true); timer.end(); assert.equal(fake.log.created, 4, 'requêtes réutilisées');
fake.setReady(99); fake.setDisjoint(true); timer.poll();
assert.equal(timer.ms, null, 'lot « disjoint » ignoré');
fake.setDisjoint(false);
for (let i = 0; i < 4; i += 1) { timer.begin(true); timer.end(); timer.poll(); }
assert.ok(timer.ms > 2, 'mesures reprises après un « disjoint »');
timer.begin(false); assert.equal(timer.ms, null, 'compteur coupé : mesures oubliées');
assert.match(live, /gpuTimer\.begin\(npcOptions\.timing === true\)/);
assert.match(live, /gpuTimer\.end\(\);\s*\},\s*\};\s*\}/);
const gameSrc = await readFile(new URL('../public/game.mjs', import.meta.url), 'utf8');
assert.match(gameSrc, /timing:gameSettings\.measuring/);

// Économie de batterie (28/12) : 30 img/s, résolution plus basse que Fluidité, décor immobile entre deux trajets.
const settings = await import('../public/game-settings.mjs');
assert.deepEqual(settings.QUALITIES, ['auto', 'fluid', 'battery', 'detail']);
assert.equal(settings.frameIntervalFor('battery'), 1000 / 30);
assert.equal(settings.frameIntervalFor('fluid'), 1000 / 30);
assert.equal(settings.frameIntervalFor('auto'), 0); assert.equal(settings.frameIntervalFor('auto', .8), 1000 / 30);
assert.equal(settings.frameIntervalFor('detail', .5), 0);
assert.equal(settings.detailFor('battery'), 0); assert.equal(settings.detailFor('fluid'), 0);
assert.equal(settings.detailFor('auto'), 1); assert.equal(settings.detailFor('detail'), 2);
assert.equal(settings.stillSceneryFor('battery'), true);
for (const q of ['auto', 'fluid', 'detail']) assert.equal(settings.stillSceneryFor(q), false);
for (const [w, h] of [[390, 760], [1280, 800], [1920, 1080]]) {
  const battery = settings.pixelRatioFor('battery', 3, w, h), fluid = settings.pixelRatioFor('fluid', 3, w, h);
  assert.ok(battery <= fluid && battery >= .65, `batterie ≤ fluidité en ${w}×${h}`);
}
for (const [w, h] of [[390, 760], [1280, 800]]) assert.ok(settings.pixelRatioFor('battery', 3, w, h) < settings.pixelRatioFor('fluid', 3, w, h));
assert.match(gameSrc, /enabled:\(\)=>useLiveCity&&!gameSettings\.stillScenery\(\)&&/);
const batteryHtml = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
assert.match(batteryHtml, /<option value="battery">Économie de batterie<\/option>/);
const settingsSrc = await readFile(new URL('../public/game-settings.mjs', import.meta.url), 'utf8');
assert.match(settingsSrc, /localStorage\.getItem\('tournee-express-quality'\); if \(QUALITIES\.includes\(value\)\)/);
console.log('OK · compteur d’images facultatif, vues, ligne de mesure, clé séparée, VAO avec repli, temps GPU facultatif, économie de batterie');
