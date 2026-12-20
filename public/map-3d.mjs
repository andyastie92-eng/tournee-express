import { createCoastalRelief } from './landes-life.mjs';
import { sceneSeason } from './living-world.mjs';
import { sceneEvent, facadeLights, doorstepPumpkin, bunting, decoratedFir } from './landes-calendar.mjs';
import { architectureColors, gardenDressing, landesStyle, scenerySeed, scenicSigns } from './landes-scenery.mjs';
import { width, height, home, restaurants, destinations, getRoads, mapRandom, drawTerrain, drawStreets } from './map.mjs';
import { storyLandmarks } from './local-stories.mjs';
import { carFaces } from './courier-car.mjs';
import { drawNeighborhoodGround, drawGardenGround, districtSpaces, districtStyle } from './map-design.mjs';
import { carLogoFinish, paintCarLogo } from './car-logo.mjs';
import { beachDressing } from './landes-roadside.mjs';

const terrainBounds = { left: -200, top: -240, right: width + 200, bottom: height + 240 };
const districts = [
  [151, 73, 144, 240, 27], [250, 33, 77, 100, 24], [158, 398, 123, 102, 26],
  [443, 117, 232, 77, 27], [466, 249, 284, 192, 25], [384, 381, 105, 74, 26],
  [744, 122, 153, 148, 24], [759, 350, 148, 191, 25],
  [902, 382, 78, 164, 29],
];
const woods = [
  [159, 22, 235, 113, 26], [256, 191, 207, 227, 52],
  [131, 312, 122, 146, 16], [713, 123, 209, 216, 38], [104, 475, 137, 88, 21],
  [177, -133, 181, 133, 46], [861, -136, 246, 247, 72], [925, 115, 154, 326, 54],
  [104, 570, 145, 155, 35], [842, 551, 223, 170, 46],
];
const houseColors = [
  ['#eee2ca', '#dcd0b8', '#cec0aa', '#ad6f51', '#98614b'],
  ['#f2e9d6', '#e3d7bf', '#cbc1ad', '#a16750', '#95604a'],
  ['#e5e0d1', '#d5cebd', '#c4b8a9', '#847c70', '#71665c'],
  ['#eee1cc', '#dbcab2', '#cdbda7', '#b57555', '#9f644e'],
];
const shopColors = [
  ['#f0dec5', '#e4cbaa', '#cdb397', '#a46d50', '#8f5d46'],
  ['#eddfc0', '#e6d1aa', '#c1ac8a', '#a77554', '#946649'],
  ['#e7e1d3', '#dcd0bd', '#beb09e', '#9e705c', '#8a6450'],
  ['#f0e5cd', '#e4d7ba', '#c7b596', '#ab7654', '#966046'],
];
export const storefrontSigns = ['PIZZERIA', 'BURGERS', 'CANTINE', 'WOK', 'TACOS', 'SUSHIS', 'PÂTES', 'GRILL', 'KEBAB', 'RESTAURANT'];
export const sceneSigns = [...storefrontSigns, ...scenicSigns];

export function makeProjection(turn = 0) {
  const angle = (turn ? 12 : -6) * Math.PI / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const scale = .92;
  const lift = .79;
  return (point, z = point.z ?? 0) => {
    const x = point.x - width / 2;
    const y = point.y - height / 2;
    const horizontal = x * cosine - y * sine;
    const depth = x * sine + y * cosine;
    return { x: width / 2 + horizontal * scale, y: height / 2 + depth * lift - z * .77, depth: depth + z * .58 };
  };
}

function outline(context, vertices, fill) {
  context.beginPath();
  context.moveTo(vertices[0].x, vertices[0].y);
  for (const point of vertices.slice(1)) context.lineTo(point.x, point.y);
  context.closePath();
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
}

function rectangle(x, y, w, d, z = 0) {
  return [{ x, y, z }, { x: x + w, y, z }, { x: x + w, y: y + d, z }, { x, y: y + d, z }];
}

function prism(ring, bottom, top, roof, sides) {
  const base = ring.map(point => ({ ...point, z: bottom }));
  const cap = ring.map(point => ({ ...point, z: top }));
  return [[cap, roof], ...ring.map((_, i) => {
    const next = (i + 1) % ring.length;
    return [[base[i], base[next], cap[next], cap[i]], sides[i % sides.length]];
  })];
}

function drawFaces(context, project, faces) {
  const visible = [];
  for (const [vertices, color, finish, stack] of faces) {
    if (!color) continue;
    const points = vertices.map(point => project(point));
    let area = 0;
    let depth = 0;
    for (const [i, a] of points.entries()) {
      const b = points[(i + 1) % points.length];
      area += a.x * b.y - b.x * a.y;
      depth += a.depth;
    }
    if (area > .001) visible.push({ points, color, finish,
      depth: stack ? project(stack.reference).depth + stack.layer * .034 : depth / points.length });
  }
  visible.sort((a, b) => a.depth - b.depth);
  for (const face of visible) {
    if (face.finish === carLogoFinish) paintCarLogo(context, face.points);
    else outline(context, face.points, face.color);
  }
}

function house(x, y, w, d, tall, colors, storefront = false, turn = 0, sign = '') {
  const style = landesStyle({x,y}), variant = scenerySeed(x,y);
  const [cream, front, side, roof, roofShade] = architectureColors({x,y}, colors, storefront);
  // Une maison sur trois du bourg, du lac et de Parentis porte des colombages landais.
  const landaise = !storefront && style !== 'coast' && variant % 3 === 0;
  const villa = !storefront && style === 'coast' && variant % 3 === 1;
  const edges = rectangle(x, y, w, d, tall);
  const [a, b, c, e] = edges;
  const ridgeA = { x, y: y + d / 2, z: tall + Math.min(8, d * .32) };
  const ridgeB = { ...ridgeA, x: x + w };
  // Débord de toit : les tuiles dépassent des murs, comme sur les maisons du pays.
  const eave = 1.15, gable = .75, drop = (ridgeA.z - tall) * eave / (d / 2);
  const eaveZ = tall - drop;
  const roofA = { x: x - gable, y: y - eave, z: eaveZ }, roofB = { x: x + w + gable, y: y - eave, z: eaveZ };
  const roofC = { x: x + w + gable, y: y + d + eave, z: eaveZ }, roofE = { x: x - gable, y: y + d + eave, z: eaveZ };
  const roofRidgeA = { ...ridgeA, x: x - gable }, roofRidgeB = { ...ridgeA, x: x + w + gable };
  const fascia = (p, q) => [[{ ...q, z: q.z - .38 }, { ...p, z: p.z - .38 }, p, q], '#6f5444', 'wood'];
  const faces = [
    ...prism(edges, 0, tall, null, [cream, side, front, side]).map(face => [...face, 'plaster']),
    [[roofA, roofB, roofRidgeB, roofRidgeA], roofShade, 'tiles'], [[roofRidgeA, roofRidgeB, roofC, roofE], roof, 'tiles'],
    fascia(roofB, roofA), fascia(roofE, roofC),
    [[b, c, ridgeB], style==='coast'?'#aa9b80':side, style==='coast'?'wood':'plaster'], [[e, a, ridgeA], cream, 'plaster'],
    ...prism(rectangle(x-gable-.2,y+d/2-.28,w+gable*2+.4,.56),ridgeA.z+.02,ridgeA.z+.31,roof,['#805b47']).map(face=>[...face,'tiles']),
    ...prism(rectangle(x - .42, y - .42, w + .84, d + .84), tall - .24, tall + .04,
      '#a39b88', ['#787d70', '#9d9c89', '#b9b29b', '#8e9383']).map(face => [...face, 'wood']),
  ];
  const frontY = y + d;
  const center = { x: x + w / 2, y: y + d / 2 };
  const plane = (left, right, bottom, top, color, offset = .1, finish) => [[
    { x: right, y: frontY + offset, z: bottom }, { x: left, y: frontY + offset, z: bottom },
    { x: left, y: frontY + offset, z: top }, { x: right, y: frontY + offset, z: top },
  ], color, finish];
  const details = [plane(x, x + w, .1, .85, '#a19685', .1, 'stone')];
  const timber = '#5c4131';
  details.push(...facadeLights(sceneEvent, { left: x - gable + .3, right: x + w + gable - .3, y: frontY + eave + .02, z: eaveZ - .3 }));
  if (!storefront) details.push(...doorstepPumpkin(sceneEvent, x + w * .5 - Math.min(3.6, w * .19) / 2 - 1.3, frontY + 1.7, variant));
  const brace = (x1, z1, x2, z2, size = .34) => {
    const length = Math.hypot(x2 - x1, z2 - z1), nx = -(z2 - z1) / length * size / 2, nz = (x2 - x1) / length * size / 2;
    const at = (px, pz) => ({ x: px, y: frontY + .12, z: pz });
    const quad = [at(x1 + nx, z1 + nz), at(x1 - nx, z1 - nz), at(x2 - nx, z2 - nz), at(x2 + nx, z2 + nz)];
    // Même orientation que les autres panneaux de façade (normale vers la rue).
    const turnY = (quad[1].x - quad[0].x) * (quad[2].z - quad[0].z) - (quad[1].z - quad[0].z) * (quad[2].x - quad[0].x);
    return [turnY < 0 ? quad : quad.reverse(), timber, 'wood'];
  };
  const floorLine = Math.min(tall - 2.2, Math.max(3.4, tall * .48));
  if (landaise) {
    for (const z of [.85, floorLine, tall - .45]) details.push(plane(x, x + w, z, z + .36, timber, .12, 'wood'));
    const posts = Math.max(3, Math.round(w / 3.4));
    for (let i = 0; i <= posts; i += 1) {
      const px = x + .05 + (w - .45) * i / posts;
      details.push(plane(px, px + .36, .85, tall - .1, timber, .12, 'wood'));
    }
    const bay = (w - .45) / posts;
    for (const i of [0, posts - 1]) {
      const left = x + .2 + bay * i, right = left + bay;
      details.push(i === 0 ? brace(left, floorLine + .3, right, tall - .5) : brace(right, floorLine + .3, left, tall - .5));
      details.push(i === 0 ? brace(left, 1.2, right, floorLine) : brace(right, 1.2, left, floorLine));
    }
  }
  if (villa) {
    // Lambrequin de bois découpé sous l'avancée du toit, typique des villas balnéaires.
    const lace = variant % 2 ? '#f4efe2' : '#cfe0dc';
    const edge = frontY + eave - .05, top = eaveZ - .36;
    for (let px = x - gable + .2; px < x + w + gable - .6; px += .9) {
      details.push([[{ x: px, y: edge, z: top }, { x: px + .9, y: edge, z: top }, { x: px + .45, y: edge, z: top - .75 }], lace, 'wood']);
    }
    details.push([[{ x: x + w + gable, y: edge, z: top + .02 }, { x: x - gable, y: edge, z: top + .02 }, { x: x - gable, y: edge, z: top + .3 }, { x: x + w + gable, y: edge, z: top + .3 }], lace, 'wood']);
  }
  const shutter = landaise ? (variant % 2 ? '#7a3529' : '#4d6943') : style==='coast' ? (variant%2 ? '#527d87' : '#68817c') : style==='parentis' ? '#805446' : style==='lake' ? '#5d7261' : ['#526957','#66746d','#746754'][variant%3];
  const doorWidth = Math.min(3.6, w * .19);
  const doorLeft = center.x - doorWidth / 2;
  const doorTop = Math.min(5.8, tall * .53);
  details.push(plane(doorLeft - .32, doorLeft + doorWidth + .32, .15, doorTop + .35, '#ddcdb3'));
  details.push(plane(doorLeft, doorLeft + doorWidth, .16, doorTop, storefront ? '#513d31' : shutter, .16, 'wood'));
  details.push(plane(doorLeft + doorWidth * .77, doorLeft + doorWidth * .9, 1.9, 2.2, '#d5b679', .23, 'metal'));
  const windowWidth = Math.min(storefront ? 5.6 : 3.1, w * .22);
  for (const windowX of [x + w * .225, x + w * .775]) {
    const left = windowX - windowWidth / 2;
    const right = windowX + windowWidth / 2;
    const floor = storefront ? 1.3 : Math.min(3, tall * .28);
    const lintel = Math.min(tall - 1.1, floor + (storefront ? 4.9 : 3.1));
    details.push(plane(left - .21, right + .21, floor - .25, lintel + .25, '#e0d4bc'));
    details.push(plane(left - .10, right + .10, floor - .10, lintel + .1, '#283d43', .14));
    details.push(plane(left, right, floor, lintel, storefront ? '#795235' : '#52686e', .17, storefront ? 'shop-glass' : 'glass'));
    if (storefront) {
      for (const at of [windowX - .92, windowX + .82]) {
        details.push(plane(at - .045, at + .045, lintel - .91, lintel, '#725638', .225));
        details.push(plane(at - .29, at + .29, lintel - 1.12, lintel - .88, '#f6cd81', .23));
      }
      details.push(plane(left, right, floor + .69, floor + .83, '#766046', .24, 'wood'));
    }
    details.push(plane(windowX - .11, windowX + .11, floor, lintel, '#dfcfb1', .24, 'wood'));
    details.push(plane(left - .44, right + .44, floor - .4, floor - .12, '#c3b59f', .24, 'stone'));
    if (storefront) continue;
    details.push(plane(left - 1, left - .22, floor, lintel, shutter, .16, 'wood'));
    details.push(plane(right + .22, right + 1, floor, lintel, shutter, .16, 'wood'));
    if (tall > 14) {
      const upper = tall - 4.7;
      details.push(plane(left - .2, right + .2, upper - .2, upper + 2.8, '#dcd2bc'));
      details.push(plane(left, right, upper, upper + 2.6, '#526b73', .18, 'glass'));
      details.push(plane(windowX - .09, windowX + .09, upper, upper + 2.6, '#e5d7b8', .23));
      details.push(plane(left - .5, right + .5, upper - .4, upper - .12, '#a39984', .55, 'stone'));
      if (w > 17) {
        details.push(plane(left - .45, right + .45, upper + .57, upper + .75, '#535e58', .82, 'metal'));
        details.push(plane(left - .45, right + .45, upper - .3, upper - .12, '#5e675f', .82, 'metal'));
        for (let at=left-.3; at<right+.4; at+=.5) details.push(plane(at, at+.06, upper-.3, upper+.75, '#8a958c', .86, 'metal'));
      }
    }
  }
  for (const [from, to] of [[a, b], [b, c], [e, a]]) {
    const span = Math.hypot(to.x - from.x, to.y - from.y);
    const dx = (to.x - from.x) / span;
    const dy = (to.y - from.y) / span;
    const sidePanel = (left, right, bottom, top, color, offset = .12, finish) => {
      const point = (distance, z) => ({ x: from.x + distance * dx + offset * dy,
        y: from.y + distance * dy - offset * dx, z });
      return [[point(left, bottom), point(right, bottom), point(right, top), point(left, top)], color, finish];
    };
    if (landaise) {
      for (const z of [.85, floorLine, tall - .45]) details.push(sidePanel(0, span, z, z + .36, timber, .12, 'wood'));
      for (const at of [.05, span * .5 - .18, span - .41]) details.push(sidePanel(at, at + .36, .85, tall - .1, timber, .12, 'wood'));
    }
    for (const at of [span * .28, span * .72]) {
      const floor = tall * .30;
      const top = floor + Math.min(3.2, tall * .31);
      const window = Math.min(1.65, span * .14);
      details.push(sidePanel(at - window - .25, at + window + .25, floor - .22, top + .22, '#cfc3ae'));
      details.push(sidePanel(at - window, at + window, floor, top, '#52676b', .18, 'glass'));
      details.push(sidePanel(at - .095, at + .095, floor, top, '#ded3bc', .23));
      details.push(sidePanel(at - window - .66, at - window - .14, floor, top, shutter, .23, 'wood'));
      details.push(sidePanel(at + window + .14, at + window + .66, floor, top, shutter, .23, 'wood'));
      if (tall > 13.8) {
        const upper = tall - 4.65;
        details.push(sidePanel(at-window-.18,at+window+.18,upper-.18,upper+2.7,'#c7c2af'));
        details.push(sidePanel(at-window,at+window,upper,upper+2.55,'#47646d',.2,'glass'));
        details.push(sidePanel(at-.075,at+.075,upper,upper+2.55,'#c9cebf',.25));
      }
    }
  }
  details.push([rectangle(doorLeft - .85, frontY, doorWidth + 1.7, 1.45, .19), '#c1b29c']);
  details.push(...prism(rectangle(x + w * .7, y + d * .42, 1.9, 1.7),
    tall, tall + 4.8, '#9a7764', ['#ad8876', '#9c7664', '#b9927b']));
  details.push(...prism(rectangle(x + w * .7 - .2, y + d * .42 - .2, 2.3, 2.1),
    tall + 4.8, tall + 5.12, '#544f49', ['#898270']).map(face=>[...face,'stone']));
  // Gutters, corner stones and downpipes give the facade depth at street level.
  details.push(...prism(rectangle(x-.28,frontY+.16,w+.56,.34),tall-.42,tall-.12,'#606b68',['#6f7870']).map(face=>[...face,'metal']));
  for (const edge of [x+.1,x+w-.45]) {
    details.push(...prism(rectangle(edge,frontY+.17,.21,.23),.2,tall-.2,'#777e72',['#777e72']).map(face=>[...face,'metal']));
    for (let z=.9; z<tall-.9; z+=2.4) details.push(plane(edge-.12,edge+.48,z,z+.65,'#d7cfba',.11,'stone'));
  }
  if (storefront) {
    const canopy = Math.min(tall - 1.4, doorTop + 1.5);
    details.push(plane(x + 1, x + w - 1, canopy - .8, canopy + .04, '#463d343f', .27));
    const strip = (left, right, color) => [[
      { x: right, y: frontY + 3.25, z: canopy - .8 }, { x: left, y: frontY + 3.25, z: canopy - .8 },
      { x: left, y: frontY + .25, z: canopy }, { x: right, y: frontY + .25, z: canopy },
    ], color];
    const awningWidth = (w - 2) / 7;
    for (let i = 0; i < 7; i += 1) {
      details.push(strip(x + 1 + i * awningWidth, x + 1 + (i + 1) * awningWidth, i % 2 ? '#dcc6a1' : shutter));
    }
    details.push([rectangle(x - .3, frontY, w + .6, 6.2, .11), '#b3a18b', 'stone']);
    for (const tx of [x + w * .26, x + w * .74]) {
      details.push(...prism(rectangle(tx - .18, frontY + 4.85, .36, .36), .13, 1.65, '#60473b', ['#60473b'])
        .map(face => [...face, 'metal']));
      details.push(...prism(roundShape(tx, frontY + 5, 1.16, .9, 8), 1.58, 1.76, '#92694d', ['#664a38'])
        .map(face => [...face, 'wood']));
      if (sign === 'PIZZERIA') {
        for (const direction of [-1, 1]) {
          const chair = tx + direction * 1.55;
          details.push(...prism(rectangle(chair - .37, frontY + 4.66, .74, .72), .13, .92, '#63594a', ['#454539']));
          details.push(...prism(rectangle(chair + direction * .3 - .09, frontY + 4.65, .18, .72),
            .88, 1.6, '#8a755d', ['#6a584a']).map(face => [...face, 'wood']));
        }
      }
    }
    if (sign) {
      const bottom = canopy + .4;
      details.push(plane(x + 1.35, x + w - 1.35, bottom, Math.min(tall - .2, bottom + 2.35), '#473b32', .21, sign));
    }
  } else {
    details.push(...gardenDressing(x,y,w,d,style));
    details.push(...prism(rectangle(doorLeft-.38,frontY+.1,doorWidth+.76,.8),.13,.37,'#c7b89b',['#928672']).map(face=>[...face,'stone']));
    // Recesses, lintels and small hinges make openings read as real wall thickness.
    for(const hinge of [doorTop*.23,doorTop*.76])details.push(plane(doorLeft+.17,doorLeft+.34,hinge,hinge+.23,'#4e5852',.21,'metal'));
    if(style==='coast'&&variant%3===0){
      for(const post of [x+1,x+w-1])details.push(...prism(rectangle(post,frontY+.15,.25,3.8),doorTop+.8,doorTop+1.06,'#9b8a6b',['#80745d']).map(face=>[...face,'wood']));
      for(const post of [x+1,x+w-1])details.push(...prism(rectangle(post,frontY+3.7,.25,.25),.13,doorTop+.8,'#9b8a6b',['#80745d']).map(face=>[...face,'wood']));
      for(let beam=x+1;beam<x+w;beam+=1.8)details.push([rectangle(beam,frontY+.15,.14,3.8,doorTop+1.1),'#9d8e70','wood']);
    }
  }
  const rotate = ({ x: px, y: py, z }) => {
    const dx = px - center.x;
    const dy = py - center.y;
    const cosine = Math.cos(turn);
    const sine = Math.sin(turn);
    return { x: center.x + dx * cosine - dy * sine, y: center.y + dx * sine + dy * cosine, z };
  };
  return {
    center,
    faces: faces.map(([points, ...surface]) => [points.map(rotate), ...surface]),
    details: details.map(([points, ...surface]) => [points.map(rotate), ...surface]),
    doorstep: rotate({ x: center.x, y: frontY + 5.45, z: 0 }),
    yard: Math.max(w, d) * .72,
    footprint: rectangle(x, y, w, d).map(rotate),
    shadow: rectangle(x + 2, y + 4, w + 4, d + 6).map(rotate),
  };
}

// Pin maritime des Landes : long fût roux légèrement penché, cime aplatie en parasol, sous-bois de fougères.
function pine(x, y, radius, tall) {
  const details=[],seed=scenerySeed(x,y);
  const greens=sceneSeason==='winter'?['#4f6956','#5e7763','#455d4c','#5a6f5a']:sceneSeason==='autumn'?['#566b4a','#667752','#4a6045','#63714c']:['#4e6a4b','#5d7653','#445f43','#556d4a'];
  const bark=['#86604a','#6c4f3e','#7b5945'];
  const crownBase=tall*(.72+(seed%5)*.012);
  const lean=radius*(.12+(seed%4)*.05),leanAngle=seed*.031;
  const topX=x+Math.cos(leanAngle)*lean,topY=y+Math.sin(leanAngle)*lean;
  const low=roundShape(x,y,radius*.11,radius*.115,6).map(p=>({...p,z:0}));
  const high=roundShape(topX,topY,radius*.065,radius*.065,6).map(p=>({...p,z:crownBase+radius*.1}));
  const faces=low.map((p,i)=>[[p,low[(i+1)%6],high[(i+1)%6],high[i]],bark[i%3],'wood']);
  let coarseLength=0;
  for(let i=0;i<3;i++){
    const theta=i*2.2+seed*.017,reach=i===0?0:radius*(.46+(seed%5)*.035);
    const tx=topX+Math.cos(theta)*reach,ty=topY+Math.sin(theta)*reach;
    const crown=crownBase+radius*(.32+(i===0?.16:0))+(seed%7)*.05;
    if(i>0){
      const start=roundShape(topX,topY,radius*.05,radius*.05,5).map(p=>({...p,z:crownBase-radius*.05}));
      const end=roundShape(tx,ty,radius*.035,radius*.035,5).map(p=>({...p,z:crown-radius*.12}));
      for(let b=0;b<5;b++)details.push([[start[b],start[(b+1)%5],end[(b+1)%5],end[b]],bark[1],'wood']);
    }
    const width=radius*(i===0?.86:.72)*(1+(seed%4)*.04), depth=width*(.86+(seed%3)*.04), thick=radius*(.27+(seed%3)*.025);
    const levels=[-.92,-.4,.3,.86].map(lift=>roundShape(tx,ty,width*Math.sqrt(1-lift*lift*.82),depth*Math.sqrt(1-lift*lift*.82),9)
      .map((point,index)=>({...point,z:crown+thick*lift+Math.sin(index*2.3+theta)*radius*.05})));
    for(let level=0;level<3;level++)for(let index=0;index<9;index++){
      const next=(index+1)%9;
      faces.push([[levels[level][index],levels[level][next],levels[level+1][next],levels[level+1][index]],greens[(seed+i+(level===2?1:0))%greens.length],'leaves']);
    }
    faces.push([levels.at(-1),greens[(seed+i+1)%4],'leaves'],[[...levels[0]].reverse(),greens[(seed+i+2)%4],'leaves']);
    if(i===0)coarseLength=faces.length;
  }
  // Touffe de fougères ou d'ajoncs au pied de l'arbre, visible seulement de près.
  const gorse=seed%3===0, tuftX=x+Math.cos(seed)*radius*.55, tuftY=y+Math.sin(seed)*radius*.55;
  for(let k=0;k<6;k++){
    const angle=k*1.05+seed*.07, reach=radius*(.3+(k%2)*.12), rise=gorse?1.1+(k%3)*.25:.8+(k%2)*.35;
    const side=angle+Math.PI/2, half=gorse?.32:.22;
    details.push([[{x:tuftX,y:tuftY,z:.08},{x:tuftX+Math.cos(angle)*reach+Math.cos(side)*half,y:tuftY+Math.sin(angle)*reach+Math.sin(side)*half,z:rise},
      {x:tuftX+Math.cos(angle)*reach-Math.cos(side)*half,y:tuftY+Math.sin(angle)*reach-Math.sin(side)*half,z:rise}],
      gorse?(k%2?'#6f7a3c':'#7c8441'):(k%2?'#5f7c3f':'#6c8945'),'leaves']);
    if(gorse&&k%2===0&&sceneSeason!=='winter')details.push([rectangle(tuftX+Math.cos(angle)*reach*.8-.18,tuftY+Math.sin(angle)*reach*.8-.18,.36,.36,rise+.02),'#d8b43c']);
  }
  return {center:{x,y},faces,details,coarse:faces.slice(0,coarseLength),canopy:{radius,height:crownBase+radius*.4},
    shadow:roundShape(x+tall*.32,y+tall*.38,radius*1.12,radius*.68,10)};
}

const plaster = ['#f4d7aa', '#d6a675', '#a77a65', '#bf6f55', '#8b4e43'];
const whiteStone = ['#f4e7cd', '#d3bd9e', '#a99885', '#7f9ea6', '#506e7c'];
const amberWalls = ['#b49b79', '#977857', '#d6b580'];

function roundShape(x, y, rx, ry, corners) {
  return Array.from({ length: corners }, (_, index) => {
    const angle = index / corners * Math.PI * 2;
    return { x: x + Math.cos(angle) * rx, y: y + Math.sin(angle) * ry };
  });
}

function towerRoof(x, y, size, base, peak, colors) {
  const corners = rectangle(x - size / 2, y - size / 2, size, size, base);
  return corners.map((point, index) => [[point, corners[(index + 1) % corners.length], { x, y, z: peak }], colors[index]]);
}

function landmark(story) {
  const { x, y, id, radius } = story;
  const completeHouse = (...args) => { const model = house(...args); return [...model.faces,...model.details]; };
  const z = 0;
  let faces;
  switch (id) {
    case 'arenes': {
      const outer = roundShape(x, y, 25, 20, 14);
      const inner = roundShape(x, y, 19, 14, 14);
      faces = [...prism(outer, z, 12, null, ['#e6cbad', '#ccb49a', '#bd947b']),
        [inner, '#c2875f'], ...outer.map((point, index) => {
          const next = (index + 1) % outer.length;
          return [[point, outer[next], inner[next], inner[index]].map(vertex => ({ ...vertex, z: 12 })),
            index % 2 ? '#ecd0a9' : '#f6dfbd'];
        }), ...prism([...inner].reverse(), z, 12, null, ['#b57855', '#c9956e']),
        ...prism(rectangle(x - 6, y + 17, 12, 5), z, 10, '#c78461', ['#714437', '#9b4b41', '#9f5142'])];
      break;
    }
    case 'hydravion':
      faces = [
        ...completeHouse(x + 2, y - 17, 23, 17, 13, whiteStone, true),
        ...prism(rectangle(x - 19, y - 12, 6, 31), z, 6, '#fff0c8', amberWalls),
        ...prism(rectangle(x - 35, y - 2, 38, 7), 6, 8, '#ffd699', ['#dd925f', '#e7ac72']),
        ...prism(rectangle(x - 23, y - 13, 15, 5), 5, 7, '#f6cb89', amberWalls),
        ...prism(rectangle(x - 18, y - 14, 4, 4), 6, 15, '#d77550', ['#c25e4e', '#aa4d41']),
      ];
      break;
    case 'eglise':
      faces = [
        ...completeHouse(x - 18, y - 7, 27, 20, 14, whiteStone),
        ...prism(rectangle(x + 5, y - 7, 13, 13), z, 27, '#d9c9ac', ['#e6d4b3', '#a99580', '#cbbb9f']),
        ...towerRoof(x + 11.5, y - .5, 15, 27, 42, ['#778a95', '#466776', '#87a1ab', '#607b87']),
      ];
      break;
    case 'petrole': {
      const feet = rectangle(x - 12, y - 8, 24, 16);
      const head = rectangle(x - 3, y - 2, 6, 4, 29);
      faces = [
        ...prism(rectangle(x - 18, y - 13, 36, 25), z, 4, '#a28563', amberWalls),
        ...prism(head, 29, 32, '#ffe5aa', ['#b78a60', '#daaf75']),
        ...feet.flatMap((foot, index) => {
          const top = head[index];
          return [[[
            foot, { ...foot, x: foot.x + 1.8 }, { ...top, x: top.x + 1.8 }, top,
          ], '#ceab7e'], [[
            top, { ...top, y: top.y + 1.8 }, { ...foot, y: foot.y + 1.8 }, foot,
          ], '#e1b27c']];
        }),
        ...prism(rectangle(x - 7, y - 5, 14, 10), 15, 17, null, ['#af8d65', '#c7a479']),
      ];
      break;
    }
    case 'plage':
      faces = [
        ...prism(roundShape(x, y, 16, 13, 10), z, 3, '#e8d8a4', ['#998963', '#b0a17c']),
        ...prism(rectangle(x - 2, y - 2, 4, 4), z, 12, '#e9ece1', ['#b7cad0', '#ddddc6']),
        ...prism(rectangle(x - 9, y - 2, 14, 5), 10, 15, '#83c5cc', ['#629499', '#52888d']),
        ...prism(rectangle(x - 17, y + 9, 24, 4), z, 4, '#f5d3a1', amberWalls),
      ];
      break;
    case 'orme':
      faces = [
        ...completeHouse(x - 16, y - 9, 25, 16, 12, plaster, true),
        ...pine(x + 12, y - 4, 10, 24).faces,
      ];
      break;
    default:
      faces = completeHouse(x - 12, y - 8, 24, 16, id === 'germinal' ? 18 : 10, plaster, true);
  }
  return { center: story, faces, shadow: rectangle(x - radius * .8, y - 3, radius * 1.8, radius * .72), clearance: radius };
}

function districtFurniture() {
  return districtSpaces.map(space => {
    const { x, y, width: w, depth: d, kind } = space;
    const faces = [];
    const bench = (bx, by, turn = 0) => {
      const pieces = [
        ...prism(rectangle(-3.5, -.8, 7, 1.6), 1.3, 1.75, '#b48f61', ['#6c6851']),
        ...prism(rectangle(-3.5, -.95, 7, .35), 1.3, 3, '#c6a575', ['#887256']),
        ...[-2.5, 2.5].flatMap(dx => prism(rectangle(dx - .25, -.65, .5, 1.3), .05, 1.35, '#4e6458', ['#425449'])),
      ];
      for (const [points, color, finish] of pieces) faces.push([points.map(p => ({
        x: bx + p.x * Math.cos(turn) - p.y * Math.sin(turn),
        y: by + p.x * Math.sin(turn) + p.y * Math.cos(turn), z: p.z,
      })), color, finish]);
    };
    const mast = (mx, my, top) => faces.push(...prism(rectangle(mx - .15, my - .15, .3, .3), 0, top, '#e8e0cc', ['#a39a86']).map(face => [...face, 'wood']));
    const flags = (a, b) => { const line = bunting(sceneEvent, a, b); if (!line.length) return; mast(a.x, a.y, a.z + .2); mast(b.x, b.y, b.z + .2); faces.push(...line); };
    if (kind === 'promenade') {
      flags({ x: x + 5.2, y: y - 26, z: 10.6 }, { x: x + 5.2, y: y + 26, z: 10.6 });
      faces.push(...prism(rectangle(x - w / 2, y - d / 2, w, d), .02, .25, '#b89d75', ['#8c7557']));
      for (const dy of [-18, 0, 18]) {
        bench(x - 3.8, y + dy, Math.PI / 2);
        const ux = x + 5.2, uy = y + dy;
        faces.push(...prism(rectangle(ux - .16, uy - .16, .32, .32), .25, 7.8, '#dacaa2', ['#9b8a68']));
        const ring = roundShape(ux, uy, 4.4, 4.4, 8);
        ring.forEach((point, i) => faces.push([[{ ...point, z: 7 }, { ...ring[(i + 1) % ring.length], z: 7 },
          { x: ux, y: uy, z: 8.5 }], i % 2 ? '#f2e7cb' : '#5d9ba4']));
      }
    } else if (kind === 'market') {
      flags({ x: x - 17, y: y - 14, z: 9 }, { x: x + 17, y: y + 14, z: 9 });
      flags({ x: x - 17, y: y + 14, z: 9 }, { x: x + 17, y: y - 14, z: 9 });
      for (const [dx, dy, shade] of [[-10, -8, '#b8694d'], [9, -8, '#6d8862'], [0, 8, '#bd925b']]) {
        const sx = x + dx, sy = y + dy;
        faces.push(...prism(rectangle(sx - 5.5, sy - 2.6, 11, 5.2), .2, 2.7, '#c5a276', ['#856b4b', '#a88d65']));
        for (const fx of [-4.6, 4.6]) faces.push(...prism(rectangle(sx + fx - .18, sy - 2.4, .36, 4.8), 0, 6.3, '#9e8058', ['#796548']));
        for (let i = 0; i < 6; i++) faces.push([rectangle(sx - 6 + i * 2, sy - 3.5, 2, 7, 6.35), i % 2 ? '#f3e5c7' : shade]);
        for (const fx of [-3.6, 0, 3.6]) {
          faces.push(...prism(rectangle(sx + fx - 1.2, sy - 1.4, 2.4, 2.8), 2.7, 3.8,
            fx < 0 ? '#a4a55c' : fx > 0 ? '#c49055' : '#bd6b47', ['#8e7753']));
        }
      }
    } else {
      const basin = roundShape(x, y, 4.6, 4.6, 12);
      faces.push(...prism(basin, .1, 1.6, '#90bdba', ['#b2b5a2', '#8e9b90']));
      faces.push(...prism(roundShape(x, y, 1.2, 1.2, 8), 1.6, 4, '#d7d2b7', ['#a4b09f']));
      for (const turn of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        bench(x + Math.cos(turn) * 11, y + Math.sin(turn) * 11, turn + Math.PI / 2);
      }
      for (const [dx, dy] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) {
        if (sceneEvent === 'christmas' || sceneEvent === 'newyear') { faces.push(...decoratedFir(x + dx, y + dy, 15)); continue; }
        const tree = pine(x + dx, y + dy, 3.7, 15);
        faces.push(...tree.faces);
      }
    }
    return { center: { x, y }, faces, clearance: space.radius,
      shadow: rectangle(x - w / 2 + 2, y - d / 2 + 3, w, d) };
  });
}

function segmentDistance(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t);
}

let cachedScenery;
export function createScenery() {
  if (cachedScenery) return cachedScenery;
  const random = mapRandom();
  const streets = getRoads();
  const objects = [...storyLandmarks.map(landmark), ...districtFurniture()];
  const landmarks = [...restaurants, ...destinations, home];
  const clear = (point, space) => streets.every(road => road.every((end, index) =>
    index === 0 || segmentDistance(point, road[index - 1], end) > space + 8))
    && landmarks.every(place => Math.hypot(point.x - place.x, point.y - place.y) > space + 12)
    && objects.every(object => Math.hypot(object.center.x - point.x, object.center.y - point.y) > space + (object.clearance ?? 10));

  const facades = new Map();
  const turnTo = (position, target) => Math.atan2(target.y - position.y, target.x - position.x) - Math.PI / 2;
  const markFront = (place, building, height) => {
    facades.set(place, { ...building.doorstep, height, turn: turnTo(building.doorstep, place) });
    building.clearance = height > 8 ? 14 : 10;
    building.access = place;
    objects.push(building);
  };
  function findLot(place, size, build, streetFacing = false) {
    const directions = [9, 10, 8, 11, 7, 0, 6, 1, 5, 2, 4, 3];
    const setbacks = [21, 26, 32, 39, 46];
    const candidates = setbacks.flatMap(setback => directions.map(direction => {
      const theta = direction * Math.PI / 6;
      return { theta, setback, score: setback + (streetFacing ? Math.sin(theta) * 14 : 0) };
    })).sort((a, b) => a.score - b.score);
    for (const { theta, setback } of candidates) {
      const position = { x: place.x + Math.cos(theta) * setback, y: place.y + Math.sin(theta) * setback };
      if (position.x > width - 8 || !clear(position, size)) continue;
      return build(position, turnTo(position, place));
    }
    return null;
  }
  for (const [index, place] of restaurants.entries()) {
    const size = place.bonus ? 27 : 23;
    const tall = place.bonus ? 15 : 12.5;
    const building = findLot(place, 9, (position, turn) =>
      house(position.x - size / 2, position.y - 7, size, 14, tall, shopColors[index % shopColors.length],
        true, turn, storefrontSigns[index]), true);
    if (building) markFront(place, building, tall);
  }
  for (const [index, destination] of destinations.entries()) {
    const building = findLot(destination, 7, (position, turn) =>
      house(position.x - 8, position.y - 6, 16, 12, 9 + index % 3, houseColors[index % houseColors.length], false, turn));
    if (building) markFront(destination, building, 6);
  }

  // Front gardens follow the same street frontage in both map views.
  for (const road of streets) {
    for (let at = 2; at < road.length - 1; at += 3) {
      const point = road[at];
      const before = road[at - 1];
      const after = road[at + 1];
      const length = Math.hypot(after.x - before.x, after.y - before.y);
      const nx = -(after.y - before.y) / length;
      const ny = (after.x - before.x) / length;
      for (const side of [-1, 1]) {
        const setback = 22 + random() * 5;
        const position = { x: point.x + nx * side * setback, y: point.y + ny * side * setback };
        if (!districts.some(([x, y, w, d]) => position.x > x && position.x < x + w && position.y > y && position.y < y + d)) continue;
        const style = districtStyle(position);
        const buildingWidth = (style === 'bourg' ? 16 : 13) + random() * 6;
        const buildingDepth = (style === 'bourg' ? 11 : 10) + random() * 4;
        const clearance = Math.hypot(buildingWidth, buildingDepth) / 2;
        if (random() < .12 || !clear(position, clearance)) continue;
        const colors = style === 'coast' ? ['#f0e5cb', '#e4dbc4', '#d2c5ad', '#bd8b69', '#9d725a']
          : style === 'parentis' ? ['#f0debf', '#dfc9aa', '#c4aa8d', '#a4634a', '#8f5542']
          : houseColors[Math.floor(random() * houseColors.length)];
        const tall = style === 'bourg' ? 12 + random() * 7 : style === 'coast' ? 7 + random() * 4 : 9 + random() * 5;
        const building = house(position.x - buildingWidth / 2, position.y - buildingDepth / 2,
          buildingWidth, buildingDepth, tall, colors, false, turnTo(position, point));
        building.clearance = clearance;
        objects.push(building);
      }
    }
  }

  for (const [x, y, w, d, count] of woods) {
    for (let i = 0; i < count; i += 1) {
      const point = { x: x + random() * w, y: y + random() * d };
      if (!clear(point, 2)) continue;
      const tree = pine(point.x, point.y, 4.5 + random() * 4.5, 16 + random() * 16);
      tree.clearance = 4;
      objects.push(tree);
    }
  }

  // Fill a few vacant lots after the original scenery so its existing positions stay stable.
  let addedHouses=0, addedPines=0;
  for(const road of streets){
    for(let at=1;at<road.length-1;at+=3){
      const point=road[at], before=road[at-1], after=road[at+1];
      const length=Math.hypot(after.x-before.x,after.y-before.y);
      const nx=-(after.y-before.y)/length,ny=(after.x-before.x)/length;
      for(const side of [-1,1]){
        const position={x:point.x+nx*side*33,y:point.y+ny*side*33};
        if(addedHouses>=14||!districts.some(([x,y,w,d])=>position.x>x&&position.x<x+w&&position.y>y&&position.y<y+d)||!clear(position,8))continue;
        const building=house(position.x-6,position.y-4.5,12,9,8.5+addedHouses%3,houseColors[addedHouses%houseColors.length],false,turnTo(position,point));
        building.clearance=8;objects.push(building);addedHouses++;
      }
    }
  }
  for(const road of streets){
    for(let at=2;at<road.length-1;at+=5){
      const point=road[at],before=road[at-1],after=road[at+1];
      const length=Math.hypot(after.x-before.x,after.y-before.y);
      for(const side of [-1,1]){
        const position={x:point.x-(after.y-before.y)/length*side*16,y:point.y+(after.x-before.x)/length*side*16};
        if(addedPines>=24||position.x<145||position.x>905||position.y<35||position.y>550||!clear(position,2))continue;
        const tree=pine(position.x,position.y,3.8+addedPines%3*.45,14+addedPines%4*1.6);
        tree.clearance=4;objects.push(tree);addedPines++;
      }
    }
  }
  objects.push(...createCoastalRelief(clear,height));
  objects.push(...beachDressing(clear, height));
  return cachedScenery = { objects, facades };
}

export function pedestrianFaces(slot) {
  const jackets = ['#966458', '#56685a', '#c6a282', '#576e7d', '#9d8e76', '#715a55'];
  const skin = ['#c18d70', '#905d46', '#d3a484'][slot % 3];
  const coat = jackets[slot % jackets.length];
  return [
    ...prism(rectangle(-.91, -.68, .68, 1.22), .08, 2.7, '#313943', ['#394351']),
    ...prism(rectangle(.2, -.52, .69, 1.16), .08, 2.7, '#333941', ['#434b53']),
    ...prism(roundShape(0, 0, 1.07, .67, 7), 2.35, 4.35, coat, [coat]),
    ...prism(roundShape(-1.16, .04, .37, .42, 5), 2.67, 4.08, coat, [coat]),
    ...prism(roundShape(1.16, .04, .37, .42, 5), 2.67, 4.08, coat, [coat]),
    ...prism(roundShape(0, .06, .54, .49, 8), 4.38, 5.45, '#594736', [skin]),
    ...prism(roundShape(0, -.09, .55, .47, 8), 5.28, 5.59, '#4c3c32', ['#584337']),
  ];
}

function drawGround(context, project, scenery) {
  const origin = project({ x: 0, y: 0 });
  const axisX = project({ x: 1, y: 0 });
  const axisY = project({ x: 0, y: 1 });
  context.save();
  context.transform(axisX.x - origin.x, axisX.y - origin.y, axisY.x - origin.x, axisY.y - origin.y, origin.x, origin.y);
  drawTerrain(context, terrainBounds);
  drawNeighborhoodGround(context);
  drawGardenGround(context, scenery);
  drawStreets(context);
  context.restore();
}

export function makeMap3D(project, sunset = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const { objects: scenery } = createScenery();
  drawGround(context, project, scenery);
  for (const object of scenery) if(object.planShadow!==false)outline(context, object.shadow.map(point => project(point)), '#122e2d50');
  scenery.sort((a, b) => project(a.center).depth - project(b.center).depth);
  for (const object of scenery) {
    const surfaces = [...object.faces, ...(object.details ?? [])];
    const faces = sunset ? surfaces.map(([shape, color]) =>
      [shape, color === '#ffe6aacc' ? '#ffe9a3' : color]) : surfaces;
    drawFaces(context, project, faces);
  }

  if (sunset) {
    context.save();
    context.globalCompositeOperation = 'screen';
    const glow = context.createRadialGradient(120, 115, 20, 120, 115, 650);
    glow.addColorStop(0, '#ee91536b');
    glow.addColorStop(1, '#e2654700');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
    context.restore();
  }

  return canvas;
}

export function drawCar3D(context, project, point, color, badge, moving, premium = false, dusk = false, trunk = 0) {
  const angle = (point.angle ?? 0) * Math.PI / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const size = 1.34 * .84;
  const transform = ({ x, y, z }) => project({
    x: point.x + size * (x * cosine - y * sine),
    y: point.y + size * (x * sine + y * cosine),
    z: z * size,
  });
  if (moving) {
    const groundPosition = project(point);
    context.beginPath();
    context.ellipse(groundPosition.x, groundPosition.y, 28, 15, 0, 0, Math.PI * 2);
    context.strokeStyle = '#ffe8a4bd';
    context.lineWidth = 2;
    context.stroke();
  }
  if (dusk && moving) {
    const beam = [{ x: 15, y: -7, z: 0 }, { x: 41, y: -13, z: 0 },
      { x: 41, y: 13, z: 0 }, { x: 15, y: 7, z: 0 }];
    outline(context, beam.map(transform), '#ffde9b52');
  }
  outline(context, rectangle(-19, -8, 43, 22).map(vertex => transform(vertex)), '#0a151ad9');
  drawFaces(context, transform, carFaces(color, premium,trunk));
  if (badge) {
    const roof = transform({ x: -5, y: 0, z: 19.2 });
    context.beginPath();
    context.arc(roof.x, roof.y, 5.4, 0, Math.PI * 2);
    context.fillStyle = badge.color;
    context.fill();
    context.fillStyle = '#fff';
    context.font = '800 8px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(badge.symbol, roof.x, roof.y + .25);
  }
}
