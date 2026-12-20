import { drawCoast } from './coast.mjs';
import { drawNeighborhoodGround, drawGardenGround, drawPlanScenery } from './map-design.mjs';

export const width = 920;
export const height = 575;

const plageNord = { x: 202, y: 113 };
const plageCentre = { x: 186, y: 204 };
const plageSud = { x: 217, y: 299 };
const dunes = { x: 298, y: 253 };
const foret = { x: 368, y: 210 };
const navarrosse = { x: 478, y: 166 };
const portLac = { x: 583, y: 159 };
const lacEst = { x: 684, y: 187 };
const pinède = { x: 397, y: 306 };
const bourgOuest = { x: 483, y: 338 };
const bourgCentre = { x: 574, y: 280 };
const mairie = { x: 611, y: 355 };
const bourgNord = { x: 728, y: 254 };
const bourgEst = { x: 700, y: 367 };
const routeSud = { x: 682, y: 424 };
const parentisCentre = { x: 818, y: 435 };
const parentisNord = { x: 838, y: 342 };
const parentisSud = { x: 870, y: 507 };
const villas = { x: 264, y: 59 };
const sushi = { x: 295, y: 125 };
const routeDunes = { x: 330, y: 169 };
const grill = { x: 171, y: 416 };
const promenade = { x: 214, y: 462 };
const remblai = { x: 269, y: 471 };
const clairiere = { x: 337, y: 369 };
const routeForetSud = { x: 324, y: 419 };
const pasta = { x: 429, y: 420 };
const presquile = { x: 625, y: 443 };
const tableLac = { x: 771, y: 142 };
const terrasses = { x: 863, y: 108 };
const routeEst = { x: 809, y: 199 };
const kebab = { x: 869, y: 250 };
const carrefourEst = { x: 778, y: 353 };
const passerelle = { x: 789, y: 516 };
export const home = { x: 552, y: 402 };
export const MAP_VERSION = 2;

export const originalRestaurants = [
  {
    ...bourgCentre, general: 'La Pizzeria', daily: 'Pizza du Bourg',
    specialty: 'Pizzas', icon: '🍕', menu: ['Pizza margherita', 'Pizza reine', 'Pizza quatre fromages'],
  },
  {
    ...plageCentre, general: 'Le Burger', daily: 'Burger du Littoral',
    specialty: 'Burgers', icon: '🍔', menu: ['Cheeseburger', 'Burger bacon', 'Burger veggie'],
  },
  {
    ...navarrosse, general: 'La Cantine', daily: 'Cantine de Navarrosse',
    specialty: 'Salades', icon: '🥗', menu: ['Salade César', 'Salade de chèvre chaud', 'Salade méditerranéenne'],
  },
  {
    ...bourgNord, general: 'Le Wok', daily: 'Wok des Pins',
    specialty: 'Nems', icon: '🥢', menu: ['Nems au poulet', 'Nems aux légumes', 'Nems aux crevettes'],
  },
  {
    ...parentisCentre, general: 'Le Comptoir', daily: 'Tacos de Parentis',
    specialty: 'Tacos', icon: '🌮', menu: ['Tacos poulet', 'Tacos bœuf', 'Tacos deux viandes'],
  },
];

export const restaurants = [
  ...originalRestaurants,
  { ...sushi, general: 'L’Atelier Sushi', daily: 'Sushi des Dunes', specialty: 'Sushis', icon: '🍣',
    menu: ['Box saumon', 'Assortiment de makis', 'Plateau sushi mixte'] },
  { ...pasta, general: 'La Maison des Pâtes', daily: 'Pasta du Bourg', specialty: 'Pâtes', icon: '🍝',
    menu: ['Penne au pesto', 'Spaghetti bolognaise', 'Tagliatelles aux champignons'] },
  { ...grill, general: 'Le Grill', daily: 'Grill de la Côte', specialty: 'Grillades', icon: '🍖',
    menu: ['Brochettes de poulet', 'Entrecôte grillée', 'Assiette de grillades'] },
  { ...kebab, general: 'Le Kebab', daily: 'Kebab des Pins', specialty: 'Kébabs', icon: '🥙',
    menu: ['Kebab classique', 'Kebab poulet', 'Assiette kebab'] },
  { ...tableLac, general: 'La Table du Lac', daily: 'La Table du Lac', specialty: 'Restaurant premium', icon: '🥂', bonus: .5,
    menu: ['Menu dégustation', 'Filet de bar', 'Magret rôti'] },
];

export const originalDestinations = [
  { ...plageNord, general: 'Les Dunes', daily: 'Biscarrosse Plage' },
  { ...plageSud, general: 'Le Front de mer', daily: 'Biscarrosse Plage' },
  { ...dunes, general: 'Les Pins', daily: 'Biscarrosse Plage' },
  { ...portLac, general: 'Le Port', daily: 'Navarrosse' },
  { ...lacEst, general: 'Le Belvédère', daily: 'Biscarrosse Lac' },
  { ...bourgOuest, general: 'Le Parc', daily: 'Biscarrosse Bourg' },
  { ...mairie, general: 'Le Marché', daily: 'Biscarrosse Bourg' },
  { ...bourgEst, general: 'Le Moulin', daily: 'Biscarrosse Bourg' },
  { ...parentisNord, general: 'La Place', daily: 'Parentis-en-Born' },
  { ...parentisSud, general: 'Les Jardins', daily: 'Parentis-en-Born' },
];

export const destinations = [
  ...originalDestinations,
  { ...villas, general: 'Les Villas', daily: 'Les Villas · Plage' },
  { ...remblai, general: 'La Promenade', daily: 'La Promenade · Côte' },
  { ...clairiere, general: 'La Clairière', daily: 'La Clairière · Pins' },
  { ...terrasses, general: 'Les Terrasses', daily: 'Les Terrasses · Lac' },
  { ...passerelle, general: 'La Passerelle', daily: 'La Passerelle · Parentis' },
];

const originalRoads = [
  [plageNord, plageCentre], [plageCentre, plageSud], [plageCentre, dunes], [plageSud, dunes],
  [dunes, foret], [foret, navarrosse], [navarrosse, portLac], [portLac, lacEst],
  [foret, pinède], [pinède, bourgOuest], [navarrosse, bourgCentre],
  [bourgOuest, bourgCentre], [bourgOuest, home], [bourgCentre, mairie], [mairie, home],
  [mairie, bourgEst], [home, routeSud], [bourgEst, routeSud], [bourgCentre, bourgNord],
  [lacEst, bourgNord], [bourgNord, bourgEst], [bourgEst, parentisNord],
  [routeSud, parentisCentre], [parentisNord, parentisCentre], [parentisCentre, parentisSud],
];

const roads = [
  ...originalRoads.filter(([a, b]) => !(a === bourgEst && b === parentisNord) && !(a === home && b === routeSud)),
  [plageNord, sushi], [sushi, villas], [sushi, routeDunes], [routeDunes, foret],
  [plageSud, grill], [grill, promenade], [promenade, remblai], [remblai, routeForetSud],
  [routeForetSud, clairiere], [clairiere, pinède], [routeForetSud, pasta],
  [pasta, bourgOuest], [pasta, home], [home, presquile], [presquile, routeSud],
  [lacEst, tableLac], [tableLac, terrasses], [tableLac, routeEst], [bourgNord, routeEst],
  [routeEst, kebab], [kebab, parentisNord], [bourgEst, carrefourEst],
  [carrefourEst, parentisNord], [carrefourEst, routeSud],
  [parentisSud, passerelle],
];

const key = ({ x, y }) => `${x},${y}`;
const edgeLength = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const blend = (a, b, part) => ({ x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part });

function roadCurve(a, b) {
  const length = edgeLength(a, b);
  const direction = a.x < b.x || (a.x === b.x && a.y < b.y) ? 1 : -1;
  const bend = direction * Math.sin((a.x + b.x) * .19 + (a.y + b.y) * .13) * Math.min(12, length * .13);
  const normalX = (a.y - b.y) / length;
  const normalY = (b.x - a.x) / length;
  return {
    length,
    point(at) {
      const center = blend(a, b, at);
      const shift = bend * 4 * at * (1 - at);
      return { x: center.x + normalX * shift, y: center.y + normalY * shift };
    },
  };
}

function sampleRoad(curve, start = 0, end = 1, spacing = 8) {
  const count = Math.ceil((end - start) * curve.length / spacing);
  return Array.from({ length: count + 1 }, (_, i) => curve.point(start + (end - start) * i / count));
}

const renderedRoads = roads.map(([a, b]) => {
  const curve = roadCurve(a, b);
  return { a, b, curve, points: sampleRoad(curve), main: curve.length > 106 };
});

export function getRoads() {
  return renderedRoads.map(road => road.points);
}

const crossings = new Map([
  [plageCentre, [plageNord, dunes]],
  [navarrosse, [portLac]],
  [portLac, [lacEst]],
  [bourgCentre, [mairie, bourgOuest]],
  [mairie, [home]],
  [bourgNord, [bourgEst]],
  [parentisCentre, [parentisNord, routeSud]],
  [parentisNord, [kebab]],
]);
const woodland = new Set([dunes, foret, pinède, routeDunes, routeForetSud, clairiere, presquile]);

export function getStreetCurves() {
  return renderedRoads.map(({ a, b, curve, main }) => ({
    a, b, curve, points: sampleRoad(curve, 0, 1, 3.5),
    type: woodland.has(a) && woodland.has(b) || b === passerelle ? 'access'
      : main || a === parentisNord && b === parentisCentre ? 'avenue' : 'street',
    crossingAtStart: crossings.get(a)?.includes(b) ?? false,
    crossingAtEnd: crossings.get(b)?.includes(a) ?? false,
  }));
}

const routeShapes = new WeakMap();

function pointBefore(points, distance) {
  let left = 0;
  let right = points.length - 1;
  while (right - left > 1) {
    const middle = (left + right) >> 1;
    if (points[middle].distance < distance) left = middle;
    else right = middle;
  }
  return left;
}

function angleIntegral(points, distance) {
  const index = pointBefore(points, distance);
  const a = points[index];
  const b = points[index + 1];
  const span = distance - a.distance;
  const angle = a.angle + (b.angle - a.angle) * span / (b.distance - a.distance);
  return a.area + (a.angle + angle) * span / 2;
}

function routeShape(path) {
  const saved = routeShapes.get(path);
  if (saved) return saved;
  const curves = path.slice(1).map((point, i) => roadCurve(path[i], point));
  const trim = ({ length }) => Math.min(.18, 9 / length);
  const points = [path[0]];
  for (const [index, curve] of curves.entries()) {
    const next = curves[index + 1];
    const end = next ? 1 - trim(curve) : 1;
    const segment = sampleRoad(curve, index ? trim(curve) : 0, end);
    points.push(...segment.slice(1));
    if (next) {
      const before = segment.at(-1);
      const turn = path[index + 1];
      const after = next.point(trim(next));
      for (const part of [.2, .4, .6, .8, 1]) {
        points.push(blend(blend(before, turn, part), blend(turn, after, part), part));
      }
    }
  }
  let length = 0;
  let angle = 0;
  let area = 0;
  const steps = points.map((point, index) => {
    const before = points[index - 1] ?? point;
    const after = points[index + 1] ?? point;
    const heading = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
    const delta = edgeLength(before, point);
    const nextAngle = index ? angle + ((heading - angle) % 360 + 540) % 360 - 180 : heading;
    length += delta;
    area += (angle + nextAngle) * delta / 2;
    angle = nextAngle;
    return { ...point, distance: length, angle, area };
  });
  // Average the heading over the size of the car so that tight turns don't snap the body around.
  const smooth = length ? steps.map(point => {
    const from = Math.max(0, point.distance - 11);
    const to = Math.min(length, point.distance + 11);
    return { ...point, angle: (angleIntegral(steps, to) - angleIntegral(steps, from)) / (to - from) };
  }) : steps;
  const result = { points: smooth, length };
  routeShapes.set(path, result);
  return result;
}

function roadNetwork(edges) {
  const points = new Map(edges.flat().map(point => [key(point), point]));
  const links = new Map([...points.values()].map(point => [point, []]));
  for (const [a, b] of edges) {
    const length = edgeLength(a, b);
    links.get(a).push({ point: b, length });
    links.get(b).push({ point: a, length });
  }
  return { points, links, routeCache: new Map() };
}

const networks = { 1: roadNetwork(originalRoads), [MAP_VERSION]: roadNetwork(roads) };

function findRoute(start, end, version = MAP_VERSION, closed) {
  const { points, links, routeCache } = networks[version];
  const startPoint = points.get(key(start));
  const endPoint = points.get(key(end));
  const routeKey = `${key(start)}:${key(end)}:${closed?.map(key).join('/') ?? ''}`;
  if (routeCache.has(routeKey)) return routeCache.get(routeKey);

  const unvisited = new Set(points.values());
  const lengths = new Map([[startPoint, 0]]);
  const previous = new Map();
  while (unvisited.size) {
    let closest;
    let shortest = Infinity;
    for (const point of unvisited) {
      const length = lengths.get(point) ?? Infinity;
      if (length < shortest) {
        closest = point;
        shortest = length;
      }
    }
    if (!closest || closest === endPoint) break;
    unvisited.delete(closest);
    for (const { point, length } of links.get(closest)) {
      if (closed && ((closest === closed[0] && point === closed[1]) || (closest === closed[1] && point === closed[0]))) continue;
      const candidate = shortest + length;
      if (candidate < (lengths.get(point) ?? Infinity)) {
        lengths.set(point, candidate);
        previous.set(point, closest);
      }
    }
  }

  const path = [endPoint];
  while (previous.has(path[0])) path.unshift(previous.get(path[0]));
  const result = { path, length: lengths.get(endPoint) };
  routeCache.set(routeKey, result);
  return result;
}

export function distance(start, end, version) {
  return findRoute(start, end, version).length;
}

const detours = new Map();

export function findDetour(start, end, version) {
  const cacheKey = `${version}:${key(start)}:${key(end)}`;
  if (detours.has(cacheKey)) return detours.get(cacheKey);
  const direct = findRoute(start, end, version);
  let choice = null;
  let traveled = 0;
  for (let index = 1; index < direct.path.length; index++) {
    const edge = direct.path.slice(index - 1, index + 1);
    const alternative = findRoute(start, end, version, edge);
    const length = edgeLength(...edge);
    if (alternative.length !== undefined && (!choice || alternative.length < choice.bypass.length)) {
      choice = { direct, bypass: alternative, pause: (traveled + length / 2) / direct.length };
    }
    traveled += length;
  }
  detours.set(cacheKey, choice);
  return choice;
}

export function interpolate(start, end, phase, version, journey) {
  const { points, length } = routeShape((journey ?? findRoute(start, end, version)).path);
  if (!length) return end;
  const progress = Math.max(0, Math.min(1, phase));
  const ramp = .14;
  const scale = 1 / (1 - ramp);
  const eased = progress < ramp ? scale * progress ** 2 / (2 * ramp) :
    progress > 1 - ramp ? 1 - scale * (1 - progress) ** 2 / (2 * ramp) : scale * (progress - ramp / 2);
  const traveled = length * eased;
  const index = pointBefore(points, traveled);
  const a = points[index];
  const b = points[index + 1];
  const part = (traveled - a.distance) / (b.distance - a.distance);
  return { ...blend(a, b, part), angle: a.angle + (b.angle - a.angle) * part };
}

function drawPath(context, positions, { fill, stroke, size = 1, closed = false } = {}) {
  context.beginPath();
  context.moveTo(positions[0].x, positions[0].y);
  for (const point of positions.slice(1)) context.lineTo(point.x, point.y);
  if (closed) context.closePath();
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = size;
    context.stroke();
  }
}

const mapBounds = { left: 0, top: 0, right: width, bottom: height };

export function mapRandom() {
  let seed = 15267;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function drawTerrain(context, bounds = mapBounds) {
  const terrain = context.createLinearGradient(0, 0, width, height);
  terrain.addColorStop(0, '#657650');
  terrain.addColorStop(.56, '#48664b');
  terrain.addColorStop(1, '#60754f');
  context.fillStyle = terrain;
  context.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);

  const random = mapRandom();
  for (const [x, y, w, h] of [[235, 349, 111, 73], [392, 242, 94, 68], [866, 195, 68, 93], [468, 50, 97, 58]]) {
    for (let index = 0; index < 15; index += 1) {
      context.beginPath();
      context.ellipse(x + (random() - .5) * w, y + (random() - .5) * h,
        8 + random() * 23, 2 + random() * 10, -.45, 0, Math.PI * 2);
      context.fillStyle = index % 2 ? '#173e302f' : '#b7ad6b1c';
      context.fill();
    }
  }

  drawCoast(context, bounds, height, random, bounds !== mapBounds);
}

export function drawStreets(context, detailed = false) {
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const { points, main } of renderedRoads) {
    drawPath(context, points, { stroke: '#344b3e99', size: main ? 17 : 12.8 });
  }
  for (const { points, main } of renderedRoads) {
    drawPath(context, points, { stroke: '#c1b79f', size: main ? 14 : 10 });
  }
  for (const { points, main } of renderedRoads) {
    const asphalt = main ? '#626967' : '#70766b';
    drawPath(context, points, { stroke: asphalt, size: main ? 10.8 : 7.2 });
  }
  context.setLineDash([4.5, 6]);
  for (const { points, main } of renderedRoads) {
    if (main) drawPath(context, points, { stroke: '#eee7cfb3', size: 1.05 });
  }
  context.setLineDash([]);
  if (detailed) {
    context.fillStyle = '#e8ddc6c7';
    for (const [a, b] of [[bourgCentre, mairie], [plageCentre, plageNord], [parentisCentre, parentisNord], [navarrosse, portLac]]) {
      const curve = roadCurve(a, b);
      const point = curve.point(.24);
      const next = curve.point(.32);
      context.save();
      context.translate(point.x, point.y);
      context.rotate(Math.atan2(next.y - point.y, next.x - point.x));
      for (let stripe = -3.2; stripe <= 3.2; stripe += 1.6) context.fillRect(-1.8, stripe, 3.6, .84);
      context.restore();
    }
  }
  context.restore();
}

export function makeMap(scenery) {
  const map = document.createElement('canvas');
  map.width = width * 2;
  map.height = height * 2;
  const context = map.getContext('2d');
  context.scale(2, 2);
  drawTerrain(context);
  drawNeighborhoodGround(context);
  drawGardenGround(context, scenery);
  drawStreets(context, true);
  drawPlanScenery(context, scenery);

  return map;
}

function projectedRoute(path, project) {
  const segments = [];
  let segment = [];
  for (const point of routeShape(path).points) {
    const position = project(point);
    if (position.visible !== false) {
      segment.push(position);
    } else {
      if (segment.length > 1) segments.push(segment);
      segment = [];
    }
  }
  if (segment.length > 1) segments.push(segment);
  return segments;
}

function drawRouteDirection(context, points) {
  let step = 52;
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1];
    const b = points[index];
    const length = edgeLength(a, b);
    if (step <= length) {
      const p = blend(a, b, step / length);
      const x = (b.x - a.x) / length;
      const y = (b.y - a.y) / length;
      drawPath(context, [
        { x: p.x - x * 3 - y * 2.7, y: p.y - y * 3 + x * 2.7 }, p,
        { x: p.x - x * 3 + y * 2.7, y: p.y - y * 3 - x * 2.7 },
      ], { stroke: '#23443ce6', size: 2 });
      step += 82;
    }
    step -= length;
  }
}

export function overviewProjection(aspect) {
  const portrait = aspect < .9;
  const displayWidth = height * aspect;
  const scale = Math.min(displayWidth / (portrait ? height : width), height / (portrait ? width : height)) * .98;
  const project = point => ({
    x: width / 2 + (portrait ? height / 2 - point.y : point.x - width / 2) * scale * width / displayWidth,
    y: height / 2 + (portrait ? point.x - width / 2 : point.y - height / 2) * scale,
  });
  project.groundAt = (x, y) => {
    const across = (x - width / 2) * displayWidth / width / scale;
    const down = (y - height / 2) / scale;
    return portrait ? { x: width / 2 + down, y: height / 2 - across }
      : { x: width / 2 + across, y: height / 2 + down };
  };
  return project;
}

export function drawMap(context, backdrop, active, project = point => point, preview, projectBackdrop = false, aspect = width / height) {
  if (backdrop) {
    context.clearRect(0, 0, width, height);
    context.save();
    if (projectBackdrop) {
      const origin = project({ x: 0, y: 0 });
      const axisX = project({ x: 1, y: 0 });
      const axisY = project({ x: 0, y: 1 });
      context.transform(axisX.x - origin.x, axisX.y - origin.y, axisY.x - origin.x, axisY.y - origin.y, origin.x, origin.y);
    }
    context.drawImage(backdrop, 0, 0, width, height);
    context.restore();
  }
  else context.clearRect(0, 0, width, height);
  if (!active && !preview) return;
  // Draw route strokes in equal screen units even when the map is portrait.
  const verticalScale = width / (height * aspect);
  const routeProject = point => {
    const position = project(point);
    return { ...position, y: position.y * verticalScale };
  };
  context.save();
  context.scale(1, 1 / verticalScale);
  if (preview) {
    const { restaurant, destination, mapVersion } = preview.order;
    const pickup = findRoute(preview.origin, restaurant, mapVersion).path;
    const dropoff = preview.direct ?? findRoute(restaurant, destination, mapVersion).path;
    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const [path, stroke] of [[pickup, '#b2f7d6'], [dropoff, '#ffb789']]) {
      for (const points of projectedRoute(path, routeProject)) {
        drawPath(context, points, { stroke: '#172b2a', size: 15 });
        drawPath(context, points, { stroke, size: 8 });
      }
    }
    const extra = preview.companion ? findRoute(destination, preview.companion.destination, mapVersion).path : preview.detour;
    if (extra) {
      context.setLineDash([8, 8]);
      for (const points of projectedRoute(extra, routeProject)) {
        drawPath(context, points, { stroke: preview.companion ? '#ffe3c0' : '#a0f3e3', size: 6 });
      }
    }
    context.restore();
  }
  if (!active) { context.restore(); return; }

  const { restaurant, destination, mapVersion } = active.order;
  const toRestaurant = active.pickedUp ? null : findRoute(active.origin, restaurant, mapVersion).path;
  const toClient = active.journey?.path ?? findRoute(active.loaded ? active.origin : restaurant, destination, mapVersion).path;
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  if (toRestaurant) {
    context.setLineDash([8, 9]);
    for (const points of projectedRoute(toClient, routeProject)) {
      drawPath(context, points, { stroke: '#ffe3c0d9', size: 5 });
    }
    context.setLineDash([]);
  }
  if (active.companion) {
    const next = active.secondJourney?.path ?? findRoute(destination, active.companion.destination, mapVersion).path;
    context.setLineDash([8, 9]);
    for (const points of projectedRoute(next, routeProject)) {
      drawPath(context, points, { stroke: '#ffe3c0d9', size: 5 });
    }
    context.setLineDash([]);
  }
  for (const path of projectedRoute(toRestaurant ?? toClient, routeProject)) {
    drawPath(context, path, { stroke: '#172b2a', size: 18 });
    drawPath(context, path, { stroke: toRestaurant ? '#b2f7d6' : '#ffb17b', size: 11 });
    drawRouteDirection(context, path);
  }
  context.restore();
  context.restore();
}
