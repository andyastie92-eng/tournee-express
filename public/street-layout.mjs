import { getStreetCurves } from './map.mjs';
import { streetProps } from './city-props.mjs';

const sections = {
  avenue: { width: 13, sidewalk: 2.35, centerLine: true },
  street: { width: 9.4, sidewalk: 1.8, centerLine: false },
  access: { width: 8.2, sidewalk: 0, centerLine: false },
};
const curbHeight = .25;
const paintHeight = .12;
const pavementHeight = .15;
const lanePaint = '#e9e2ce';

function trace(context, points, width, color) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) context.lineTo(point.x, point.y);
  context.lineWidth = width;
  context.strokeStyle = color;
  context.stroke();
}

function apron(context, point, radius, fill) {
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
}

export function drawStreetGround(context, { roads, junctions, corners }, asphalt, concrete) {
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  // Each surface is laid across the whole junction before the next surface is drawn.
  const surfaces = [...roads, ...corners];
  for (const { points, width, sidewalk } of surfaces) {
    trace(context, points, width + 2 * sidewalk + 1.9, '#555747');
  }
  for (const { point, radius, sidewalk } of junctions) apron(context, point, radius + sidewalk + .95, '#555747');
  for (const { points, width, sidewalk } of surfaces) {
    if (sidewalk) trace(context, points, width + 2 * sidewalk, concrete);
    else trace(context, points, width + 1.04, '#958673');
  }
  for (const { point, radius, sidewalk } of junctions) {
    if (sidewalk) apron(context, point, radius + sidewalk, concrete);
  }
  for (const { points, width } of surfaces) trace(context, points, width, asphalt);
  for (const { point, radius } of junctions) apron(context, point, radius, asphalt);
  context.restore();
}

function station(curve, meters) {
  const t = meters / curve.length;
  const p = curve.point(t);
  const before = curve.point(Math.max(0, t - .002));
  const after = curve.point(Math.min(1, t + .002));
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  const length = Math.hypot(dx, dy);
  return (offset, z) => ({ x: p.x - dy / length * offset, y: p.y + dx / length * offset, z });
}

function strip(faces, curve, start, end, left, right, z, color, spacing = 4, finish) {
  if (end <= start) return;
  const count = Math.ceil((end - start) / spacing);
  let before = station(curve, start);
  for (let i = 1; i <= count; i += 1) {
    const after = station(curve, start + (end - start) * i / count);
    faces.push([[before(left, z), after(left, z), after(right, z), before(right, z)], color,finish]);
    before = after;
  }
}

function approaches(roads) {
  const byNode = new Map();
  for (const road of roads) {
    for (const node of [road.a, road.b]) {
      if (!byNode.has(node)) byNode.set(node, []);
      byNode.get(node).push(road);
    }
  }
  return byNode;
}

function junctionSetback(road, adjacent) {
  const outer = adjacent.reduce((max, street) => Math.max(max, street.width / 2 + street.sidewalk), 0);
  const buffer = outer * (adjacent.length > 2 ? 1.45 : .93);
  return Math.min(road.curve.length * .27, Math.max(4, buffer));
}

function junctionCorner(point, first, second) {
  const approachPoint = road => {
    const part = Math.min(.18, 9 / road.curve.length);
    return road.curve.point(road.a === point ? part : 1 - part);
  };
  const start = approachPoint(first);
  const end = approachPoint(second);
  const points = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    const remaining = 1 - t;
    return {
      x: remaining ** 2 * start.x + 2 * t * remaining * point.x + t ** 2 * end.x,
      y: remaining ** 2 * start.y + 2 * t * remaining * point.y + t ** 2 * end.y,
    };
  });
  return { points, width: Math.min(first.width, second.width), sidewalk: Math.min(first.sidewalk, second.sidewalk) };
}

function crosswalk(faces, road, start, end) {
  const half = road.width / 2;
  const stripeCount = road.centerLine ? 9 : 7;
  const pitch = (road.width - .9) / stripeCount;
  for (let i = 0; i < stripeCount; i += 1) {
    const middle = -half + .45 + pitch * (i + .5);
    strip(faces, road.curve, start, end, middle - pitch * .32, middle + pitch * .32, paintHeight, '#e5decb');
  }
  for (const side of [-1, 1]) {
    // The sidewalk lowers at the crossing and has a contrasting tactile strip.
    const near = side * half;
    const far = side * (half + Math.min(1.05, road.sidewalk));
    const left = Math.min(near, far);
    const right = Math.max(near, far);
    strip(faces, road.curve, start - .16, end + .16, left, right, pavementHeight, '#b7aa91');
    strip(faces, road.curve, start + .32, end - .32, left + .22, right - .22, pavementHeight + .018, '#d4bb87');
  }
}

function sidewalk(faces, road, start, end) {
  const half = road.width / 2;
  for (const side of [-1, 1]) {
    const inside = side * (half + .03);
    const outside = side * (half + .3);
    strip(faces, road.curve, start, end, Math.min(inside, outside), Math.max(inside, outside), curbHeight, '#c9c0ad');
    const count = Math.ceil((end - start) / 5);
    let before = station(road.curve, start);
    for (let i = 1; i <= count; i += 1) {
      const after = station(road.curve, start + (end - start) * i / count);
      const face = [before(inside, .035), after(inside, .035), after(inside, curbHeight), before(inside, curbHeight)];
      if (side < 0) face.reverse();
      faces.push([face, '#827c6d']);
      before = after;
    }
    const edge = side * (half + road.sidewalk - .18);
    const left = Math.min(outside, edge);
    const right = Math.max(outside, edge);
    for (let at = start + 3.6; at + .11 < end; at += 3.6) {
      strip(faces, road.curve, at, at + .11, left, right, pavementHeight, '#a79e8c');
    }
  }
}

export function createStreetLayout(buildings = []) {
  const roads = getStreetCurves().map(road => ({ ...road, ...sections[road.type] }));
  const neighbors = approaches(roads);
  const junctions = [...neighbors].filter(([, streets]) => streets.length >= 2).map(([point, streets]) => ({
    point,
    radius: Math.max(...streets.map(road => road.width / 2)) + (streets.length > 2 ? 1.8 : .65),
    sidewalk: Math.max(...streets.map(road => road.sidewalk)),
  }));
  const corners = junctions.flatMap(({ point }) => {
    const streets = neighbors.get(point);
    return streets.flatMap((street, index) => streets.slice(index + 1).map(other => junctionCorner(point, street, other)));
  });
  const features = roads.map((road, index) => {
    const { a, b, curve, centerLine, crossingAtStart, crossingAtEnd } = road;
    const start = junctionSetback(road, neighbors.get(a));
    const end = curve.length - junctionSetback(road, neighbors.get(b));
    const faces = [];
    // The asphalt continues beneath the junction apron. Setbacks apply only to
    // markings and furniture, so no low-resolution terrain seam crosses a lane.
    strip(faces,curve,0,curve.length,-road.width/2,road.width/2,.045,'#44494a',3.5,'asphalt');
    const crossingWidth = 3.05;
    const clearStart = start + (crossingAtStart ? crossingWidth : 0);
    const clearEnd = end - (crossingAtEnd ? crossingWidth : 0);
    if (crossingAtStart) crosswalk(faces, road, start, clearStart);
    if (crossingAtEnd) crosswalk(faces, road, clearEnd, end);
    if (road.sidewalk) sidewalk(faces, road, clearStart + .2, clearEnd - .2);
    if(road.sidewalk&&clearEnd-clearStart>18){
      for(const side of [-1,1]){
        const curb=side*(road.width/2-.27);
        strip(faces,curve,clearStart,clearEnd,curb-.13,curb+.13,.075,'#5e6462',4,'asphalt');
      }
      if(index%4===0){
        const at=clearStart+(clearEnd-clearStart)*.58,edge=road.width/2-.46;
        strip(faces,curve,at,at+1.4,edge-.28,edge+.28,.105,'#3a4445',2,'metal');
        for(let mark=at+.15;mark<at+1.3;mark+=.25)strip(faces,curve,mark,mark+.06,edge-.25,edge+.25,.115,'#77827b',1,'metal');
      }
    }
    if (centerLine) {
      const firstDash = clearStart + (crossingAtStart ? 1.9 : .8);
      const lastDash = clearEnd - (crossingAtEnd ? 1.9 : .8);
      for (let at = firstDash; at + 2 <= lastDash; at += 8.4) {
        strip(faces, curve, at, Math.min(lastDash, at + 4), -.21, .21, paintHeight, lanePaint);
      }
      for(const side of [-1,1]){
        const edge=side*(road.width/2-.38);
        strip(faces,curve,clearStart,clearEnd,edge-.065,edge+.065,.12,'#d0d1bf99');
      }
    }
    faces.push(...streetProps(road, station, clearStart, clearEnd, index, buildings));
    return { center: curve.point(.5), radius: curve.length / 2 + road.width, faces };
  });
  for(const junction of junctions){
    const {point,radius}=junction;
    const ring=Array.from({length:24},(_,i)=>({x:point.x+Math.cos(i*Math.PI/12)*radius,y:point.y+Math.sin(i*Math.PI/12)*radius,z:.045}));
    features.push({center:point,radius:radius+3,faces:[[ring,'#44494a','asphalt']]});
  }
  for(const feature of features){feature.pavement=feature.faces.filter(face=>face[2]==='asphalt');feature.dressing=feature.faces.filter(face=>face[2]!=='asphalt');}
  return { roads, junctions, corners, features };
}
