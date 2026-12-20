export const PORTRAIT_ATLAS = '/characters-v2.webp';
export const courierPortraits = { alex: 0, camille: 1, sam: 2, andy: 3 };
export const regularPortraits = { christian: 4, lou: 5, laurie: 6, mireille: 7, alex: 8, jeremy: 9 };

export function portraitIndex(order, fallback = 0) {
  return regularPortraits[order?.regular?.id] ?? 10 + Math.abs(fallback) % 6;
}

export function setPortrait(element, index) {
  element.classList.add('character-portrait');
  element.style.backgroundPosition = `${index % 4 / 3 * 100}% ${Math.floor(index / 4) / 3 * 100}%`;
}

export function portraitImage(regular) {
  return `/portrait-${regular.id}-v2.webp`;
}
