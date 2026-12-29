import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { nearestTarget, redirectTarget, tapRadius, reachFor, TOUCH_RADIUS, MOUSE_RADIUS, spreadOffsets, PIN_SPACING } from '../public/tap-target.mjs';

// Rayons : doigt plus large que souris ; au moins la moitié des 48 dp recommandés.
assert.equal(tapRadius('touch'), TOUCH_RADIUS); assert.equal(tapRadius('pen'), TOUCH_RADIUS);
assert.equal(tapRadius('mouse', true), MOUSE_RADIUS);
assert.equal(tapRadius(undefined, true), TOUCH_RADIUS); assert.equal(tapRadius('', false), MOUSE_RADIUS);
assert.ok(TOUCH_RADIUS >= 24 && TOUCH_RADIUS <= 34 && MOUSE_RADIUS < TOUCH_RADIUS);

// Portée : au moins le rayon de base, et toujours une marge au-delà du bord des grandes épingles.
assert.equal(reachFor(11, 'touch'), TOUCH_RADIUS); assert.equal(reachFor(11, 'mouse'), MOUSE_RADIUS);
assert.ok(reachFor(22.5, 'mouse') >= 30, 'épingle client de 45 px : marge souris');
assert.ok(reachFor(22.5, 'touch') >= 34, 'épingle client de 45 px : marge doigt');
assert.equal(nearestTarget({ x: 100, y: 135 }, [{ element: 'G', x: 100, y: 100, reach: 36 }], 30).element, 'G');
assert.equal(nearestTarget({ x: 100, y: 135 }, [{ element: 'P', x: 100, y: 100, reach: 30 }], 30), null);

// Le plus proche dans le rayon ; rien au-delà ; égalité -> premier de la liste.
const a = { element: 'A', x: 100, y: 100 }, b = { element: 'B', x: 130, y: 100 };
assert.equal(nearestTarget({ x: 110, y: 100 }, [a, b], 30), a);
assert.equal(nearestTarget({ x: 121, y: 100 }, [a, b], 30), b);
assert.equal(nearestTarget({ x: 115, y: 100 }, [a, b], 30), a, 'égalité stable');
assert.equal(nearestTarget({ x: 100, y: 140 }, [a, b], 30), null, 'trop loin');
assert.equal(nearestTarget({ x: 100, y: 130 }, [a, b], 30), a, 'bord du rayon inclus');
assert.equal(nearestTarget({ x: 0, y: 0 }, [], 30), null);

// Partie visible d'une épingle : jamais détournée, même si une autre est plus proche.
assert.equal(redirectTarget({ x: 121, y: 100 }, 'A', true, [a, b], 30), null);
// Marge élargie de A (chevauchement) mais doigt plus près de B : B.
assert.equal(redirectTarget({ x: 121, y: 100 }, 'A', false, [a, b], 30), 'B');
// Marge de A et A reste la plus proche : le clic d'origine suffit.
assert.equal(redirectTarget({ x: 108, y: 100 }, 'A', false, [a, b], 30), null);
// Doigt à côté de toute épingle : la plus proche dans le rayon, sinon rien.
assert.equal(redirectTarget({ x: 100, y: 126 }, null, false, [a, b], 30), 'A');
assert.equal(redirectTarget({ x: 100, y: 160 }, null, false, [a, b], 30), null);

// Branché sur la carte après le filtre des gestes (un glisser ne devient pas un toucher).
const game = await readFile(new URL('../public/game.mjs', import.meta.url), 'utf8');
const guard = game.indexOf("performance.now() - lastGesture > 280");
const tap = game.indexOf('installNearestTap(mapContent');
assert.ok(guard > 0 && tap > guard, 'visée installée après le filtre des gestes');
assert.match(game, /installNearestTap\(mapContent, \{ selector: '\.restaurant-pin, \.map-pin'/);
const module = await readFile(new URL('../public/tap-target.mjs', import.meta.url), 'utf8');
assert.doesNotMatch(module, /localStorage|tournee-express-v1|coins|credit/i, 'aucune sauvegarde ni économie touchée');
assert.match(module, /if \(!event\.detail/, 'clavier et clics rejoués laissés intacts');

// Épingles superposées : 8 dp d'espace (Android) entre deux épingles visibles.
assert.equal(PIN_SPACING, 8);
const gapAfter = (points, offsets) => Math.hypot(points[1].x + offsets[1].dx - points[0].x - offsets[0].dx,
  points[1].y + offsets[1].dy - points[0].y - offsets[0].dy);
// Déjà assez espacées : rien ne bouge.
assert.deepEqual(spreadOffsets([{ x: 0, y: 0 }, { x: 44, y: 0 }], 44), [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }]);
assert.deepEqual(spreadOffsets([{ x: 5, y: 5 }], 44), [{ dx: 0, dy: 0 }]);
assert.deepEqual(spreadOffsets([], 44), []);
// Trop proches (3 px d'écart pour des épingles de 36 px, comme sur téléphone le 29/12) : écartées
// symétriquement sur la ligne qui les relie, jusqu'à 8 px d'écart.
const near = [{ x: 100, y: 100 }, { x: 100, y: 139 }];
const spread = spreadOffsets(near, 36 + PIN_SPACING);
assert.ok(Math.abs(gapAfter(near, spread) - 44) < .2, 'écart rétabli');
assert.equal(spread[0].dx, 0); assert.equal(spread[0].dy, -2.5); assert.equal(spread[1].dy, 2.5);
// Même endroit : côte à côte, première à gauche, décalage borné à la moitié de l'écart voulu.
const same = spreadOffsets([{ x: 50, y: 50 }, { x: 50, y: 50 }], 44);
assert.deepEqual(same, [{ dx: -22, dy: 0 }, { dx: 22, dy: 0 }]);
// Trois épingles groupées : chaque décalage reste borné, l'ensemble s'écarte, résultat stable.
const cluster = [{ x: 200, y: 200 }, { x: 210, y: 200 }, { x: 205, y: 208 }];
const first = spreadOffsets(cluster, 44);
assert.deepEqual(spreadOffsets(cluster, 44), first, 'déterministe d\'une image à l\'autre');
for (const { dx, dy } of first) assert.ok(Math.hypot(dx, dy) <= 22 + .1, 'décalage borné');
const moved = cluster.map((p, i) => ({ x: p.x + first[i].dx, y: p.y + first[i].dy }));
const minGap = Math.min(...[[0, 1], [0, 2], [1, 2]].map(([i, j]) => Math.hypot(moved[i].x - moved[j].x, moved[i].y - moved[j].y)));
assert.ok(minGap > 30, `groupe de trois nettement desserré (${minGap.toFixed(1)} px)`);
// Branché sur les épingles clients : `translate` seul (le lieu, `left`/`top`, ne change pas), taille lue
// une fois par redimensionnement, rien si la carte n'a pas encore de taille.
assert.match(game, /spreadOffsets\(placed, clientPinSize \+ PIN_SPACING\)/);
assert.match(game, /pin\.style\.translate = value/);
assert.match(game, /if \(!mapSize\.width\) placed\.length = 0/);
assert.match(game, /clientPinSize = 0;/);
assert.ok(game.indexOf('let mapSize') < game.indexOf('function placeOnMap'), 'mapSize déclaré avant usage');
console.log('Visée tactile des épingles : OK');
