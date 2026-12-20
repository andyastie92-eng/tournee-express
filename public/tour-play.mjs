import { souvenirRegion, orderVignette } from './scenic-journey.mjs';
import { portraitIndex, setPortrait } from './characters.mjs';

export const littleChallenges = [
  { id: 'tablee', icon: '♨', name: 'À table, les amis !', copy: 'Deux repas livrés à l’heure dans une tournée.', goal: 2, stamp: 'La grande tablée', color: '#e4aa78' },
  { id: 'balade', icon: '≈', name: 'Le petit explorateur', copy: 'Livre dans deux secteurs pendant la même tournée.', goal: 2, stamp: 'Les petits chemins', color: '#92c5bb' },
  { id: 'bonjour', icon: '♡', name: 'Un visage familier', copy: 'Retrouve un habitué pendant ta tournée.', goal: 1, stamp: 'Le bonjour du coin', color: '#d7b0be' },
];

// Decorative only: this state never enters the delivery trace or the wallet.
export function createLittleChallenge(id) {
  const challenge = littleChallenges.find(item => item.id === id);
  const regions = new Set(), seen = new Set();
  let punctual = 0, regulars = 0;
  return {
    challenge,
    get value() { return challenge ? Math.min(challenge.goal, id === 'tablee' ? punctual : id === 'balade' ? regions.size : regulars) : 0; },
    get complete() { return Boolean(challenge && this.value >= challenge.goal); },
    record(order, onTime, deliveryKey) {
      if (!challenge || seen.has(deliveryKey)) return;
      seen.add(deliveryKey);
      regions.add(souvenirRegion(order.destination));
      if (onTime) punctual++;
      if (order.regular) regulars++;
    },
  };
}

export function createPlayCollection(storage) {
  let account = '', stamps = new Set();
  function read() {
    try {
      const saved = JSON.parse(storage.getItem('tournee-express-play:' + account) || '[]');
      if (Array.isArray(saved)) for (const id of saved) if (littleChallenges.some(c => c.id === id)) stamps.add(id);
    } catch {}
  }
  return {
    account(value) { if (account !== value) { account = value || ''; stamps = new Set(); if (account) read(); } },
    get stamps() { return [...stamps]; },
    earn(id) {
      if (!account || !littleChallenges.some(c => c.id === id)) return { fresh: false, saved: false };
      read(); const fresh = !stamps.has(id); stamps.add(id);
      let saved = true;
      try { storage.setItem('tournee-express-play:' + account, JSON.stringify([...stamps])); } catch { saved = false; }
      return { fresh, saved };
    },
  };
}

const localMoments = {
  plage: [
    ['Les planches sont rangées. Le repas peut commencer !', 'Les mouettes peuvent attendre : ce repas est pour vous.'],
    ['Tout le monde a du sable dans les chaussures… et faim !', 'Le meilleur accessoire après la plage : une serviette de table.'],
  ],
  lac: [
    ['La balade s’est prolongée. Heureusement, le repas arrive.', 'Les vélos sont garés. Place aux assiettes !'],
    ['On avait dit un petit tour du lac. Les mollets ont compris autre chose.', 'Cette fois, la pause est au menu.'],
  ],
  foret: [
    ['Une table sous les pins, et toute la bande arrive.', 'Les pommes de pin ne font pas un dîner. Merci pour le vrai repas !'],
    ['Le dernier promeneur est rentré. Tout le monde passe à table.', 'On a marché, on a discuté… maintenant, on mange !'],
  ],
  bourg: [
    ['Le voisin a senti le repas avant même de voir la voiture.', 'On avait prévu deux assiettes. On en a sorti une troisième.'],
    ['La soirée jeux peut commencer : le ravitaillement est arrivé.', 'La règle de ce soir : personne ne joue le ventre vide.'],
  ],
  parentis: [
    ['Les amis arrivent chacun avec une chaise. Le repas est là.', 'La table s’agrandit toujours au dernier moment.'],
    ['Un bonsoir depuis le balcon, et déjà les assiettes sur la table.', 'La place se calme. La tablée, un peu moins !'],
  ],
};
export function deliveryMoment(order, turn = 0) {
  const pair = localMoments[souvenirRegion(order.destination)][Math.abs((order.slot || 0) + turn) % 2];
  return { title: orderVignette(order), line: pair[0], after: pair[1], answers: ['Bon appétit !', 'Belle soirée à vous !'] };
}

export function initTourPlay({ open, reply, sound }) {
  const $ = id => document.getElementById(id);
  const collection = createPlayCollection({ getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) });
  let selected = 'tablee', round = createLittleChallenge(selected), playing = false, training = false;
  let moment = null, highlight = '', count = 0, award = null;
  try { const saved = localStorage.getItem('tournee-express-little-challenge'); if (saved === 'none' || littleChallenges.some(c => c.id === saved)) selected = saved; } catch {}

  $('screen-tour').querySelector('.intro').after($('little-challenges'));
  $('souvenir-carnet').append($('play-stamps'));
  $('welcome-play').addEventListener('click', () => open('tour', $('welcome-play')));
  $('fun-live').addEventListener('click', () => open('tour', $('fun-live')));
  $('moment-close').addEventListener('click', hideMoment);
  $('moment-expand').addEventListener('click', () => {
    const expanded = $('delivery-moment').classList.toggle('is-expanded');
    $('moment-expand').setAttribute('aria-expanded', String(expanded));
    $('moment-expand').textContent = expanded ? 'Réduire' : 'Petit mot';
  });
  $('result-moment-share').addEventListener('click', () => {
    $('postcard-message').value = highlight || 'Un petit tour dans les Landes.';
    $('story-open').click();
  });
  function hideMoment() {
    const focused = $('delivery-moment').contains(document.activeElement);
    $('delivery-moment').hidden = true;
    if (focused) $('orders-toggle').focus({ preventScroll: true });
  }
  function renderChoices() {
    $('little-challenge-options').replaceChildren(...[...littleChallenges, { id: 'none', icon: '◌', name: 'Au fil des envies', copy: 'Une tournée libre, sans petit défi.' }].map(item => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'little-choice';
      button.setAttribute('aria-pressed', String(selected === item.id)); button.disabled = playing;
      const icon = document.createElement('span'); icon.className = 'little-icon'; icon.textContent = item.icon; icon.setAttribute('aria-hidden', 'true');
      const title = document.createElement('strong'); title.textContent = item.name;
      const copy = document.createElement('span'); copy.textContent = item.copy;
      const text = document.createElement('span'); text.append(title, copy); button.append(icon, text);
      button.addEventListener('click', () => {
        selected = item.id;
        try { localStorage.setItem('tournee-express-little-challenge', selected); } catch {}
        renderChoices();
        $('little-challenge-status').textContent = selected === 'none' ? 'Tu pars au fil des envies.' : `Pour la prochaine tournée : ${item.name}`;
        $('welcome-play').textContent = selected === 'none' ? 'Petits défis' : 'Mon petit défi';
      });
      return button;
    }));
    $('little-challenge-status').textContent = playing ? training ? 'Les petits défis attendent la fin du guide.' : 'Défi choisi pour cette tournée. Tu peux changer avant la prochaine.' : 'Au choix, à chaque tournée. Aucun bonus de pièces ou de crédits.';
    $('welcome-play').textContent = selected === 'none' ? 'Petits défis' : 'Mon petit défi';
  }
  function renderStamps() {
    $('play-stamp-list').replaceChildren(...littleChallenges.map(item => {
      const card = document.createElement('div'); card.className = 'play-stamp'; card.dataset.earned = String(collection.stamps.includes(item.id)); card.style.setProperty('--stamp', item.color);
      const icon = document.createElement('span'); icon.textContent = item.icon; icon.setAttribute('aria-hidden', 'true');
      const name = document.createElement('strong'); name.textContent = item.stamp;
      const state = document.createElement('small'); state.textContent = collection.stamps.includes(item.id) ? 'Tampon obtenu' : 'À découvrir';
      card.append(icon, name, state); return card;
    }));
  }
  function renderProgress() {
    const challenge = round.challenge;
    $('fun-live').hidden = !playing || training || !challenge;
    if (challenge) {
      $('fun-live').textContent = `${round.complete ? '✓' : challenge.icon} ${challenge.name} · ${round.value}/${challenge.goal}`;
      $('fun-live').setAttribute('aria-label', $('fun-live').textContent + '. Voir mon petit défi');
      $('fun-live').dataset.complete = String(round.complete);
    }
    $('little-challenge-progress').hidden = !playing || training || !challenge;
    if (challenge) $('little-challenge-progress').textContent = `${round.complete ? 'Réussi !' : 'En route'} ${round.value} / ${challenge.goal} · ${challenge.copy}`;
  }
  function renderMoment(order, encounter) {
    moment = encounter || deliveryMoment(order, count);
    $('delivery-moment').classList.remove('is-expanded');
    $('moment-expand').setAttribute('aria-expanded', 'false');
    $('moment-expand').textContent = 'Petit mot';
    setPortrait($('moment-face'), portraitIndex(order, order.slot));
    $('moment-name').textContent = encounter ? order.regular.name : 'Le petit mot du coin';
    $('moment-line').textContent = moment.line;
    $('moment-options').replaceChildren();
    if (moment.answer !== undefined) {
      $('moment-line').textContent = `${moment.line} ${moment.after}`;
    } else for (const [index, answer] of moment.answers.entries()) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary'; button.textContent = answer;
      button.addEventListener('click', () => {
        if (moment.answer !== undefined) return;
        const result = encounter ? reply(moment.id, index) : { after: moment.after, saved: true };
        if (!result) return;
        moment.answer = index; sound('select');
        $('moment-line').textContent = result.after;
        $('moment-options').replaceChildren();
        $('moment-note').textContent = encounter ? result.saved ? 'Ton petit mot est dans Rencontres.' : 'Ton petit mot reste disponible pour cette session.' : 'Un bonsoir, et la tournée continue.';
        $('moment-close').focus({ preventScroll: true });
      });
      $('moment-options').append(button);
    }
    $('moment-note').textContent = 'Scène fictive · Réponse facultative · Aucun effet sur les gains';
    $('delivery-moment').hidden = false;
  }
  renderChoices(); renderStamps();
  return {
    wallet(wallet) { collection.account(wallet?.accountKey); renderStamps(); },
    update(value) { if (playing !== value.playing) { playing = value.playing; renderChoices(); renderProgress(); } if (!playing) hideMoment(); },
    start(isTraining) { training = isTraining; round = createLittleChallenge(selected); count = 0; highlight = ''; award = null; hideMoment(); renderChoices(); renderProgress(); },
    depart() { hideMoment(); },
    delivered(order, onTime, encounter, parked, deliveryKey) {
      if (training) return;
      count++;
      round.record(order, onTime, deliveryKey);
      if (round.complete && !award) { award = collection.earn(round.challenge.id); renderStamps(); }
      const memory = encounter ? `Un bonsoir à ${order.regular.name} · ${orderVignette(order)}` : deliveryMoment(order, count).line;
      highlight = memory.length > 80 ? memory.slice(0, 77).replace(/\s+\S*$/, '') + '…' : memory;
      renderProgress();
      if (parked) renderMoment(order, encounter);
    },
    finish(delivered) {
      hideMoment();
      $('result-play').hidden = !delivered;
      if (!delivered) return;
      $('result-play-title').textContent = round.complete ? `${round.challenge.icon} Petit défi réussi !` : 'Les petits bonheurs de la tournée';
      $('result-play-copy').textContent = round.complete ? `${award?.fresh ? 'Nouveau tampon' : 'Tampon retrouvé'} : ${round.challenge.stamp}.${award?.saved === false ? ' Disponible pour cette session.' : ''} Aucun crédit supplémentaire.` : round.challenge ? `${round.challenge.name} · ${round.value}/${round.challenge.goal}. Tu pourras réessayer à ton rythme.` : 'Un repas apporté, un bonsoir échangé. Chaque tournée a son petit moment.';
      $('result-play-memory').textContent = highlight;
    },
  };
}
