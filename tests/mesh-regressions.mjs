import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { meshVertices, floatsPerVertex, rgba } from '../public/mesh-data.mjs';
import { createScenery } from '../public/map-3d.mjs';
import { createStreetLayout } from '../public/street-layout.mjs';

// Ancienne écriture de mesh() dans map-live.mjs (jusqu'au 30/12/2026), gardée ici comme référence.
const vector = (point, z = 0) => [point.x, point.y, point.z ?? z];
const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const size = Math.hypot(...v); return size ? v.map(value => value / size) : [0, 0, 1]; };
function oldRgba(hex) {
  return [0, 2, 4, 6].map(index => hex.length > index + 1 ? Number.parseInt(hex.slice(index + 1, index + 3), 16) / 255 : 1);
}
const noAnchor = [0, 0, 0, 0];
function oldVertices(faces, anchors, surfaceOf) {
  const vertices = [];
  const coordinates = [[1, 0], [0, 0], [0, 1], [1, 1]];
  for (const face of faces) {
    const [shape, hex, finish] = face;
    if (!hex) continue;
    const color = oldRgba(hex);
    const points = shape.map(point => vector(point));
    const surface = surfaceOf(finish);
    const normal = unit(cross(subtract(points[1], points[0]), subtract(points[2], points[0])));
    const tangent = unit(subtract(points[0], points[1]));
    const anchor = anchors?.get(face) ?? noAnchor;
    for (let index = 1; index < points.length - 1; index += 1) {
      for (const corner of [0, index, index + 1]) {
        vertices.push(...points[corner], ...normal, ...color, ...(coordinates[corner] ?? coordinates[0]), surface, ...tangent, ...anchor);
      }
    }
  }
  return new Float32Array(vertices);
}

const surfaces = new Map();
const surfaceOf = finish => { if (!surfaces.has(finish)) surfaces.set(finish, surfaces.size); return surfaces.get(finish); };
const same = (label, faces, anchors) => {
  const before = oldVertices(faces, anchors, surfaceOf);
  const after = meshVertices(faces, anchors, surfaceOf, noAnchor);
  assert.equal(after.length, before.length, label + ' : nombre de sommets');
  assert.deepEqual(Buffer.from(after.buffer), Buffer.from(before.buffer), label + ' : sommets identiques octet pour octet');
  return after;
};

// Cas limites : couleur sans alpha, sommets sans z, face dégénérée (normale par défaut), pentagone, face sans couleur ignorée.
const square = [[{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }], '#c86a2e'];
const flat = [[{ x: 1, y: 1, z: 2 }, { x: 1, y: 1, z: 2 }, { x: 1, y: 1, z: 2 }], '#ffffff80', 'lamp'];
const penta = [[{ x: 0, y: 0, z: 1 }, { x: 2, y: 0, z: 1.5 }, { x: 3, y: 2, z: 2 }, { x: 1, y: 3, z: 1 }, { x: -1, y: 2, z: .5 }], '#1e2c3733', 'stone'];
const hidden = [[{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }], null];
const anchors = new Map([[penta, [5, 6, 7, 8]]]);
const small = same('cas limites', [square, flat, penta, hidden], anchors);
assert.equal(small.length / floatsPerVertex, 6 + 3 + 9);
assert.deepEqual(Array.from(small.subarray(3 * floatsPerVertex + 3, 3 * floatsPerVertex + 6)), [0, 0, 1], 'face dégénérée : normale verticale');
assert.equal(rgba('#c86a2e'), rgba('#c86a2e'), 'couleurs mises en cache');
assert.equal(meshVertices([], null, surfaceOf).length, 0);

// Toute la ville réelle : bâtiments (détaillés et simplifiés), détails et routes.
const { objects } = createScenery();
const streets = createStreetLayout(objects);
const cityFaces = objects.flatMap(object => object.faces);
const coarseFaces = objects.flatMap(object => object.coarse ?? object.faces);
const detailFaces = objects.flatMap(object => object.details ?? []);
const roadFaces = streets.features.flatMap(feature => feature.faces);
const cityAnchors = new Map(cityFaces.map((face, index) => [face, [index, index % 7, 3, 9]]));
let floats = 0;
for (const [label, faces] of [['bâtiments', cityFaces], ['bâtiments simplifiés', coarseFaces], ['détails', detailFaces], ['routes', roadFaces]]) {
  assert.ok(faces.length > 100, label + ' : ville non vide');
  floats += same(label, faces, cityAnchors).length;
}

// Mesure indicative (Node, même machine) : nouvelle écriture nettement plus rapide.
const all = [...cityFaces, ...coarseFaces, ...detailFaces, ...roadFaces];
const time = run => { let best = Infinity; for (let i = 0; i < 3; i += 1) { const t = performance.now(); run(); best = Math.min(best, performance.now() - t); } return best; };
const before = time(() => oldVertices(all, cityAnchors, surfaceOf));
const after = time(() => meshVertices(all, cityAnchors, surfaceOf, noAnchor));
assert.ok(after < before, `écriture directe plus rapide (${after.toFixed(0)} ms contre ${before.toFixed(0)} ms)`);

// Branchement : map-live.mjs passe par meshVertices et envoie le Float32Array tel quel.
const live = await readFile(new URL('../public/map-live.mjs', import.meta.url), 'utf8');
assert.match(live, /import \{ meshVertices \} from '\.\/mesh-data\.mjs';/);
assert.match(live, /const vertices = faces instanceof Float32Array \? faces : meshVertices\(faces, anchors, surfaceOf, noAnchor\);/);
assert.match(live, /gl\.bufferData\(gl\.ARRAY_BUFFER, vertices, gl\.STATIC_DRAW\)/);
assert.doesNotMatch(live, /vertices\.push\(/, 'plus de remplissage par push');

console.log(`Maillages : sommets identiques (${(floats / floatsPerVertex / 1000).toFixed(0)} k sommets), ${before.toFixed(0)} → ${after.toFixed(0)} ms sous Node.`);
