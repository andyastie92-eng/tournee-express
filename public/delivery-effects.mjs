import { portraitIndex, setPortrait } from './characters.mjs';

export function initDeliveryEffects({ project, frontage, restaurants, destinations, inScene=()=>false, reduced:preferReduced=()=>false }) {
  const $ = id => document.getElementById(id);
  const arrival = $('arrival-scene');
  const glow = $('opening-glow');
  const banner = $('opening-banner');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let arrivalPoint;
  let openingPoint;
  let arrivalTimer;
  let openingTimer;
  let litPin;
  let openedThisRound = [];

  function reposition() {
    if (arrivalPoint && !arrival.hidden) project(arrival, frontage(arrivalPoint) ?? arrivalPoint, 3);
    if (openingPoint && !glow.hidden) {
      const door = frontage(openingPoint);
      project(glow, door ?? openingPoint, door ? door.height * .6 : 1);
    }
  }

  function clearOpening() {
    clearTimeout(openingTimer);
    banner.hidden = glow.hidden = true;
    litPin?.classList.remove('just-opened');
    litPin = null;
    openingPoint = null;
  }

  return {
    reposition,
    reset() {
      clearTimeout(arrivalTimer);
      arrival.hidden = true;
      arrivalPoint = null;
      clearOpening();
      openedThisRound = [];
      $('result-openings').hidden = true;
      $('result-openings').replaceChildren();
    },
    arrive(order) {
      clearTimeout(arrivalTimer);
      arrivalPoint = order.destination;
      setPortrait($('arrival-face'), portraitIndex(order, destinations.indexOf(order.destination)));
      arrival.classList.toggle('in-scene',inScene());
      arrival.hidden = false;
      // Re-create only the short visual animation; delivery timing never waits for it.
      for (const animation of arrival.getAnimations({ subtree: true })) animation.cancel();
      arrival.classList.remove('is-arriving');
      void arrival.offsetWidth;
      arrival.classList.add('is-arriving');
      reposition();
      arrivalTimer = setTimeout(() => { arrival.hidden = true; arrivalPoint = null; }, (reduced.matches||preferReduced()) ? 1300 : 2400);
    },
    open(indices) {
      const fresh = indices.filter(index => restaurants[index] && !openedThisRound.includes(index));
      if (!fresh.length) return;
      clearOpening();
      openedThisRound.push(...fresh);
      openingPoint = restaurants[fresh[0]];
      const names = fresh.map(index => restaurants[index].general);
      $('opening-name').textContent = names.join(' et ');
      litPin = $('restaurant-pins').querySelectorAll('.restaurant-pin')[fresh[0]];
      litPin?.classList.add('just-opened');
      banner.hidden = glow.hidden = false;
      banner.classList.remove('is-opening');
      void banner.offsetWidth;
      banner.classList.add('is-opening');
      reposition();
      const recap = $('result-openings');
      recap.hidden = false;
      recap.replaceChildren(...openedThisRound.map(index => {
        const card = document.createElement('div');
        card.className = 'opened-restaurant';
        const icon = document.createElement('span');
        icon.textContent = restaurants[index].icon;
        icon.setAttribute('aria-hidden', 'true');
        const text = document.createElement('div');
        const label = document.createElement('span');
        label.textContent = 'Inauguration';
        const name = document.createElement('strong');
        name.textContent = restaurants[index].general;
        text.append(label, name);
        card.append(icon, text);
        return card;
      }));
      openingTimer = setTimeout(clearOpening, reduced.matches ? 3200 : 5200);
    },
  };
}
