// Calendrier décoratif : le décor suit les vraies dates, à l'heure de Paris.
// Il ne touche ni aux commandes, ni aux délais, ni aux gains.
// Il ne s'applique que si l'ambiance est en « automatique », pour respecter un choix manuel.
export const calendarEvents = {
  christmas: { name: 'Noël au village', icon: '🎄', copy: 'Guirlandes sur les façades et sapins décorés sur les places, jusqu’au 31 décembre.' },
  newyear: { name: 'Nouvel an', icon: '✨', copy: 'Les guirlandes restent allumées pour fêter la nouvelle année.' },
  music: { name: 'Fête de la musique', icon: '🎶', copy: 'Fanions sur la promenade et la place du marché pour la soirée.' },
  national: { name: '14 Juillet', icon: '🎆', copy: 'Fanions bleu, blanc, rouge sur la promenade et la place du marché.' },
  summer: { name: 'Fanions de l’été', icon: '☀', copy: 'La promenade et la place du marché se parent de fanions jusqu’à fin août.' },
  halloween: { name: 'Citrouilles d’automne', icon: '🎃', copy: 'Des citrouilles décorent les entrées jusqu’au 31 octobre.' },
};

export function parisDate(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    .formatToParts(date).filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  return { month: parts.month, day: parts.day, hour: parts.hour, minute: parts.minute };
}

export function calendarEventFor(date = new Date()) {
  const { month, day } = parisDate(date);
  if (month === 12 && day === 31 || month === 1 && day === 1) return 'newyear';
  if (month === 12) return 'christmas';
  if (month === 6 && day === 21) return 'music';
  if (month === 7 && day === 14) return 'national';
  if (month === 7 || month === 8) return 'summer';
  if (month === 10 && day >= 24) return 'halloween';
  return null;
}

let seasonChoice = 'auto';
try { if (typeof localStorage !== 'undefined') seasonChoice = localStorage.getItem('tournee-express-season') || 'auto'; } catch {}
// Fixé au chargement, comme la saison : le décor 3D est construit une seule fois.
export const sceneEvent = seasonChoice === 'auto' ? calendarEventFor() : null;

const garland = ['#ffd36b', '#ff6f5e', '#7fd89a', '#ffd36b', '#7fc4ff'];
const flagSets = {
  national: ['#2e57a8', '#f4f1ea', '#d6403a'],
  music: ['#f0a33c', '#5aa8a0', '#d35d6e', '#f4e1a1'],
  summer: ['#f0a33c', '#5aa8a0', '#f4e1a1', '#d36b4f'],
};

// Ampoules sous l'avancée du toit, en façade (surface « lamp » : elles brillent en lumière dorée).
export function facadeLights(event, { left, right, y, z }) {
  if (event !== 'christmas' && event !== 'newyear') return [];
  const faces = [];
  let index = 0;
  for (let at = left + .5; at < right - .3; at += 1.15, index += 1) {
    const sag = Math.sin((at - left) / (right - left) * Math.PI) * .35;
    faces.push([[{ x: at + .3, y, z: z - sag - .3 }, { x: at - .3, y, z: z - sag - .3 }, { x: at - .3, y, z: z - sag + .3 }, { x: at + .3, y, z: z - sag + .3 }],
      garland[index % garland.length], 'lamp']);
  }
  return faces;
}

// Citrouille posée près de la porte.
export function doorstepPumpkin(event, x, y, seed) {
  if (event !== 'halloween' || seed % 2) return [];
  const faces = [], size = .7 + (seed % 3) * .12, sides = 8;
  const ring = z => Array.from({ length: sides }, (_, i) => ({ x: x + Math.cos(i / sides * Math.PI * 2) * size, y: y + Math.sin(i / sides * Math.PI * 2) * size * .9, z }));
  const low = ring(.12), mid = ring(.55).map(p => ({ ...p, x: x + (p.x - x) * 1.12, y: y + (p.y - y) * 1.12 })), high = ring(1.05).map(p => ({ ...p, x: x + (p.x - x) * .55, y: y + (p.y - y) * .55 }));
  for (const [a, b] of [[low, mid], [mid, high]]) for (let i = 0; i < sides; i += 1)
    faces.push([[a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i]], i % 2 ? '#d9772b' : '#c4661f']);
  faces.push([high, '#c96a24']);
  faces.push([[{ x: x - .08, y, z: 1.05 }, { x: x + .08, y, z: 1.05 }, { x: x + .08, y, z: 1.45 }, { x: x - .08, y, z: 1.45 }], '#55603a']);
  return faces;
}

// Guirlande de fanions entre deux points.
export function bunting(event, from, to) {
  const colors = flagSets[event];
  if (!colors) return [];
  const faces = [], length = Math.hypot(to.x - from.x, to.y - from.y), count = Math.max(2, Math.floor(length / 1.6));
  for (let i = 0; i < count; i += 1) {
    const t0 = i / count, t1 = (i + .7) / count, tm = (i + .35) / count;
    const point = (t, drop) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t - Math.sin(t * Math.PI) * .9 - drop });
    faces.push([[point(t0, 0), point(t1, 0), point(tm, 1.1)], colors[i % colors.length]]);
  }
  return faces;
}

// Sapin décoré, à la place des pins des petites places en décembre.
export function decoratedFir(x, y, tall) {
  const faces = [], sides = 8;
  const trunk = Array.from({ length: 5 }, (_, i) => ({ x: x + Math.cos(i / 5 * Math.PI * 2) * .35, y: y + Math.sin(i / 5 * Math.PI * 2) * .35 }));
  trunk.forEach((p, i) => { const q = trunk[(i + 1) % 5]; faces.push([[{ ...p, z: 0 }, { ...q, z: 0 }, { ...q, z: tall * .22 }, { ...p, z: tall * .22 }], '#6c4f3e', 'wood']); });
  const tiers = [[.18, .55, 3.4], [.42, .78, 2.6], [.64, .98, 1.7]];
  tiers.forEach(([base, top, radius], tier) => {
    const ring = Array.from({ length: sides }, (_, i) => ({ x: x + Math.cos(i / sides * Math.PI * 2 + tier * .3) * radius, y: y + Math.sin(i / sides * Math.PI * 2 + tier * .3) * radius, z: tall * base }));
    const apex = { x, y, z: tall * top };
    for (let i = 0; i < sides; i += 1) faces.push([[ring[i], ring[(i + 1) % sides], apex], i % 2 ? '#2f5b3f' : '#3b6b4a', 'leaves']);
    for (let i = 0; i < sides; i += 1) {
      const p = ring[i], b = { x: x + (p.x - x) * .86, y: y + (p.y - y) * .86, z: p.z + .35 };
      faces.push([[{ ...b, x: b.x - .4 }, { ...b, x: b.x + .4 }, { ...b, x: b.x + .4, z: b.z + .8 }, { ...b, x: b.x - .4, z: b.z + .8 }], garland[(i + tier) % garland.length], 'lamp']);
      faces.push([[{ ...b, y: b.y - .4 }, { ...b, y: b.y + .4 }, { ...b, y: b.y + .4, z: b.z + .8 }, { ...b, y: b.y - .4, z: b.z + .8 }], garland[(i + tier) % garland.length], 'lamp']);
    }
  });
  const star = tall * .98;
  faces.push([[{ x: x - .5, y, z: star }, { x: x + .5, y, z: star }, { x: x + .5, y, z: star + 1 }, { x: x - .5, y, z: star + 1 }], '#ffd36b', 'lamp']);
  faces.push([[{ x, y: y - .5, z: star }, { x, y: y + .5, z: star }, { x, y: y + .5, z: star + 1 }, { x, y: y - .5, z: star + 1 }], '#ffd36b', 'lamp']);
  return faces;
}

// Lumière à l'heure réelle : lever et coucher du soleil approximatifs dans les Landes, heure de Paris, par mois.
const sunrise = [8.6, 8.1, 7.4, 7.4, 6.8, 6.5, 6.7, 7.2, 7.7, 8.2, 7.9, 8.5];
const sunsetHour = [17.6, 18.3, 19.0, 20.8, 21.4, 22.0, 21.9, 21.3, 20.4, 19.4, 17.6, 17.3];
const ease = t => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
// 0 = plein jour, 1 = soirée (lumière dorée, lampadaires et phares).
export function realLightLevel(date = new Date()) {
  const { month, hour, minute } = parisDate(date);
  const time = hour + minute / 60, rise = sunrise[month - 1], set = sunsetHour[month - 1];
  if (time >= set + .25 || time < rise - .5) return 1;
  if (time >= set - 1.5) return .35 + .65 * ease((time - (set - 1.5)) / 1.75);
  if (time < rise + 1) return .7 * (1 - ease((time - (rise - .5)) / 1.5));
  return 0;
}
export function realLightLabel(level, date = new Date()) {
  if (level >= .9) return 'soirée';
  if (level > .05) return parisDate(date).hour < 12 ? 'petit matin' : 'fin de journée dorée';
  return 'plein jour';
}
