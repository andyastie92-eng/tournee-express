import { stories, storyLandmarks, storyIllustration, availableStories } from './local-stories.mjs';
import { LETTER_GOAL, regulars } from './regulars.mjs';
import { restaurants } from './map.mjs';
import { RESTAURANT_MILESTONES } from './progression.mjs';

const $ = id => document.getElementById(id);

export function initJournal(placeOnMap, { onRead = () => {}, onMap = () => {}, onExplore } = {}) {
  let unlocked = 1;
  let page = 0;
  let selected = 0;
  let exploring = false;
  let playing = false;
  let bookmark = -1;
  try { const value = localStorage.getItem('tournee-express-story-page'); const saved = value === null ? -1 : Number(value); if (Number.isInteger(saved) && saved >= 0 && saved < stories.length) bookmark = saved; } catch {}
  const pins = storyLandmarks.map(story => {
    const index = stories.indexOf(story);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'landmark-pin';
    button.textContent = story.icon;
    button.setAttribute('aria-label', `${story.place} · ${story.city}`);
    button.title = story.place;
    button.addEventListener('click', () => openPlace(index));
    return button;
  });
  $('local-pins').replaceChildren(...pins);
  $('local-directory').replaceChildren(...storyLandmarks.map(story => {
    const index = stories.indexOf(story);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    button.textContent = story.place;
    button.addEventListener('click', () => openPlace(index));
    return button;
  }));

  function openPlace(index) {
    selected = index;
    onMap();
    renderPlace();
    $('local-dialog').showModal();
  }

  function renderStory() {
    const story = stories[page];
    $('story-image').src = storyIllustration(story);
    $('story-image-caption').textContent = story.illustration ? 'Illustration d’ambiance' : 'Illustration';
    $('story-category').textContent = story.category || 'Histoire locale';
    $('story-select').value = String(page);
    $('story-map').hidden = !storyLandmarks.some(place => place.id === (story.relatedPlace || story.id));
    $('story-place').textContent = `${story.city} · ${story.place}`;
    $('story-title').textContent = story.title;
    $('story-body').textContent = story.text;
    $('story-source').href = story.source;
    $('story-source').textContent = story.credit;
    $('story-source').setAttribute('aria-label', `Source de l’histoire · ${story.credit}`);
    $('story-page').textContent = `${page + 1} / ${unlocked}`;
    $('story-prev').disabled = page === 0;
    $('story-next').disabled = page + 1 >= unlocked;
    $('journal-progress').textContent = unlocked === stories.length
      ? `Les ${stories.length} histoires sont disponibles.`
      : `${unlocked} sur ${stories.length} · Une nouvelle histoire chaque jour à minuit, heure de Paris.`;
  }

  function renderContents() {
    $('story-select').replaceChildren(...stories.map((story, index) => {
      const option = document.createElement('option'); option.value = String(index);
      option.disabled = index >= unlocked;
      const remaining = index - unlocked + 1;
      const availability = index < unlocked ? '' : remaining === 1 ? ' · Demain' : ` · Dans ${remaining} jours`;
      option.textContent = `${index + 1}. ${story.title}${availability}`;
      return option;
    }));
    $('story-select').value = String(page);
  }

  function renderPlace() {
    const story = stories[selected];
    const available = selected < unlocked;
    $('local-name').textContent = story.place;
    $('local-city').textContent = story.city;
    const days = selected - unlocked + 1;
    $('local-lock').textContent = available
      ? story.title
      : days === 1 ? 'Son histoire se débloque demain.' : `Son histoire se débloque dans ${days} jours.`;
    $('local-read').hidden = !available;
  }

  function showPage(next, focus = false) {
    if (next < 0 || next >= unlocked) return;
    page = next;
    renderStory();
    if (focus) {
      bookmark = page;
      try { localStorage.setItem('tournee-express-story-page', String(page)); } catch {}
      onRead(); $('story-title').focus({ preventScroll: true });
    }
  }

  function setExploring(value) {
    exploring = value && !playing;
    $('map-local').setAttribute('aria-pressed', String(exploring));
    $('local-pins').hidden = !exploring;
    $('local-directory').hidden = !exploring;
    $('local-status').hidden = !exploring;
    $('route-status').hidden = exploring;
    $('restaurant-pins').hidden = exploring;
    $('map-pins').hidden = exploring;
  }

  $('map-local').addEventListener('click', () => setExploring(onExplore ? onExplore() : !exploring));
  $('story-select').addEventListener('change', () => showPage(Number($('story-select').value), true));
  $('story-prev').addEventListener('click', () => showPage(page - 1, true));
  $('story-next').addEventListener('click', () => showPage(page + 1, true));
  $('local-read').addEventListener('click', () => {
    $('local-dialog').close();
    showPage(selected, true);
  });
  $('story-map').addEventListener('click', () => {
    onMap();
    setExploring(true);
    const story = stories[page];
    const index = storyLandmarks.findIndex(place => place.id === (story.relatedPlace || story.id));
    pins[index]?.focus({ preventScroll: true });
  });
  renderContents();
  renderStory();

  return {
    canRead(id) {
      return stories.slice(0, unlocked).some(story => story.id === id);
    },
    readStory(id) {
      const index = stories.findIndex(story => story.id === id);
      if (index >= 0 && index < unlocked) showPage(index, true);
    },
    reposition() {
      storyLandmarks.forEach((story, index) => placeOnMap(pins[index], story, story.z));
    },
    updatePlaying(value) {
      playing = value;
      if (playing && exploring) setExploring(false);
      $('map-local').disabled = playing;
      $('story-map').disabled = playing;
    },
    updateDays(days) {
      const next = availableStories(days);
      if (next === unlocked) return;
      const showLatest = page === unlocked - 1 || page >= next;
      unlocked = next;
      renderContents();
      showPage(bookmark >= 0 && bookmark < unlocked ? bookmark : showLatest ? unlocked - 1 : page);
      if ($('local-dialog').open) renderPlace();
    },
  };
}

export function initRegularsJournal(onFindOrder) {
  const cards = regulars.map(regular => {
    const restaurantIndex = restaurants.findIndex(restaurant => restaurant.menu.includes(regular.favorite));
    const availableAt = RESTAURANT_MILESTONES[restaurantIndex] ?? 0;
    const card = document.createElement('article');
    card.className = 'regular-card';
    card.id = `habitue-${regular.id}`;
    card.innerHTML = `
      <img src="/habitue-${regular.id}.webp" width="600" height="400" alt="" loading="lazy">
      <div class="regular-card-body">
        <p class="story-place">${regular.district}</p>
        <h4 tabindex="-1">${regular.name}</h4>
        <p class="regular-favorite">${regular.favorite}</p>
        <p class="regular-unlock" hidden>Commandes après ${availableAt} livraisons.</p>
        <div class="letter-progress">
          <progress max="${LETTER_GOAL}" value="0" aria-label="Livraisons pour ${regular.name}"></progress>
          <p></p>
        </div>
        <button class="text-button regular-find" type="button" hidden>Choisir sa commande</button>
        <blockquote hidden>
          <p>${regular.letter}</p>
          <footer>— ${regular.name}</footer>
        </blockquote>
      </div>`;
    const find = card.querySelector('.regular-find');
    find.addEventListener('click', () => onFindOrder(regular.id));
    return { card, availableAt, regular, find };
  });
  $('regulars-cards').replaceChildren(...cards.map(({ card }) => card));

  return function render(state, orders = []) {
    cards.forEach(({ card, availableAt, regular, find }) => {
      const count = state.regulars?.[regular.id] ?? 0;
      find.hidden = !orders.some(order => order.regular?.id === regular.id);
      const unlocked = count >= LETTER_GOAL;
      card.classList.toggle('opened', unlocked);
      card.querySelector('blockquote').hidden = !unlocked;
      const progress = card.querySelector('.letter-progress');
      const kitchenLocked = state.totalDelivered < availableAt && count === 0;
      const unlock = card.querySelector('.regular-unlock');
      unlock.hidden = !kitchenLocked;
      const left = availableAt - state.totalDelivered;
      if (kitchenLocked) unlock.textContent = `Encore ${left} livraison${left === 1 ? '' : 's'} avant de pouvoir servir ${regular.name}.`;
      progress.hidden = unlocked || kitchenLocked;
      progress.querySelector('progress').value = count;
      progress.querySelector('p').textContent = `${count} sur ${LETTER_GOAL} livraisons`;
    });
  };
}
