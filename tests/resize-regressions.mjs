// Redimensionnement de la carte (02/01/2027) : le tampon 3D n'est réécrit que pour la dimension
// qui change, et la rangée des boutons sous la carte garde sa hauteur quand le bouton du coffre apparaît
// (sur ordinateur, fermer le guide rétrécissait la carte de 15 px et réallouait le tampon WebGL).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const game = await readFile(new URL('../public/game.mjs', import.meta.url), 'utf8');
const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');

const source = game.match(/function sizeBuffer\([^)]*\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(source, 'sizeBuffer présent dans game.mjs');
const sizeBuffer = new Function(`${source}; return sizeBuffer;`)();

function fakeCanvas(width, height) {
  const writes = [];
  let w = width, h = height;
  return {
    writes,
    get width() { return w; }, set width(v) { writes.push(['width', v]); w = v; },
    get height() { return h; }, set height(v) { writes.push(['height', v]); h = v; },
  };
}
let c = fakeCanvas(1280, 462);
sizeBuffer(c, 1280, 462);
assert.deepEqual(c.writes, [], 'aucune écriture si la taille ne change pas');
sizeBuffer(c, 1280, 447);
assert.deepEqual(c.writes, [['height', 447]], 'seule la hauteur est réécrite');
c = fakeCanvas(300, 150);
sizeBuffer(c, 390, 452);
assert.deepEqual(c.writes, [['width', 390], ['height', 452]], 'les deux dimensions quand les deux changent');
assert.equal(c.width, 390); assert.equal(c.height, 452);
assert.equal(sizeBuffer(c, 390, 452), false, 'signale qu’aucun tampon n’a changé');
assert.equal(sizeBuffer(c, 390, 460), true, 'signale un tampon changé');

// Départ d'une tournée : la nouvelle taille est prise avant le premier dessin, et l'observateur de taille
// ne redessine pas une seconde fois pour la même taille (style calculé arrondi au millième de pixel).
const start = game.match(/async function start\([\s\S]*?\n\}/)?.[0] ?? '';
assert.match(start, /syncMapSize\(\);\s*paint\(\);/, 'taille synchronisée juste avant le dessin du départ');
const sync = game.match(/function syncMapSize\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
assert.match(sync, /resizeMap\(displayWidth, displayHeight, false\)/, 'pas de dessin dans la synchronisation');
const observer = game.match(/new ResizeObserver\(\(\[entry\]\) => \{[\s\S]*?\}\)\.observe\(mapContent\)/)?.[0] ?? '';
assert.match(observer, /< \.01/, 'tolérance d’arrondi');
assert.match(observer, /same \? 'changed' : true/, 'redessin seulement si un tampon change');

const resize = game.match(/function resizeMap\([\s\S]*?\n\}/)?.[0] ?? '';
assert.match(resize, /sizeBuffer\(liveCanvas,/, 'le canevas WebGL passe par sizeBuffer');
assert.match(resize, /sizeBuffer\(perspectiveCanvas,/, 'le canevas de secours passe par sizeBuffer');
assert.doesNotMatch(resize, /liveCanvas\.(width|height)\s*=/, 'plus d’écriture directe sur le canevas WebGL');

const follow = css.match(/\.map-actions #map-follow \{[^}]*\}/)?.[0] ?? '';
assert.match(follow, /min-height:\s*44px/, 'bouton « Suivre la voiture » à 44 px : rangée stable quand le coffre apparaît');
console.log('resize-regressions : OK');
