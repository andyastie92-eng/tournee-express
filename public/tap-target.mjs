// Toucher : quand le doigt tombe à côté d'une épingle, ou sur la marge élargie de deux épingles qui se
// chevauchent, on choisit l'épingle dont le centre est le plus proche. Un toucher sur la partie visible
// d'une épingle reste toujours à cette épingle. Aucun effet sur les règles du jeu : on rejoue le même clic.

// Rayons en pixels CSS. Doigt : environ 48 dp de diamètre recommandés (Android) plus une petite marge.
export const TOUCH_RADIUS = 30;
export const MOUSE_RADIUS = 22;
// Marge au-delà du bord des grandes épingles (une épingle de 45 px garde ainsi une marge utile).
export const TOUCH_MARGIN = 12;
export const MOUSE_MARGIN = 8;

export function tapRadius(pointerType, coarse = false) {
  if (pointerType === 'touch' || pointerType === 'pen') return TOUCH_RADIUS;
  if (pointerType === 'mouse') return MOUSE_RADIUS;
  return coarse ? TOUCH_RADIUS : MOUSE_RADIUS;
}

export function reachFor(halfSize, pointerType, coarse = false) {
  const touch = tapRadius(pointerType, coarse) === TOUCH_RADIUS;
  return Math.max(touch ? TOUCH_RADIUS : MOUSE_RADIUS, halfSize + (touch ? TOUCH_MARGIN : MOUSE_MARGIN));
}

// candidates : [{ x, y, reach?, ... }] (centres à l'écran, portée propre facultative).
// Renvoie le centre le plus proche parmi ceux à portée, ou null. À égalité, le premier l'emporte.
export function nearestTarget(point, candidates, radius) {
  let best = null;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y);
    if (distance > (candidate.reach ?? radius)) continue;
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

// Épingles superposées : Android recommande 8 dp d'espace entre deux cibles tactiles. On écarte
// légèrement à l'écran les épingles trop proches, sans toucher au lieu ni aux règles du jeu.
export const PIN_SPACING = 8;

// points : [{ x, y }] centres à l'écran (px CSS) ; minDistance : écart voulu entre centres
// (diamètre de l'épingle + PIN_SPACING). Renvoie un décalage { dx, dy } par point, au plus maxShift,
// arrondi au dixième de pixel. Déterministe : mêmes entrées, même résultat, image après image.
export function spreadOffsets(points, minDistance, { iterations = 6, maxShift = minDistance / 2 } = {}) {
  const pos = points.map(({ x, y }) => ({ x, y }));
  const clamp = (index) => {
    const dx = pos[index].x - points[index].x, dy = pos[index].y - points[index].y;
    const length = Math.hypot(dx, dy);
    if (length <= maxShift) return;
    pos[index].x = points[index].x + dx / length * maxShift;
    pos[index].y = points[index].y + dy / length * maxShift;
  };
  for (let round = 0; round < iterations; round++) {
    let moved = false;
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
      let ux = pos[j].x - pos[i].x, uy = pos[j].y - pos[i].y;
      const distance = Math.hypot(ux, uy);
      if (distance >= minDistance - .05) continue;
      // Deux épingles au même endroit : côte à côte, la première à gauche.
      if (distance < .01) { ux = 1; uy = 0; } else { ux /= distance; uy /= distance; }
      const push = (minDistance - distance) / 2;
      pos[i].x -= ux * push; pos[i].y -= uy * push;
      pos[j].x += ux * push; pos[j].y += uy * push;
      clamp(i); clamp(j);
      moved = true;
    }
    if (!moved) break;
  }
  const tenth = value => Math.round(value * 10) / 10 || 0;
  return pos.map((p, index) => ({ dx: tenth(p.x - points[index].x), dy: tenth(p.y - points[index].y) }));
}

const inside = (rect, x, y) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

// Décide quelle épingle doit recevoir le toucher. own : épingle touchée par le navigateur (ou null) ;
// direct : vrai si le doigt est sur sa partie visible. Renvoie l'élément à cliquer à la place, ou null.
export function redirectTarget(point, own, direct, candidates, radius) {
  if (own && direct) return null;
  const best = nearestTarget(point, candidates, radius);
  if (!best || best.element === own) return null;
  return best.element;
}

export function installNearestTap(container, { selector, coarse = () => false }) {
  const usable = element => !element.disabled && element.getClientRects().length > 0
    && getComputedStyle(element).visibility !== 'hidden';
  container.addEventListener('click', event => {
    // Clavier et clics rejoués (detail 0) : on ne touche à rien.
    if (!event.detail || event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    const own = target?.closest(selector) ?? null;
    // Un autre bouton de la carte (lieux, commandes) garde son clic.
    if (!own && target?.closest('button, a, input, select, label, [role="button"]')) return;
    const x = event.clientX, y = event.clientY;
    const direct = Boolean(own) && (target !== own || inside(own.getBoundingClientRect(), x, y));
    if (own && direct) return;
    const candidates = [];
    for (const element of container.querySelectorAll(selector)) {
      if (!usable(element)) continue;
      const rect = element.getBoundingClientRect();
      candidates.push({ element, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2,
        reach: reachFor(Math.max(rect.width, rect.height) / 2, event.pointerType, coarse()) });
    }
    const chosen = redirectTarget({ x, y }, own, direct, candidates, tapRadius(event.pointerType, coarse()));
    if (!chosen) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    chosen.click();
  }, true);
}
