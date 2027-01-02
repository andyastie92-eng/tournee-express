// Refonte immersive (02/01/2027), étape 1 : arrivée directe en 3D et vrai plein écran du navigateur.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const game = await readFile(new URL('../public/game.mjs', import.meta.url), 'utf8');
const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');

const arrive = game.match(/function arriveIn3D\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
assert.ok(arrive, 'arriveIn3D présent');
for (const guard of ['planChosen', "view !== 'plan'", "status !== 'ready'", 'training', 'document.hidden', "dialog[open]", 'panelOpen()'])
  assert.ok(arrive.includes(guard), `arrivée en 3D protégée par ${guard}`);
assert.match(arrive, /setZoom\(1, courier, true\)/, 'même cadrage que la fermeture du guide');
const warm = game.match(/async function warmLiveCity\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
assert.ok((warm.match(/arriveIn3D\(\)/g) ?? []).length >= 2, 'arrivée en 3D après la préparation, y compris si la ville existe déjà');
assert.match(game, /\$\('map-plan'\)\.addEventListener\('click', \(\) => \{ planChosen = true; showPlan\(\); \}\)/, '« Plan » choisi par le joueur respecté');

const button = html.match(/<button id="screen-fullscreen"[^>]*>/)?.[0] ?? '';
assert.match(button, /\shidden[\s>]/, 'bouton plein écran caché tant que l’API n’est pas confirmée');
assert.match(button, /aria-pressed="false"/);
const fs = game.match(/function initScreenFullscreen\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
assert.match(fs, /fullscreenEnabled/, 'caché si le navigateur refuse le plein écran');
assert.match(fs, /webkitRequestFullscreen/, 'repli Safari sur ordinateur et iPad');
assert.match(fs, /fullscreenchange/, 'état suivi quand on sort avec Échap');
console.log('immersive-regressions : OK');
