// Shared ground and buildings keep the overview and the street scene aligned.
export const mapDistricts = [
  { x: 199, y: 353, name: 'Biscarrosse', area: 'Plage', tone: 'coast' },
  { x: 541, y: 212, name: 'Biscarrosse', area: 'Lac', tone: 'lake' },
  { x: 575, y: 467, name: 'Biscarrosse', area: 'Bourg', tone: 'town' },
  { x: 821, y: 550, name: 'Parentis', area: 'en-Born', tone: 'town' },
];

export const mapWaters = [
  { x: 43, y: 390, name: 'Océan Atlantique', ocean: true },
  { x: 590, y: 58, name: 'Lac de Cazaux–Sanguinet' },
  { x: 508, y: 526, name: 'Lac de Parentis–Biscarrosse' },
];

export const districtSpaces = [
  { x: 158, y: 254, width: 18, depth: 52, kind: 'promenade', radius: 30 },
  { x: 650, y: 307, width: 40, depth: 34, kind: 'market', radius: 27 },
  { x: 798, y: 487, width: 32, depth: 32, kind: 'square', radius: 24 },
];

export function districtStyle(point) {
  return point.x < 330 ? 'coast' : point.x > 750 ? 'parentis' : 'bourg';
}

const urbanAreas = [
  [[174, 103], [255, 93], [294, 154], [317, 255], [259, 324], [170, 313], [162, 222]],
  [[246, 28], [294, 26], [330, 81], [315, 139], [258, 122]],
  [[149, 404], [226, 401], [284, 457], [268, 499], [166, 492]],
  [[445, 117], [521, 124], [597, 139], [685, 128], [700, 186], [609, 211], [460, 188]],
  [[473, 251], [563, 232], [659, 244], [749, 251], [747, 348], [707, 423], [591, 441], [472, 401]],
  [[377, 387], [445, 377], [479, 408], [463, 446], [391, 449]],
  [[754, 117], [844, 106], [903, 122], [902, 271], [815, 285], [750, 235]],
  [[767, 351], [839, 328], [911, 349], [918, 505], [869, 551], [776, 527], [752, 437]],
];

function polygon(context, points, fill, stroke, width = 1) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) context.lineTo(point.x, point.y);
  context.closePath();
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.lineWidth = width; context.stroke(); }
}

export function drawNeighborhoodGround(context) {
  context.save();
  for (const [index, vertices] of urbanAreas.entries()) {
    const points = vertices.map(([x, y]) => ({ x, y }));
    const center = points.reduce((p, point) => ({ x: p.x + point.x / points.length, y: p.y + point.y / points.length }), { x: 0, y: 0 });
    const wash = context.createRadialGradient(center.x, center.y, 12, center.x, center.y, 151);
    wash.addColorStop(0, center.x < 330 ? '#a59f7f9e' : center.x > 750 ? '#92957ab0' : center.y < 235 ? '#778d769c' : '#a1a48aad');
    wash.addColorStop(1, '#7b8b6a00');
    polygon(context, points, wash);
  }
  for (const space of districtSpaces) {
    const { x, y, width: w, depth: d, kind } = space;
    context.fillStyle = kind === 'promenade' ? '#b49a70' : kind === 'market' ? '#b9ae96' : '#aaa992';
    context.strokeStyle = kind === 'promenade' ? '#e2c99a' : '#d7ccb2';
    context.lineWidth = 1.5;
    context.beginPath(); context.roundRect(x - w / 2, y - d / 2, w, d, 4); context.fill(); context.stroke();
    context.strokeStyle = kind === 'promenade' ? '#806a4d66' : '#797f6859';
    context.lineWidth = .4;
    for (let at = -d / 2 + 3; at < d / 2; at += kind === 'promenade' ? 2 : 5) {
      context.beginPath(); context.moveTo(x - w / 2 + 1, y + at); context.lineTo(x + w / 2 - 1, y + at); context.stroke();
    }
  }
  // Small planted squares and paths give the centers recognizable open spaces.
  for (const [x, y, w, h, turn] of [[634, 320, 27, 20, -.24], [790, 455, 25, 31, .1], [230, 173, 22, 30, -.13]]) {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.fillStyle = '#657b55';
    context.strokeStyle = '#a5ac8570';
    context.lineWidth = 1.2;
    context.beginPath();
    context.roundRect(-w / 2, -h / 2, w, h, 5);
    context.fill();
    context.stroke();
    context.strokeStyle = '#b7ac8b';
    context.lineWidth = 1.6;
    context.beginPath();
    context.moveTo(-w / 2 + 3, h / 2 - 3);
    context.quadraticCurveTo(2, 2, w / 2 - 3, -h / 2 + 3);
    context.stroke();
    context.fillStyle = '#d0bda0';
    context.fillRect(-w / 2 + 3, -h / 2 + 4, 4.5, 1.3);
    context.fillRect(w / 2 - 7, h / 2 - 5, 4.5, 1.3);
    context.restore();
  }
  context.restore();
}

export function drawGardenGround(context, objects) {
  context.save();
  for (const [index, object] of objects.entries()) {
    const { center, footprint, doorstep } = object;
    if (object.canopy) {
      const r=object.canopy.radius*.62;
      context.fillStyle='#8c79501c';context.beginPath();context.ellipse(center.x,center.y,r,r*.75,0,0,Math.PI*2);context.fill();
    }
    if (!footprint || !doorstep) continue;
    const plot = footprint.map(point => ({
      x: center.x + (point.x - center.x) * 1.46,
      y: center.y + (point.y - center.y) * 1.75,
    }));
    const lawn=center.x<330 ? '#9a9e77' : center.x>750 ? '#899675' : center.y<235 ? '#7c9272' : '#909b78';
    polygon(context, plot, index % 5 === 0 ? '#b1aa8d' : lawn, '#788367b0', .65);
    context.strokeStyle = '#c0b49b';
    context.lineWidth = 2.1;
    context.beginPath();
    context.moveTo(center.x, center.y);
    context.lineTo(doorstep.x, doorstep.y);
    context.stroke();
    if (object.access) {
      const gap = Math.hypot(object.access.x - doorstep.x, object.access.y - doorstep.y);
      if (gap > 8) {
        const ratio = Math.max(0, (gap - 7) / gap);
        context.lineWidth = 2.8;
        context.strokeStyle = '#b7ac95';
        context.beginPath(); context.moveTo(doorstep.x, doorstep.y);
        context.lineTo(doorstep.x + (object.access.x - doorstep.x) * ratio, doorstep.y + (object.access.y - doorstep.y) * ratio);
        context.stroke();
      }
    }
    const [a, b] = plot;
    context.strokeStyle = '#456447a3';
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.stroke();
  }
  context.restore();
}

export function drawPlanScenery(context, objects) {
  context.save();
  // Shadows are baked once; the moving route stays above this static layer.
  for (const object of objects) if(object.planShadow!==false)polygon(context, object.shadow, '#162d2534');
  for (const object of objects) {
    if (object.canopy) {
      const { x, y } = object.center;
      const radius = object.canopy.radius * (.85 + (Math.round(x+y)%5)*.025);
      const canopy = Array.from({ length: 12 }, (_, i) => {
        const angle = i * Math.PI / 6;
        const r = radius * (i % 2 ? .87 : 1.08);
        return { x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r };
      });
      const green = context.createRadialGradient(x - radius * .3, y - radius * .3, 0, x, y, radius);
      green.addColorStop(0, '#78916b');
      green.addColorStop(.58, '#5c7c53');
      green.addColorStop(1, '#3c6046');
      polygon(context, canopy, green, '#33553c70', .5);
      continue;
    }
    if (object.footprint) polygon(context, object.footprint, '#e5d5b7', '#ddd1b6', 1.5);
    const surfaces = object.faces.filter(([points]) => {
      const area = points.reduce((sum, a, i) => {
        const b = points[(i + 1) % points.length];
        return sum + a.x * b.y - a.y * b.x;
      }, 0);
      return Math.abs(area) > 1;
    }).sort(([a], [b]) => a.reduce((n, p) => n + (p.z ?? 0) / a.length, 0) - b.reduce((n, p) => n + (p.z ?? 0) / b.length, 0));
    for (const [points, fill] of surfaces) {
      if (fill) polygon(context, points, fill, '#6d534341', .45);
    }
  }
  context.restore();
}
