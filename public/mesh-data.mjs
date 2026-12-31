// Sommets d'un maillage de faces, écrits directement dans un Float32Array (20 nombres = 80 octets par sommet).
// Même résultat que l'ancien remplissage par tableau JavaScript + push(...), sans les milliers de petits
// tableaux intermédiaires : c'était plus de la moitié du temps d'ouverture de la ville 3D.
export const floatsPerVertex = 20;
const coordinates = [[1, 0], [0, 0], [0, 1], [1, 1]];
const colors = new Map();

export function rgba(hex) {
  let color = colors.get(hex);
  if (!color) {
    color = [0, 2, 4, 6].map(index => hex.length > index + 1 ? Number.parseInt(hex.slice(index + 1, index + 3), 16) / 255 : 1);
    colors.set(hex, color);
  }
  return color;
}

function unitInto(x, y, z, out, offset) {
  const size = Math.hypot(x, y, z);
  if (size) { out[offset] = x / size; out[offset + 1] = y / size; out[offset + 2] = z / size; }
  else { out[offset] = 0; out[offset + 1] = 0; out[offset + 2] = 1; }
}

const NO_ANCHOR = [0, 0, 0, 0];
const frame = new Float64Array(6);

export function meshVertices(faces, anchors, surfaceOf, noAnchor = NO_ANCHOR) {
  let total = 0;
  for (const face of faces) if (face[1] && face[0].length >= 3) total += (face[0].length - 2) * 3;
  const out = new Float32Array(total * floatsPerVertex);
  let o = 0;
  for (const face of faces) {
    const [shape, hex, finish] = face;
    if (!hex || shape.length < 3) continue;
    const color = rgba(hex);
    const surface = surfaceOf(finish);
    const a = shape[0], b = shape[1], c = shape[2];
    const az = a.z ?? 0, bz = b.z ?? 0, cz = c.z ?? 0;
    const ux = b.x - a.x, uy = b.y - a.y, uz = bz - az;
    const vx = c.x - a.x, vy = c.y - a.y, vz = cz - az;
    unitInto(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx, frame, 0);
    unitInto(a.x - b.x, a.y - b.y, az - bz, frame, 3);
    const anchor = anchors?.get(face) ?? noAnchor;
    for (let index = 1; index < shape.length - 1; index += 1) {
      for (let k = 0; k < 3; k += 1) {
        const corner = k === 0 ? 0 : index + k - 1;
        const point = shape[corner];
        const uv = coordinates[corner] ?? coordinates[0];
        out[o] = point.x; out[o + 1] = point.y; out[o + 2] = point.z ?? 0;
        out[o + 3] = frame[0]; out[o + 4] = frame[1]; out[o + 5] = frame[2];
        out[o + 6] = color[0]; out[o + 7] = color[1]; out[o + 8] = color[2]; out[o + 9] = color[3];
        out[o + 10] = uv[0]; out[o + 11] = uv[1]; out[o + 12] = surface;
        out[o + 13] = frame[3]; out[o + 14] = frame[4]; out[o + 15] = frame[5];
        out[o + 16] = anchor[0]; out[o + 17] = anchor[1]; out[o + 18] = anchor[2]; out[o + 19] = anchor[3];
        o += floatsPerVertex;
      }
    }
  }
  return out;
}
