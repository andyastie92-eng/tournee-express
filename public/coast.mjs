const waterStops = [
  [0, '#a7c4b4'], [5, '#8fbbb0'], [14, '#64a9a5'], [27, '#438f96'],
  [49, '#2d7488'], [78, '#245e76'], [112, '#20536c'],
];

const sandStops = [
  [0, '#b6a084'], [.12, '#c7b394'], [.32, '#decaab'], [.55, '#ead7b4'],
  [.76, '#dcc69e'], [.91, '#c3b38c'], [1, '#99976f'],
];

function coastline(bounds, height) {
  const northern = [140, 0];
  const points = [];
  function cubic([ax, ay], [bx, by], [cx, cy], [dx, dy]) {
    const steps = Math.max(12, Math.ceil((dy - ay) / 6));
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      const u = 1 - t;
      const y = ay * u ** 3 + 3 * by * u ** 2 * t + 3 * cy * u * t ** 2 + dy * t ** 3;
      const x = ax * u ** 3 + 3 * bx * u ** 2 * t + 3 * cx * u * t ** 2 + dx * t ** 3;
      points.push(shorePoint(x, y));
    }
  }
  if (bounds.top < 0) cubic([113, bounds.top], [128, bounds.top * .66], [139, bounds.top * .30], northern);
  cubic(northern, [146, 95], [91, 126], [104, 213]);
  cubic([104, 213], [111, 283], [138, 351], [95, 417]);
  cubic([95, 417], [70, 471], [93, 507], [61, height]);
  if (bounds.bottom > height) cubic([61, height], [54, height + 37], [42, bounds.bottom - 38], [46, bounds.bottom]);
  points.push(shorePoint(bounds.bottom > height ? 46 : 61, bounds.bottom));
  return points;
}

function shorePoint(x, y) {
  const openBeach = Math.exp(-(((y - 212) / 152) ** 2));
  const southernBeach = Math.exp(-(((y - 414) / 78) ** 2));
  const curve = Math.sin(y * .055) * 1.05 + Math.sin(y * .117) * .43;
  return { x: x - 7 - openBeach * 7 - southernBeach * 3 + curve, y,
    beach: 41 + openBeach * 15 + southernBeach * 10 };
}

function shoreAt(points, y) {
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) {
    const middle = (high + low) >> 1;
    if (points[middle].y <= y) low = middle;
    else high = middle;
  }
  const a = points[low];
  const b = points[high];
  const t = (y - a.y) / (b.y - a.y);
  return { x: a.x + (b.x - a.x) * t, beach: a.beach + (b.beach - a.beach) * t };
}

function oceanPath(points, bounds) {
  const path = new Path2D();
  path.moveTo(bounds.left, bounds.top);
  for (const point of points) path.lineTo(point.x, point.y);
  path.lineTo(bounds.left, bounds.bottom);
  path.closePath();
  return path;
}

function band(context, points, inner, outer, fill) {
  context.beginPath();
  context.moveTo(points[0].x + inner(points[0]), points[0].y);
  for (const point of points.slice(1)) context.lineTo(point.x + inner(point), point.y);
  for (let i = points.length - 1; i >= 0; i -= 1) {
    const point = points[i];
    context.lineTo(point.x + outer(point), point.y);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
}

function colorRamp(stops) {
  const table = new Uint8ClampedArray(256 * 3);
  const limits = stops.map(([value, shade]) => [value, [1, 3, 5].map(i => Number.parseInt(shade.slice(i, i + 2), 16))]);
  const cap = limits.at(-1)[0];
  let index = 1;
  for (let i = 0; i < 256; i += 1) {
    const value = i / 255 * cap;
    while (value > limits[index][0]) index += 1;
    const [start, first] = limits[index - 1];
    const [end, second] = limits[index];
    const part = (value - start) / (end - start);
    for (let channel = 0; channel < 3; channel += 1) table[i * 3 + channel] =
      first[channel] + (second[channel] - first[channel]) * part;
  }
  return table;
}

const sandColors = colorRamp(sandStops);
const waterColors = colorRamp(waterStops);
const shelfDepth = waterStops.at(-1)[0];

function drawBeachTexture(context, points, bounds) {
  const bank = document.createElement('canvas');
  const left = Math.max(bounds.left, Math.floor(Math.min(...points.map(point => point.x)) - shelfDepth));
  const right = Math.min(bounds.right, Math.ceil(Math.max(...points.map(point => point.x + point.beach))));
  bank.width = right - left;
  bank.height = bounds.bottom - bounds.top;
  const layer = bank.getContext('2d');
  const image = layer.createImageData(bank.width, bank.height);
  for (let row = 0; row < bank.height; row += 1) {
    const y = bounds.top + row + .5;
    const shore = shoreAt(points, y);
    const min = Math.max(0, Math.floor(shore.x - shelfDepth - left));
    const max = Math.min(bank.width, Math.ceil(shore.x + shore.beach - left));
    const ridge = Math.sin(y * .048) * .038 + Math.sin(y * .083) * .019;
    for (let column = min; column < max; column += 1) {
      const delta = left + column + .5 - shore.x;
      const fraction = delta / shore.beach;
      const dry = Math.max(0, Math.min(1, fraction + ridge * Math.max(0, fraction)));
      const depth = Math.max(0, Math.min(1, -delta / shelfDepth));
      const sandIndex = Math.round(dry * 255) * 3;
      const waterIndex = Math.round(depth * 255) * 3;
      const wet = Math.max(0, Math.min(1, (1.15 - delta) / 2.3));
      const edge = delta >= 0 ? (1 - fraction) * 10 : (1 - depth) * 7;
      const output = (row * bank.width + column) * 4;
      for (let channel = 0; channel < 3; channel += 1) image.data[output + channel] =
        sandColors[sandIndex + channel] * (1 - wet) + waterColors[waterIndex + channel] * wet;
      image.data[output + 3] = Math.round(255 * Math.max(0, Math.min(1, edge)));
    }
  }
  layer.putImageData(image, 0, 0);
  context.drawImage(bank, left, bounds.top);
}

function drawSand(context, points, random, detailed) {
  const grains = detailed ? 4100 : 970;
  const top = points[0].y;
  const height = points.at(-1).y - top;
  for (let i = 0; i < grains; i += 1) {
    const y = top + random() * height;
    const shore = shoreAt(points, y);
    const depth = .08 + random() * .89;
    const x = shore.x + depth * shore.beach;
    const size = .2 + random() ** 2 * 1.06;
    context.fillStyle = i % 4 === 0 ? '#8f78593a' : '#fff1c93e';
    context.fillRect(x, y, size, size * .62);
  }
  for(let i=0;i<(detailed?180:60);i++){
    const y=top+random()*height,shore=shoreAt(points,y),x=shore.x+shore.beach*(.82+random()*.17);
    context.strokeStyle=i%2?'#82835c8a':'#a2a176ab';context.lineWidth=.36;
    for(let stem=0;stem<3;stem++){
      context.beginPath();context.moveTo(x,y);context.quadraticCurveTo(x+(stem-1)*.45,y-.9,x+(stem-1)*.85,y-1.6-random());context.stroke();
    }
  }
  context.lineCap = 'round';
  for (let y = top + 11; y < points.at(-1).y - 14; y += 12 + random() * 9) {
    const shore = shoreAt(points, y);
    const x = shore.x + (.43 + random() * .44) * shore.beach;
    const length = 3.2 + random() * 9;
    context.beginPath();
    context.moveTo(x - length * .55, y + 2);
    context.quadraticCurveTo(x, y - length * .4, x + length * .45, y - .6);
    context.strokeStyle = '#a68c6042';
    context.lineWidth = .52 + random() * .5;
    context.stroke();
    if (!detailed || random() < .35) continue;
    const base = shore.x + shore.beach * (.81 + random() * .15);
    context.beginPath();
    for (let n = 0; n < 5; n += 1) {
      context.moveTo(base + n * .34, y + .9);
      context.quadraticCurveTo(base + n * .3, y - 1, base + (n - 2) * .73, y - 1.3 - random() * 2.2);
    }
    context.strokeStyle = '#777b5296';
    context.lineWidth = .52;
    context.stroke();
  }
}

function brokenSurf(context, points, random, depth, alpha, gap) {
  const top = points[0].y;
  const bottom = points.at(-1).y;
  let start = top - 10 + random() * 24;
  while (start < bottom - 10) {
    const length = Math.min(31 + random() * 68, bottom - start);
    const offset = random() * 4.3;
    const fade = context.createLinearGradient(0, start, 0, start + length);
    fade.addColorStop(0, '#e3f3df00');
    fade.addColorStop(.32, 'rgba(231,246,226,' + alpha + ')');
    fade.addColorStop(.68, 'rgba(237,249,232,' + alpha * .82 + ')');
    fade.addColorStop(1, '#e3f3df00');
    context.beginPath();
    let drew = false;
    for (let y = Math.max(top, start); y <= start + length; y += 2.7) {
      const shore = shoreAt(points, y);
      const crest = shore.x - depth - offset + Math.sin(y * .074 + offset) * 1.8 + Math.sin(y * .21) * .48;
      if (drew) context.lineTo(crest, y);
      else context.moveTo(crest, y);
      drew = true;
    }
    context.strokeStyle = fade;
    context.lineWidth = .65 + random() * (depth < 8 ? 1.3 : .65);
    context.stroke();
    start += length + random() * gap + 3;
  }
}

function lakePaths(bounds, height, offset = 0) {
  const upper = new Path2D();
  upper.moveTo(357, offset);
  upper.bezierCurveTo(356, 58 + offset, 395, 96 + offset, 447, 85 + offset);
  upper.bezierCurveTo(488, 77 + offset, 496, 124 + offset, 552, 114 + offset);
  upper.bezierCurveTo(608, 101 + offset, 628, 126 + offset, 680, 98 + offset);
  upper.bezierCurveTo(741, 79 + offset, 810, 97 + offset, 832, offset);
  if (bounds.top < 0) {
    upper.bezierCurveTo(842, bounds.top * .33 + offset, 831, bounds.top * .67 + offset, 786, bounds.top + offset);
    upper.lineTo(430, bounds.top + offset);
    upper.bezierCurveTo(403, bounds.top * .62 + offset, 371, bounds.top * .29 + offset, 357, offset);
  }
  upper.closePath();
  const lower = new Path2D();
  lower.moveTo(273, height - offset);
  lower.bezierCurveTo(280, 526 - offset, 307, 473 - offset, 352, 478 - offset);
  lower.bezierCurveTo(427, 487 - offset, 431, 443 - offset, 483, 461 - offset);
  lower.bezierCurveTo(540, 481 - offset, 540, 447 - offset, 588, 460 - offset);
  lower.bezierCurveTo(643, 475 - offset, 658, 494 - offset, 705, 504 - offset);
  lower.bezierCurveTo(741, 519 - offset, 748, 539 - offset, 751, height - offset);
  if (bounds.bottom > height) {
    lower.bezierCurveTo(760, height + 64 - offset, 724, bounds.bottom - 44 - offset, 702, bounds.bottom - offset);
    lower.lineTo(300, bounds.bottom - offset);
    lower.bezierCurveTo(278, bounds.bottom - 54 - offset, 266, height + 42 - offset, 273, height - offset);
  }
  lower.closePath();
  upper.addPath(lower);
  return upper;
}

function waterGlints(context, bounds, xStart, xEnd, random, count, ocean) {
  for (let i = 0; i < count; i += 1) {
    const x = xStart + random() * (xEnd - xStart);
    const y = bounds.top + random() * (bounds.bottom - bounds.top);
    const length = 2 + random() ** 1.5 * (ocean ? 25 : 17);
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + length * .46, y - length * .09, x + length, y - length * .02);
    context.strokeStyle = i % 5 === 0 ? '#d5e9d042' : i % 3 === 0 ? '#9bd1d129' : '#142f4727';
    context.lineWidth = .3 + random() * (ocean ? .68 : .49);
    context.stroke();
  }
}

export function drawCoast(context, bounds, height, random, detailed) {
  const points = coastline(bounds, height);
  const ocean = oceanPath(points, bounds);
  context.save();
  const sea = context.createLinearGradient(-430, 0, 0, 0);
  sea.addColorStop(0, '#142e46');
  sea.addColorStop(1, '#20536c');
  context.fillStyle = sea;
  context.fill(ocean);
  drawBeachTexture(context, points, bounds);
  drawSand(context, points, random, detailed);
  context.save();
  context.clip(ocean);
  context.lineCap = 'round';
  waterGlints(context, bounds, Math.max(-240, bounds.left), 150, random, detailed ? 760 : 230, true);
  for (const [depth, alpha, gap] of [[1.9, .85, 18], [7.4, .56, 29], [16, .29, 57], [28, .18, 79], [43, .1, 106]]) {
    brokenSurf(context, points, random, depth, alpha, gap);
  }
  context.restore();

  for (const [offset, shade] of [[10, '#92906b'], [7.5, '#b2a57a'], [4.2, '#8a9f82'], [2.1, '#689e92']]) {
    context.fillStyle = shade;
    context.fill(lakePaths(bounds, height, offset));
  }
  const lakes = lakePaths(bounds, height);
  const water = context.createLinearGradient(290, 480, 790, 65);
  water.addColorStop(0, '#28687c');
  water.addColorStop(.53, '#24536c');
  water.addColorStop(1, '#377e8c');
  context.fillStyle = water;
  context.fill(lakes);
  context.save();
  context.clip(lakes);
  context.strokeStyle = '#86c1b155';
  context.lineWidth = 4.2;
  context.stroke(lakes);
  context.lineWidth = 1.1;
  context.strokeStyle = '#a6d1bc66';
  context.stroke(lakes);
  waterGlints(context, bounds, 250, 836, random, detailed ? 970 : 270, false);
  context.restore();
  context.restore();
}

export function drawWaterMask(context, bounds, height) {
  const points = coastline(bounds, height);
  const ocean = oceanPath(points, bounds);
  context.fillStyle = '#000';
  context.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  context.fillStyle = '#ff0000';
  context.fill(ocean);
  for (const [from, to, ink] of [[49, 21, '#ff0047'], [21, 9, '#ff0085'], [9, 0, '#ff00ce']]) {
    band(context, points, () => -from, () => -to, ink);
  }
  const lakes = lakePaths(bounds, height);
  context.fillStyle = '#00ff00';
  context.fill(lakes);
  context.save();
  context.clip(lakes);
  context.strokeStyle = '#00ff5e';
  context.lineWidth = 14;
  context.stroke(lakes);
  context.restore();
}

export function dunePositions(height){
 const points=coastline({top:0,bottom:height,left:-200,right:1100},height);
 return Array.from({length:17},(_,i)=>{const y=24+i*(height-48)/16,p=shoreAt(points,y);return{x:p.x+p.beach*.73,y};});
}

// Points de la plage entre l'eau et les dunes, du nord au sud (décor de plage).
export function beachSpots(height, count = 34) {
  const points = coastline({ top: 0, bottom: height, left: -200, right: 1100 }, height);
  return Array.from({ length: count }, (_, i) => {
    const y = 18 + i * (height - 36) / (count - 1), p = shoreAt(points, y);
    return { x: p.x, y, beach: p.beach };
  });
}
