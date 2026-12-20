export const streetMaterials = {
  plaster: { id: 1, roughness: .94, metallic: 0, relief: .24 },
  tiles: { id: 2, roughness: .82, metallic: 0, relief: .48 },
  leaves: { id: 3, roughness: .9, metallic: 0, relief: .19 },
  wood: { id: 4, roughness: .76, metallic: 0, relief: .46 },
  stone: { id: 5, roughness: .9, metallic: 0, relief: .58 },
  glass: { id: 6, roughness: .16, metallic: 0, relief: 0 },
  'shop-glass': { id: 7, roughness: .24, metallic: 0, relief: 0 },
  metal: { id: 8, roughness: .37, metallic: .82, relief: .14 },
  'car-paint': { id: 9, roughness: .21, metallic: .34, relief: .025 },
  carbon: { id: 10, roughness: .45, metallic: .14, relief: .27 },
  rubber: { id: 11, roughness: .96, metallic: 0, relief: .24 },
  sand: { id: 15, roughness: .99, metallic: 0, relief: .1 },
  asphalt: { id: 14, roughness: .94, metallic: 0, relief: .16 },
};

const size = 128;
export const materialAtlasRows = 16;
const fraction = number => number - Math.floor(number);
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

function hash(x, y, seed) {
  let h = Math.imul(x + 137, 374761393) ^ Math.imul(y + 181, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// Wrapped lattice noise keeps repeated material samples continuous at their edges.
function noise(u, v, columns, rows, seed) {
  const x = u * columns;
  const y = v * rows;
  const column = Math.floor(x);
  const row = Math.floor(y);
  const sample = (i, j) => hash((i + columns) % columns, (j + rows) % rows, seed);
  const horizontal = ease(fraction(x));
  const vertical = ease(fraction(y));
  return mix(mix(sample(column, row), sample(column + 1, row), horizontal),
    mix(sample(column, row + 1), sample(column + 1, row + 1), horizontal), vertical);
}

function surfaceSample(name, u, v) {
  const grain = noise(u, v, 49, 49, 5);
  const clusters = noise(u, v, 9, 11, 2);
  if(name==='plaster'){
    return {height:.48+grain*.04+clusters*.012,
      tone:.49+(grain-.5)*.045+(clusters-.5)*.035,occlusion:.97};
  }
  if(name==='sand')return{height:.49+grain*.022,tone:.5+(grain-.5)*.045+(clusters-.5)*.025,occlusion:.99};
  if(name==='asphalt'){
    const pebbles=noise(u,v,61,61,19);
    return {height:.45+pebbles*.025+clusters*.008,tone:.47+(pebbles-.5)*.17+(clusters-.5)*.08,occlusion:.98};
  }
  if (name === 'tiles') {
    const courses = 7;
    const row = Math.floor(v * courses);
    const course = fraction(v * courses);
    const shift = row % 2 ? .5 : 0;
    const tile = fraction(u * 12 + shift);
    const barrel = Math.sin(tile * Math.PI);
    const edge = Math.min(1, Math.min(course, 1 - course) * 14);
    const patch = hash(Math.floor(u * 12 + shift) % 12, row, 27);
    return { height: .39 + .16 * barrel + .15 * edge + .035 * grain,
      tone: .5 + (patch - .5) * .33 + (clusters - .5) * .13, occlusion: .63 + edge * .31 };
  }
  if (name === 'wood') {
    const grainLine = noise(u, v, 48, 3, 9);
    const panel = Math.min(1, Math.abs(Math.sin(u * Math.PI * 6)) * 11);
    return { height: .42 + grainLine * .12 + panel * .1,
      tone: .42 + grainLine * .2 + clusters * .12, occlusion: .77 + panel * .2 };
  }
  if (name === 'carbon') {
    const satin = Math.sin((u + v) * Math.PI * 20) * Math.sin((u - v) * Math.PI * 20);
    return { height: .48 + satin * .055, tone: .5 + satin * .23, occlusion: .95 + satin * .033 };
  }
  if (name === 'rubber') {
    const tread = Math.min(1, Math.abs(Math.sin((u + v * 3) * Math.PI * 4)) * 2.6);
    return { height: .4 + tread * .15, tone: .38 + tread * .16, occlusion: .78 + tread * .18 };
  }
  if (name === 'glass' || name === 'shop-glass' || name === 'metal' || name === 'car-paint') {
    return { height: .49 + .03 * grain, tone: .46 + .08 * clusters, occlusion: 1 };
  }
  const pores = grain ** 2 * .28 + noise(u, v, 24, 25, 12) * .13;
  return { height: .36 + pores + clusters * .07, tone: .34 + grain * .21 + clusters * .16,
    occlusion: .8 + pores * .25 + clusters * .1 };
}

function pixel(name, x, y) {
  const u = (x + .5) / size;
  const v = (y + .5) / size;
  const edge = 1 / size;
  const sample = surfaceSample(name, u, v);
  const du = surfaceSample(name, fraction(u + edge), v).height -
    surfaceSample(name, fraction(u - edge), v).height;
  const dv = surfaceSample(name, u, fraction(v + edge)).height -
    surfaceSample(name, u, fraction(v - edge)).height;
  return { x: Math.max(-1, Math.min(1, -du * 3.2)), y: Math.max(-1, Math.min(1, -dv * 3.2)),
    tone: sample.tone, occlusion: sample.occlusion };
}

const surfacePixels = new Map();

function pixelsFor(name) {
  if (!surfacePixels.has(name)) {
    surfacePixels.set(name, Array.from({ length: size * size }, (_, i) => pixel(name, i % size, Math.floor(i / size))));
  }
  return surfacePixels.get(name);
}

export function makeFinishAtlas() {
  const atlas = document.createElement('canvas');
  atlas.width = size;
  atlas.height = size * materialAtlasRows;
  const context = atlas.getContext('2d');
  const image = context.createImageData(atlas.width, atlas.height);
  for (const [name, { id }] of Object.entries(streetMaterials)) {
    const beginning = (id - 1) * size * size * 4;
    for (const [index, sample] of pixelsFor(name).entries()) {
      const offset = beginning + index * 4;
      image.data[offset] = 128 + sample.x * 126;
      image.data[offset + 1] = 128 + sample.y * 126;
      image.data[offset + 2] = sample.occlusion * 255;
      image.data[offset + 3] = sample.tone * 255;
    }
  }
  context.putImageData(image, 0, 0);
  return atlas;
}

export function makeFinishSwatch(name, base = null) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const context = tile.getContext('2d');
  const image = context.createImageData(size, size);
  for (const [index, sample] of pixelsFor(name).entries()) {
    const offset = index * 4;
    const shade = 1 + sample.x * .23 + sample.y * .18 + (sample.tone - .5) * .42 + (sample.occlusion - .94) * .43;
    for (let channel = 0; channel < 3; channel += 1) {
      image.data[offset + channel] = base ? base[channel] * shade : 128 + (shade - 1) * 295;
    }
    image.data[offset + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return tile;
}
