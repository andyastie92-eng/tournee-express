import { carLogoFinish } from './car-logo.mjs';

const models = new Map();
export const courierPaint = '#e87943';
export const carScaleAt = zoom => .2688 + .1 * (1-Math.max(0,Math.min(1,zoom))) ** 2;

function liftHatch(p, amount, premium) {
  const x = -12.65, z = (premium ? 15.45 : 16.05) - .32;
  const angle = amount * 1.10, dx = p.x-x, dz = p.z-z;
  return {x:x+dx*Math.cos(angle)+dz*Math.sin(angle),y:p.y,z:z-dx*Math.sin(angle)+dz*Math.cos(angle)};
}

function hatchFace([points,color,finish,stack], amount, premium) {
  return [points.map(p=>liftHatch(p,amount,premium)),color,finish,
    stack ? {...stack,reference:liftHatch(stack.reference,amount,premium)} : undefined];
}

const paint = 'car-paint';
const carbon = 'carbon';
const glass = 'glass';
const rubber = 'rubber';
const metal = 'metal';
const point = (x, y, z) => ({ x, y, z });
const mix = (a, b, t) => point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
const panel = (x1, x2, y1, y2, z) => [point(x1, y1, z), point(x2, y1, z), point(x2, y2, z), point(x1, y2, z)];
const doorCenter = (side, premium) => point(-.88, side * (premium ? 9.05 : 8.83), 6.79);

function ringSides(bottom, top, color, finish) {
  return bottom.map((first, i) => {
    const j = (i + 1) % bottom.length;
    return [[first, bottom[j], top[j], top[i]], color, finish];
  });
}

function wheel(x, side, premium) {
  const center = 3.78;
  const slices = 20;
  const ring = (radius, y) => Array.from({ length: slices }, (_, i) => {
    const angle = -side * i / slices * Math.PI * 2;
    return point(x + Math.cos(angle) * radius, y * side, center + Math.sin(angle) * radius);
  });
  const outer = ring(3.78, 10.42);
  const tread = ring(3.91, 10.14);
  const inner = ring(3.91, 8.28);
  const rim = ring(2.72, 10.45);
  const hub = ring(2.29, 10.5);
  const faces = [[hub, '#282e34', carbon], [ring(2.05,10.515),'#6b787b',metal]];
  for (let i = 0; i < slices; i += 1) {
    const next = (i + 1) % slices;
    faces.push(
      [[inner[i], inner[next], tread[next], tread[i]], i % 2 ? '#24272b' : '#2a2d32', rubber],
      [[tread[i], tread[next], outer[next], outer[i]], '#343941', rubber],
      [[outer[i], outer[next], rim[next], rim[i]], '#272b30', rubber],
      [[rim[i], rim[next], hub[next], hub[i]], premium ? '#d2a365' : '#929da5', metal],
    );
    if (i % 2 !== 0) continue;
    const centerLeft = mix(hub[i], point(x, side * 10.54, center), .69);
    const centerRight = mix(hub[next], point(x, side * 10.54, center), .69);
    faces.push([[centerLeft, { ...hub[i], y: side * 10.56 }, { ...hub[next], y: side * 10.56 }, centerRight],
      premium ? '#d9ab6c' : '#aeb5b6', metal]);
  }
  faces.push([ring(.69, 10.6), premium ? '#b6753b' : '#bfc4c3', metal]);
  return faces;
}

function sideOutline(premium) {
  const positions = [-22.3, -20.7, -18.5, -16.75, -14.5, -12.5, -10.5, -8.25, -6, 0,
    6, 8.25, 10.5, 12.5, 14.5, 16.75, 18.5, 20.7, 22.3];
  return positions.map(x => {
    const bevel = Math.max(0, (Math.abs(x) - 17) / 5.3);
    const fender = 1 - Math.min(1, Math.abs(Math.abs(x) - 12.5) / 7.2);
    const width = (premium ? 9.05 : 8.83) + fender * .55 - bevel * .9;
    const arc = Math.abs(Math.abs(x) - 12.5);
    const sill = arc < 4.7 ? 3.76 + Math.sqrt(4.7 ** 2 - arc ** 2) : 3.62;
    return { x, width, sill, shoulder: (x > 15 ? 9.12 : 10.2) - bevel * (x >= 0 ? 1.38 : .7) };
  });
}

function body(faces, premium, trunk) {
  const color = premium ? '#c26939' : courierPaint;
  const upper = premium ? '#df9865' : '#ef925b';
  const lower = premium ? '#854b33' : '#ae5836';
  const stations = sideOutline(premium);
  for (let i = 1; i < stations.length; i += 1) {
    const a = stations[i - 1];
    const b = stations[i];
    for (const side of [-1, 1]) {
      const base = [point(a.x, side * (a.width - .15), a.sill), point(b.x, side * (b.width - .15), b.sill)];
      const bend = [point(a.x, side * a.width, (a.sill + a.shoulder) * .5 + .14),
        point(b.x, side * b.width, (b.sill + b.shoulder) * .5 + .14)];
      const top = [point(a.x, side * (a.width - .4), a.shoulder), point(b.x, side * (b.width - .4), b.shoulder)];
      const lowerSide = [...base, ...bend.slice().reverse()];
      const belt = [...bend, ...top.slice().reverse()];
      if (side === 1) {
        lowerSide.reverse();
        belt.reverse();
      }
      const stack = a.x >= -6 && b.x <= 6 ? { reference: doorCenter(side, premium), layer: 0 } : undefined;
      faces.push([lowerSide, lower, paint, stack], [belt, color, paint, stack]);
    }
    if(!trunk||b.x>-12)faces.push([[point(a.x, -a.width + .4, a.shoulder), point(b.x, -b.width + .4, b.shoulder),
      point(b.x, b.width - .4, b.shoulder), point(a.x, a.width - .4, a.shoulder)], upper, paint]);
  }
  for (const [end, side] of [[stations[0], -1], [stations.at(-1), 1]]) {
    const reference = point(end.x, 0, (3.65 + end.shoulder) / 2);
    const cap = (small, large, bottom, top, color, finish, offset = .018) => {
      const x = end.x + side * offset;
      const face = [point(x, small, bottom), point(x, large, bottom), point(x, large, top), point(x, small, top)];
      if (side < 0) face.reverse();
      faces.push([face, color, finish, { reference, layer: offset * 46 }]);
    };
    cap(-end.width + .35, end.width - .35, 3.65, side<0&&trunk?6.55:end.shoulder, color, paint);
    cap(-end.width + .34, end.width - .34, 3.8, 5.23, '#26292e', carbon, .08);
    cap(-3.9, 3.9, 5.13, 6.59, '#252b30', carbon, .11);
    const lights = side > 0 ? '#fff3cf' : '#ed664f';
    for (const sign of [-1, 1]) {
      const x = sign * (end.width - 1.98);
      cap(x - 1.36, x + 1.36, end.shoulder - 1.26, end.shoulder - .22, '#33383d', carbon, .14);
      cap(x - 1.16, x + 1.16, end.shoulder - .82, end.shoulder - .42, lights, 'lamp', .17);
    }
    if (premium) cap(-3, 3, 5.74, 5.95, '#d8aa6a', metal, .15);
  }
  const hatch = [
    [[point(-22.38,-6.2,6.65),point(-22.38,6.2,6.65),point(-22.38,6.2,9.3),point(-22.38,-6.2,9.3)],color,paint],
    [[point(-22.38,-6.2,9.3),point(-22.38,6.2,9.3),point(-18,5.7,10.22),point(-18,-5.7,10.22)],upper,paint],
    [[point(-22.43,-1.3,8.35),point(-22.43,1.3,8.35),point(-22.43,1.3,8.64),point(-22.43,-1.3,8.64)],'#28333a',carbon],
  ];
  faces.push(...hatch.map(([shape,...surface])=>hatchFace([[...shape].reverse(),...surface],trunk,premium)));
  if(trunk)faces.push(...hatch.map(([shape])=>hatchFace([shape.map(p=>({...p,x:p.x+.045})), '#2c373c',carbon],trunk,premium)));
  if (trunk) {
    faces.push([panel(-22.5,-11.8,-6.1,6.1,6.58),'#263337',carbon]);
    faces.push([[point(-11.8,5.6,6.6),point(-11.8,-5.6,6.6),point(-11.8,-5.6,12.4),point(-11.8,5.6,12.4)],'#243239',carbon]);
    for (const y of [-3.6,.5]) {
      const lower = panel(-23.2,-19.2,y,y+3.1,6.6), upper = panel(-23.2,-19.2,y,y+3.1,9.0);
      faces.push([upper,'#ee944a',paint],...ringSides(lower,upper,'#db7639',paint));
      faces.push([panel(-23.3,-19.1,y-.06,y+3.16,9.05),'#303638',carbon]);
    }
  }
  for (const side of [-1, 1]) {
    const skirt = [point(-7.5, side * 9.7, 4), point(7.5, side * 9.7, 4),
      point(7.5, side * 9.61, 4.71), point(-7.5, side * 9.61, 4.71)];
    if (side > 0) skirt.reverse();
    faces.push([skirt, '#252a2e', carbon]);
    if (premium) {
      for (const [from, to] of [[-8.1, -4.15], [2.35, 8.4]]) {
        const line = [point(from, side * 9.63, 8.34), point(to, side * 9.62, 8.34),
          point(to, side * 9.61, 8.57), point(from, side * 9.62, 8.57)];
        if (side > 0) line.reverse();
        faces.push([line, '#e4b879', metal]);
      }
    }
    const reference = doorCenter(side, premium);
    const y = reference.y + side * .075;
    const size = 3.08;
    const right = reference.x + side * size;
    const left = reference.x - side * size;
    faces.push([[point(right, y, reference.z - size), point(left, y, reference.z - size),
      point(left, y, reference.z + size), point(right, y, reference.z + size)],
    '#ffffff', carLogoFinish, { reference, layer: 2 }]);
  }
}

function cabin(faces, color, premium, trunk) {
  const roofZ = premium ? 15.45 : 16.05;
  const lower = [[-18,-5.7],[-15.6,-8.25],[8.9,-8.25],[11.3,-5.7],[11.3,5.7],[8.9,8.25],[-15.6,8.25],[-18,5.7]].map(([x,y])=>point(x,y,10.22));
  const upper = [[-12.65,-4.8],[-11.2,-6.45],[2.25,-6.45],[3.6,-4.85],[3.6,4.85],[2.25,6.45],[-11.2,6.45],[-12.65,4.8]].map(([x,y])=>point(x,y,roofZ-.32));
  const paintColor = premium ? '#cb7445' : '#ec8549';
  const roofCenter = point(-4.3,0,roofZ+.13);
  for (let i=0;i<upper.length;i++) faces.push([[upper[i],upper[(i+1)%upper.length],roofCenter],
    premium ? '#282f34' : '#ed8e57',premium ? carbon : paint]);
  const pillars = ringSides(lower, upper, paintColor, paint);
  for (const [index, [card]] of pillars.entries()) {
    const first = faces.length;
    const [a, b, c, d] = card;
    const reference = mix(mix(a, b, .5), mix(c, d, .5), .5);
    faces.push([card, paintColor, paint, { reference, layer: 0 }]);
    if (![1,3,5,7].includes(index)) continue;
    const length = Math.hypot(b.x-a.x,b.y-a.y);
    const orientation = [(b.y-a.y)/length,-(b.x-a.x)/length];
    const pane = (left, right, bottom, top, offset) => {
      const sample = (u, v) => {
        const p = mix(mix(a, b, u), mix(d, c, u), v);
        return point(p.x + orientation[0] * offset, p.y + orientation[1] * offset, p.z + offset * .13);
      };
      return [sample(left, bottom), sample(right, bottom), sample(right, top), sample(left, top)];
    };
    faces.push([pane(.073, .927, .12, .89, .05), '#232a31', carbon, { reference, layer: 1 }]);
    const windows = index===1 || index===5 ? [[.07, .42], [.449, .94]] : [[.065, .935]];
    for (const [start, end] of windows) {
      faces.push([pane(start, end, .167, .854, .084), index === 3 ? '#547b88' : '#4b6877', glass, { reference, layer: 2 }]);
      faces.push([pane(start + .018, end - .018, .74, .818, .11), '#a9c6cb75', undefined, { reference, layer: 3 }]);
    }
    if (index===3) for (const [left,right] of [[.13,.46],[.54,.87]]) {
      faces.push([pane(left,right,.15,.17,.13),'#28353e',carbon,{reference,layer:4}]);
    }
    if (index===7 && trunk) {
      const raised = faces.splice(first).map(face=>hatchFace(face,trunk,premium));
      const lining=[card.map(p=>({...p,x:p.x+.045,z:p.z-.045})).reverse(),'#2c393f',carbon];
      faces.push(hatchFace(lining,trunk,premium),...raised);
    }
  }
  faces.push([panel(-10.2,1.15,premium?-.72:-.55,premium?.72:.55,roofZ+.17),
    premium?'#ddb274':color,premium?metal:paint]);
  for (const side of [-1, 1]) {
    const y = Math.min(side * 8.05, side * 10.72);
    const farY = Math.max(side * 8.05, side * 10.72);
    const mirrorBase = panel(5.92, 7.57, y, farY, 11.47);
    const mirrorCap = panel(5.8, 7.52, y + .2, farY - .17, 12.28);
    faces.push([mirrorCap, premium ? '#292e32' : '#d46d39', premium ? carbon : paint],
      ...ringSides(mirrorBase, mirrorCap, '#30383d', carbon));
    for (const [from,to] of [[-12.6,-10.7],[.2,2.4]]) {
      const handle=[point(from,side*9.03,9.12),point(to,side*9.03,9.12),point(to,side*9.04,9.44),point(from,side*9.04,9.44)];
      if (side>0) handle.reverse(); faces.push([handle,premium?'#bfa37b':'#adb5b1',metal]);
    }
    for (const x of [-7.25,7.6]) {
      const seam=[point(x,side*9.24,4.95),point(x+.10,side*9.24,4.95),point(x+.10,side*9.12,10.12),point(x,side*9.12,10.12)];
      if(side>0)seam.reverse(); faces.push([seam,'#955034',paint]);
    }
  }
  if (!premium) return;
  const spoilerStart=faces.length;
  const base = panel(-15.7, -12.05, -6.1, 6.1, 14.56);
  const spoiler = panel(-15.9, -11.7, -6.4, 6.4, 15.37);
  faces.push([spoiler, '#282c31', carbon], ...ringSides(base, spoiler, '#2f3439', carbon));
  faces.push([panel(-15.45, -15.1, -6.05, 6.05, 15.41), '#d4a765', metal]);
  if(trunk)faces.push(...faces.splice(spoilerStart).map(face=>hatchFace(face,trunk,premium)));
}

export function carFaces(color, premium = false, trunk = 0) {
  const step = Math.round(Math.max(0,Math.min(1,trunk))*16);
  const key = `${premium ? 'premium' : color}:${step}`;
  if (!models.has(key)) {
    const faces = [-12.5, 12.5].flatMap(x => [-1, 1].flatMap(side => wheel(x, side, premium)));
    body(faces, premium,step/16);
    cabin(faces, color, premium,step/16);
    models.set(key, faces);
  }
  return models.get(key);
}
