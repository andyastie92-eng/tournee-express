// Bords de route et plage landaise : décor seulement (aucun effet sur les trajets, délais ou gains).
import { beachSpots } from './coast.mjs';
import { sceneSeason } from './living-world.mjs';

const seedOf = (x, y) => Math.abs(Math.round(x * 37 + y * 71)) % 997;
const quad = (a, b, c, d, color, finish) => [[a, b, c, d], color, finish];

function offsetLine(points, offset) {
  return points.map((point, index) => {
    const before = points[Math.max(0, index - 1)], after = points[Math.min(points.length - 1, index + 1)];
    const dx = after.x - before.x, dy = after.y - before.y, length = Math.hypot(dx, dy) || 1;
    return { x: point.x - dy / length * offset, y: point.y + dx / length * offset };
  });
}
function stroke(context, points, size, color, dash) {
  context.beginPath();
  points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
  context.lineWidth = size;
  context.strokeStyle = color;
  context.setLineDash(dash ?? []);
  context.stroke();
}

// Bas-côtés sableux sous toutes les routes, et piste cyclable le long des avenues.
export function drawRoadsideUnder(context, { roads }) {
  context.save();
  context.lineCap = context.lineJoin = 'round';
  for (const { points, width, sidewalk } of roads) stroke(context, points, width + 2 * sidewalk + 8, '#c9b48a55');
  for (const { points, width, sidewalk } of roads) stroke(context, points, width + 2 * sidewalk + 4.5, '#cdb98f70');
  context.restore();
}
export function drawCyclePaths(context, { roads }) {
  context.save();
  context.lineCap = context.lineJoin = 'round';
  for (const { points, width, sidewalk, type } of roads) {
    if (type !== 'avenue' || points.length < 4) continue;
    const path = offsetLine(points, width / 2 + sidewalk + 4.2);
    stroke(context, path, 3.6, '#8f8a7e');
    stroke(context, path, 2.9, '#5f6463');
    stroke(context, path, .22, '#efe6cf', [1.4, 1.6]);
  }
  context.restore();
}

// Ganivelles (clôtures de lattes qui tiennent la dune) toute l'année ; parasols et serviettes en été.
export function beachDressing(clear, height) {
  const spots = beachSpots(height);
  const objects = [];
  const summer = sceneSeason === 'summer';
  for (let i = 0; i < spots.length - 1; i += 1) {
    const a = spots[i], b = spots[i + 1];
    const from = { x: a.x + a.beach * .55, y: a.y }, to = { x: b.x + b.beach * .55, y: b.y };
    if (i % 4 === 3 || !clear({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, 3)) continue;
    const faces = [], length = Math.hypot(to.x - from.x, to.y - from.y), dx = (to.x - from.x) / length, dy = (to.y - from.y) / length;
    for (let at = 0; at < length; at += .55) {
      const x = from.x + dx * at, y = from.y + dy * at, tall = 1.05 + (seedOf(x, y) % 3) * .08;
      faces.push(quad({ x: x - dx * .14, y: y - dy * .14, z: 0 }, { x: x + dx * .14, y: y + dy * .14, z: 0 },
        { x: x + dx * .14, y: y + dy * .14, z: tall }, { x: x - dx * .14, y: y - dy * .14, z: tall }, at % 1.1 < .55 ? '#b49a74' : '#a38a66', 'wood'));
    }
    for (const z of [.3, .85]) faces.push(quad({ ...from, z }, { ...to, z }, { ...to, z: z + .08 }, { ...from, z: z + .08 }, '#7d6a52', 'wood'));
    objects.push({ center: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, faces, clearance: 3, planShadow: false,
      shadow: [{ x: from.x + .6, y: from.y }, { x: to.x + .6, y: to.y }, { x: to.x + 1.2, y: to.y }, { x: from.x + 1.2, y: from.y }] });
  }
  if (!summer) return objects;
  const stripes = [['#ff7a2f', '#fff4df'], ['#3c7fa6', '#fff4df'], ['#f0c24a', '#fff4df'], ['#2f8a62', '#fff4df']];
  spots.forEach((spot, i) => {
    if (i % 2) return;
    const seed = seedOf(spot.x, spot.y), x = spot.x + spot.beach * (.22 + (seed % 5) * .05), y = spot.y + (seed % 7) - 3;
    if (!clear({ x, y }, 3)) return;
    const faces = [], colors = stripes[seed % stripes.length], top = 5.2, radius = 3.4;
    faces.push(quad({ x: x - .1, y, z: 0 }, { x: x + .1, y, z: 0 }, { x: x + .1, y, z: top + .4 }, { x: x - .1, y, z: top + .4 }, '#e8e0cc'));
    const rim = Array.from({ length: 8 }, (_, k) => ({ x: x + Math.cos(k * Math.PI / 4) * radius, y: y + Math.sin(k * Math.PI / 4) * radius, z: top - .7 }));
    rim.forEach((point, k) => faces.push([[point, rim[(k + 1) % 8], { x, y, z: top + .45 }], colors[k % 2]]));
    const towel = seed % 2 ? '#d96b4f' : '#4f8fb0';
    faces.push([[{ x: x + 1.2, y: y + 1.6, z: .06 }, { x: x + 3.6, y: y + 1.6, z: .06 }, { x: x + 3.6, y: y + 2.9, z: .06 }, { x: x + 1.2, y: y + 2.9, z: .06 }], towel]);
    objects.push({ center: { x, y }, faces, clearance: 4, planShadow: false, shadow: rim.map(point => ({ x: point.x + 1.5, y: point.y + 1.8 })) });
  });
  return objects;
}
