import {initTourPlay} from './tour-play.mjs';
import {initScenicJourney,orderVignette} from './scenic-journey.mjs';
import {smoothCarHeading} from './face-math.mjs';
import { initHumanHub } from './human-hub.mjs';
import { paintAmbientLife } from './ambient-life.mjs';
import { MAP_VERSION, width, height, home, restaurants, destinations, distance, interpolate, makeMap, drawMap, overviewProjection } from './map.mjs';
import { makeProjection, makeMap3D, drawCar3D, createScenery } from './map-3d.mjs';
import { createLiveCity, prepareLiveCity, createPerspectiveCity, cityCamera, drawAndyCarPreview } from './map-live.mjs';
import { getCarLogo } from './car-logo.mjs';
import { DAILY_ORDER_LIMIT, RESTAURANT_MILESTONES, couriers, courierUnlocked, customerReview, reviews, parisDay, dailyActivity, challengeFor, medalFor, nextMedal, deliveryOutcome, recordDelivery, teamTokensFor } from './progression.mjs';
import { ROUND_TIME, EXPRESS_TIME, EXPRESS_ORDER_COUNT, FLASH_SLOT, COUNTER_SEED_PREFIX, RUSH_SEED_PREFIX, RUSH_ORDER_COUNT, RUSH_WAVE_INTERVAL, EXPANDED_LOCAL_SEED_PREFIX, GUIDED_EXPANDED_LOCAL_SEED_PREFIX, openRestaurantCount, createOrderGenerator, initialOrders, replaceOrder, deliveryTimes, groupedDeliveryTimes, canGroupOrders, supportsGroupedOrders, localScenario, lastMinuteOrder, counterOffer, rushOrders, expressChallenge, withLongerDeadlines, withMatchingMeals } from './round.mjs';
import { beginRewardRound, finishRewardRound, initRewards, lifetimeDeliveryCredits, openInviteDialog, recordRewardDelivery, trackRewardRound } from './rewards.mjs';
import { initJournal, initRegularsJournal } from './journal.mjs';
import { recordRegularDelivery } from './regulars.mjs';
import { BADGE_GOAL, MISSION_GOAL, neighborhoods, neighborhoodFor } from './neighborhoods.mjs';
import { initRoundRecap } from './round-recap.mjs';
import { initShopLink } from './shop-link.mjs';
import { sceneEvent, calendarEvents, realLightLevel, realLightLabel } from './landes-calendar.mjs';
import { initTourSound } from './tour-ambience.mjs';
import { initDriverGuide } from './driver-guide.mjs';
import { initGameScreen } from './game-screen.mjs';
import { createProgressStore, PROGRESS_KEY } from './progress-store.mjs';
import { initGameSettings, reportSave } from './game-settings.mjs';
import { nextObjective } from './next-objective.mjs';
import { createMotionPreference, viewOf } from './render-budget.mjs';
import { cameraLiftFor } from './landes-scenery.mjs';
import { createSceneryMotion } from './scenery-motion.mjs';
import { setPortrait, portraitIndex, portraitImage } from './characters.mjs';
import { initDeliveryEffects } from './delivery-effects.mjs';
import { initStoryShare } from './story-share.mjs';
import { createCargoDoor } from './cargo-door.mjs';
import { carScaleAt } from './courier-car.mjs';
import { mapDistricts, mapWaters } from './map-design.mjs';
import { installNearestTap, spreadOffsets, PIN_SPACING } from './tap-target.mjs';

const STORAGE_KEY = PROGRESS_KEY;
const progressStore = createProgressStore({ getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) }, reportSave);
const coastSkin = 'coast-pilot';
const skins = [
  { id: 'forest', name: 'Vert forêt', color: '#294937', cost: 0 },
  { id: 'orange', name: 'Liseré orange Speed Food', color: '#ffe1bb', cost: 10 },
  { id: 'ocean', name: 'Bleu océan', color: '#245e83', cost: 22 },
  { id: coastSkin, name: 'Pilote de la côte', color: '#7ce3e4' },
];
const $ = id => document.getElementById(id);
const canvas = $('map');
const context = canvas.getContext('2d');
const mapStage = $('map-stage');
const mapContent = mapStage.querySelector('.map-content');
const mapDialog = $('map-dialog');
const compactGame = window.matchMedia('(max-width: 740px)');
const reducedMotion = createMotionPreference();
const followZoom = 1.65;
const neighborhoodZoom = .53;
const planTransition = .29;
const car = $('courier-marker');
const carRoof = car.querySelector('.car-roof');
const liveCanvas = $('map-live');
const perspectiveCanvas = $('map-perspective');
const carCanvas = $('map-courier');
const carContext = carCanvas.getContext('2d');
const number = new Intl.NumberFormat('fr-FR');
const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
const flatProject = point => point;
const mapCache = new Map();
const restaurantControls = new Map();
const districtLabels = mapDistricts.map(district => {
  const label = document.createElement('span');
  label.className = `map-district map-district-${district.tone}`;
  const name = document.createElement('span');
  name.textContent = district.name;
  const area = document.createElement('strong');
  area.textContent = district.area;
  label.append(name, area);
  $('map-districts').append(label);
  return { district, label };
});

const waterLabels = mapWaters.map(water => {
  const label = document.createElement('span');
  label.className = `map-water${water.ocean ? ' map-water-ocean' : ''}`;
  label.textContent = water.name;
  $('map-districts').append(label);
  return { water, label };
});

function readSavedProgress() { return progressStore.read(); }

function commitProgress(update) {
  const commit = () => {
    progress = { ...progress, ...readSavedProgress() };
    const result = update(progress);
    progressStore.write(progress);
    return result;
  };
  return navigator.locks ? navigator.locks.request(STORAGE_KEY, commit) : Promise.resolve(commit());
}

function readRushInvite() {
  const params = new URLSearchParams(location.search);
  const day = params.get('rush');
  const points = params.get('pieces');
  const punctual = params.get('heure');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '') || !Number.isFinite(Date.parse(day)) ||
    !/^\d{1,4}$/.test(points ?? '') || !/^[0-3]$/.test(punctual ?? '')) return null;
  return { day, points: Number(points), punctual: Number(punctual) };
}

let progress = {
  balance: 0, best: { free: 0, daily: {} }, owned: ['forest'], skin: 'forest',
  totalDelivered: 0, courier: 'alex', days: {},
  ...readSavedProgress(),
};
const rushInvite = readRushInvite();
let mode = rushInvite ? 'rush' : 'free';
let day = new Date();
let dayKey = parisDay(day);
let generateOrder;
let roundSettings;
let roundTrace = [];
let orders = [];
let flashOrder = null;
let flashDelivered = false;
let itineraryAdvice = '';
let onTimeByArea = {};
let sunset = false;
let chosenSunset = null;
try { const saved = localStorage.getItem('tournee-express-light'); if (['day', 'dusk'].includes(saved)) chosenSunset = saved === 'dusk'; } catch {}
// Sans choix enregistré, la lumière suit l'heure réelle (heure de Paris). Valeur entre 0 (jour) et 1 (soirée).
let lightLevel = chosenSunset === null ? realLightLevel() : Number(chosenSunset);
sunset = lightLevel >= .5;
function lightValue() { return chosenSunset === null ? lightLevel : Number(sunset); }
let selectedOrder = null;
let groupCompanion = null;
let counterUsed = false;
let rushWave = 1;
let guiding = false;
let training = false;
let trainingElapsed = 0;
let status = 'ready';
let startTime = 0;
let frameId = 0;
let clockId = 0;
let courier = home;
let active = null;
let score = 0;
let delivered = 0;
let onTimeDeliveries = 0;
let combo = 0;
let peakCombo = 0;
// Record de la tournée en cours, figé au départ : sert seulement à l'affichage.
let roundRecord = 0;
let recordCelebrated = false;
let recordTimer;
// Petit saut de la voiture quand la commande est chargée (visuel seulement).
let carHopAt = -1e9;
if (sceneEvent) {
  const event = calendarEvents[sceneEvent];
  $('calendar-note').textContent = `${event.icon} ${event.name} · ${event.copy}`;
  $('calendar-note').title = `${event.name} · ${event.copy}`;
  $('calendar-note').hidden = false;
}
const roundRecap = initRoundRecap({ background: () => makeMap(createScenery().objects), interpolate, home });
let roundReviews = {};
let unlocks = [];
let newLetters = [];
let feedbackStart = 0;
let feedbackLocation = null;
let lastClock = -1;
let displayTime = 0;
let view;
let camera = 0;
let followCourier = false;
let project = flatProject;
let background;
let lastCarPosition;
let liveCity;
let webglCity;
let perspectiveCity;
let webglAttempted = false;
let useLiveCity = false;
let liveCamera;
let mapAspect = width / height;
let mapSize = { width: 0, height: 0 };
let streetZoom = 0;
let zoomTarget = 0;
let zoomFocus = restaurants[0];
let zoomFrame = 0;
let lastZoomTime = 0;
let lastCityFrame = 0;
let visualCarHeading,visualCarTime=0;
let cameraHeading, cameraHeadingTime = 0, cameraLift = 0, cameraLiftTime = 0;

function remainingOrders() {
  if (training) return Math.max(0, 3 - delivered);
  return DAILY_ORDER_LIMIT - dailyActivity(progress, dayKey).delivered;
}

function roundElapsed(timestamp = performance.now()) {
  return training && !active ? trainingElapsed : Math.max(0, timestamp - startTime);
}

function isFixedChallenge() {
  return mode === 'rush' || mode === 'express';
}

function fixedOrderCount() {
  return mode === 'express' ? EXPRESS_ORDER_COUNT : RUSH_ORDER_COUNT;
}

function roundDuration() {
  return mode === 'express' ? EXPRESS_TIME : ROUND_TIME;
}

function readBest(state = progress) {
  if (isFixedChallenge()) return state.best[mode] ?? 0;
  return mode === 'daily' ? state.best.daily[dayKey] ?? 0 : state.best.free;
}

function saveBest(state) {
  if (score <= readBest(state)) return;
  if (isFixedChallenge()) {
    state.best[mode] = score;
  } else if (mode === 'daily') {
    state.best.daily[dayKey] = score;
    const olderDays = Object.keys(state.best.daily).sort().slice(0, -40);
    for (const key of olderDays) delete state.best.daily[key];
  } else {
    state.best.free = score;
  }
}

function updateStatus(message) {
  $('route-status').textContent = message;
}

function reportReady() {
  const message = mode === 'express' ? roundSettings.objective :
    mode === 'rush' ? 'Trois commandes vont arriver à la Plage.' :
    remainingOrders() === 0 ? 'Toutes les commandes du jour ont été livrées.' :
    isFirstGuide() ? 'Christian t’attend au bourg pour ta première livraison.' : 'Appuie sur Jouer pour commencer.';
  updateStatus(message);
}

function updateQuota() {
  if (training) {
    $('daily-quota').textContent = `Entraînement · ${delivered} / 3`;
    $('quota-bar').max = 3;
    $('quota-bar').value = delivered;
    $('empty-orders').hidden = true;
    return;
  }
  if (isFixedChallenge()) {
    $('daily-quota').textContent = `${delivered} / ${fixedOrderCount()} livrées`;
    $('quota-bar').max = fixedOrderCount();
    $('quota-bar').value = delivered;
    $('empty-orders').hidden = true;
    updateLocalMission();
    return;
  }
  const activity = dailyActivity(progress, dayKey);
  const left = remainingOrders();
  $('daily-quota').textContent = `${left} / ${DAILY_ORDER_LIMIT} disponibles`;
  $('quota-bar').max = DAILY_ORDER_LIMIT;
  $('quota-bar').value = activity.delivered;
  $('empty-orders').hidden = left > 0;

  const { metric, goal, text } = challengeFor(dayKey, activity.challenge);
  const tally = Math.min(activity.challenge[metric] ?? 0, goal);
  $('challenge-copy').textContent = text;
  $('mission-bar').max = goal;
  $('mission-bar').value = tally;
  $('challenge-card').classList.toggle('completed', tally >= goal);
  updateLocalMission();
  $('challenge-progress').textContent = tally >= goal
    ? '✓ Réussi · +5 jetons'
    : `${number.format(tally)} / ${number.format(goal)} · +5 jetons`;
}

function updateLocalMission() {
  const scene = roundSettings?.scenario;
  const card = $('local-mission');
  card.hidden = !scene;
  if (!scene) return;
  const done = Math.min(MISSION_GOAL, dailyActivity(progress, dayKey).localDelivered ?? 0);
  $('local-mission-title').textContent = scene.mission;
  $('local-mission-copy').textContent = scene.scene;
  $('local-mission-bar').value = done;
  $('local-mission-count').textContent = done === MISSION_GOAL ? 'Mission réussie !' : `${done} / ${MISSION_GOAL} livraisons`;
  $('local-mission-story').hidden = status === 'playing' || done === 0 || !journal.canRead(scene.story);
}

function equippedBadge() {
  return neighborhoods.find(area => area.id === progress.badge && (progress.badges?.[area.id] ?? 0) >= BADGE_GOAL);
}

function showReviews(target) {
  target.hidden = delivered === 0;
  target.replaceChildren(...reviews.map(({ id, icon, label }) => {
    const item = document.createElement('span');
    const count = roundReviews[id] ?? 0;
    item.textContent = `${icon} ${count}`;
    item.setAttribute('aria-label', `${label} · ${count}`);
    return item;
  }));
}

function timeText(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function updateScoreboard(now) {
  displayTime = now;
  $('score').hidden = status === 'ready' || status === 'starting';
  const chasing = !training && roundRecord > 0 && status !== 'ready';
  $('score').textContent = `${training ? 'Exercice' : 'Tournée'} +${number.format(score)}` +
    (!chasing ? '' : score > roundRecord ? ' ★' : ` / ${number.format(roundRecord)}`);
  $('score').title = chasing ? (score > roundRecord ? 'Nouveau record en cours' : `Record à battre : ${number.format(roundRecord)} pièces`) : '';
  $('score').classList.toggle('beating-record', chasing && score > roundRecord);
  $('delivered').textContent = number.format(delivered);
  const remaining = Math.max(0, Math.ceil((roundDuration() - now) / 1000));
  $('timer').textContent = training ? 'Guide' : timeText(remaining);
  $('round-timer-bar').max = roundDuration() / 1000;
  $('round-timer-bar').value = remaining;
  $('board').classList.toggle('urgent', status === 'playing' && remaining <= 15);
  $('combo').hidden = combo < 2;
  $('combo').textContent = `⚡ Série ×${combo}`;
  $('best').textContent = `${number.format(readBest())} pièces`;
  $('credit-count').textContent = number.format(progress.balance);
}

function getSkin() {
  return skins.find(skin => skin.id === progress.skin) ?? skins[0];
}

function getCourier() {
  return couriers.find(courier => courier.id === progress.courier &&
    courierUnlocked(courier, progress.totalDelivered, lifetimeDeliveryCredits())) ?? couriers[0];
}

function paintStreets() {
  const selected = !active && selectedOrder;
  let preview;
  if (selected) {
    const direct = deliveryTimes(courier, selected, 0, roundSettings.speed);
    const detour = !groupCompanion && selected.incident && !guiding && deliveryTimes(courier, selected, 0, roundSettings.speed, true);
    preview = { origin: courier, order: selected, direct: direct.journey?.path, detour: detour?.journey?.path, companion: groupCompanion };
  }
  drawMap(context, background, active, project, preview, view === 'plan', mapAspect);
}

function paint() {
  paintStreets();
  car.style.setProperty('--car-trim', getSkin().color);
  const badge = equippedBadge();
  carRoof.toggleAttribute('data-badge', Boolean(badge));
  carRoof.style.setProperty('--badge', badge?.color ?? '');
  carRoof.textContent = badge?.symbol ?? 'ϟ';
  if(view==='plan'&&humanHub.stage>0){for(const p of [{x:650,y:307},{x:798,y:487},{x:158,y:254}]){const at=project(p);context.fillStyle='#e2bc84';context.beginPath();context.arc(at.x,at.y,3+humanHub.stage,0,Math.PI*2);context.fill();}}
  car.classList.toggle('parked', !active);
  car.classList.toggle('premium-car', hasPremiumCar());
  moveCar();
  ambientMotion.sync();
}

function hasPremiumCar() {
  const idle = status === 'ready' || status === 'finished';
  const driver = idle && !isFixedChallenge() ? getCourier().id : roundSettings?.courier;
  return driver === 'andy';
}

function moveCar(updateCamera = true) {
  const timestamp = performance.now();
  if (useLiveCity && active && updateCamera && timestamp - lastCityFrame < gameSettings.interval()) return;
  lastCityFrame = timestamp;
  visualCarHeading=smoothCarHeading(visualCarHeading,courier.angle??0,timestamp-visualCarTime,reducedMotion.matches);visualCarTime=timestamp;
  const hopPhase = (timestamp - carHopAt) / 420;
  const renderedCourier={...courier,angle:visualCarHeading,hop:!reducedMotion.matches&&hopPhase>=0&&hopPhase<1?Math.sin(hopPhase*Math.PI)*1.3:0};
  const trunk = active ? 0 : cargoDoor.amount;
  car.classList.toggle('trunk-open',trunk>.3);
  const district = courier.x < 330 ? 'Biscarrosse Plage' : courier.x > 755 ? 'Parentis-en-Born' : courier.y < 240 ? 'Biscarrosse Lac' : 'Biscarrosse Bourg';
  if ($('city-location').textContent !== district) $('city-location').textContent = district;
  tourSound.update(sunset && status === 'playing' && courier.x < 330);
  if (useLiveCity) {
    if (followCourier && updateCamera) {
      updateLiveCamera();
      reprojectMapPins();
      paintStreets();
    }
    liveCity.render(liveCamera, renderedCourier, getSkin().color, hasPremiumCar(), lightValue(), currentOrders(),trunk,gameSettings.detail(),{reduced:reducedMotion.matches,timing:gameSettings.measuring});
    paintAmbientLife($('ambient-life'),project,{enabled:streetZoom>.5,detail:gameSettings.detail(),reduced:reducedMotion.matches});
    if(!document.hidden)gameSettings.frame(timestamp,performance.now()-timestamp,{active:active&&updateCamera,view:viewOf(streetZoom),...(liveCity.stats??{}),gpuTiming:liveCity.gpuTiming});
    const modelScale = carScaleAt(streetZoom);
    const theta = renderedCourier.angle * Math.PI / 180;
    const silhouette = [-22,22].flatMap(x => [-11,11].flatMap(y => [0,17].map(z => project({
      x:courier.x+(x*Math.cos(theta)-y*Math.sin(theta))*modelScale,
      y:courier.y+(x*Math.sin(theta)+y*Math.cos(theta))*modelScale,
    },z*modelScale)))).filter(p=>p.visible!==false);
    if (silhouette.length) {
      const xs=silhouette.map(p=>p.x), ys=silhouette.map(p=>p.y);
      const left=Math.min(...xs), right=Math.max(...xs), top=Math.min(...ys), bottom=Math.max(...ys);
      canvas.style.setProperty('--route-car', `${(left+right)/2/width*100}% ${(top+bottom)/2/height*100}%`);
      canvas.style.setProperty('--route-cut', `${(right-left)*.67/width*100}% ${(bottom-top)*.67/height*100}%`);
    }
    const badge = equippedBadge();
    carCanvas.hidden = !badge;
    if (lastCarPosition) carContext.clearRect(lastCarPosition.x - 14, lastCarPosition.y - 14, 28, 28);
    if (badge) {
      const roof = project(courier, 16.5*modelScale);
      const radius = followCourier ? 9 : 5.4;
      carContext.beginPath();
      carContext.arc(roof.x, roof.y, radius, 0, Math.PI * 2);
      carContext.fillStyle = badge.color;
      carContext.fill();
      carContext.fillStyle = '#fff';
      carContext.font = followCourier ? '800 13px system-ui' : '800 8px system-ui';
      carContext.textAlign = 'center';
      carContext.textBaseline = 'middle';
      carContext.fillText(badge.symbol, roof.x, roof.y + .25);
      lastCarPosition = roof;
    }
    return;
  }
  const position = project(courier);
  if (followCourier) {
    const offset = (value, size) => Math.max((1 - followZoom) * 100, Math.min(0, 50 - followZoom * value / size * 100));
    mapStage.style.setProperty('--camera-x', `${offset(position.x, width)}%`);
    mapStage.style.setProperty('--camera-y', `${offset(position.y, height)}%`);
  }
  $('ambient-life').getContext('2d').clearRect(0,0,width,height);
  if (view === '3d') {
    if (lastCarPosition) carContext.clearRect(lastCarPosition.x - 70, lastCarPosition.y - 74, 140, 140);
    drawCar3D(carContext, project, courier, getSkin().color, equippedBadge(), Boolean(active), hasPremiumCar(), sunset,trunk);
    lastCarPosition = position;
    return;
  }
  placeOnMap(car, courier);
  car.style.setProperty('--heading', `${(courier.angle ?? 0) + (mapStage.dataset.portrait === 'true' ? 90 : 0)}deg`);
}

function placeOnMap(element, point, elevation = 0) {
  const position = project(point, elevation);
  const outside = useLiveCity && (position.x < 0 || position.x > width || position.y < 0 || position.y > height + 12);
  element.style.visibility = position.visible === false || outside ? 'hidden' : '';
  element.style.left = `${position.x / width * 100}%`;
  element.style.top = `${position.y / height * 100}%`;
  return { x: position.x / width * mapSize.width, y: position.y / height * mapSize.height, shown: !element.style.visibility };
}

function placeFeedback() {
  if (!feedbackLocation) return;
  const position = project(feedbackLocation);
  const feedback = $('feedback');
  feedback.style.visibility = position.visible === false ? 'hidden' : '';
  feedback.style.setProperty('--feedback-x', `${position.x / width * 100}%`);
  feedback.style.setProperty('--feedback-y', `${position.y / height * 100}%`);
  placeOnMap($('coin-burst'), feedbackLocation);
}

function updateLiveCamera() {
  let facing;
  if (followCourier) {
    const now = performance.now(), target = courier.angle ?? 0;
    const elapsed = now - cameraHeadingTime;
    if (cameraHeading === undefined || elapsed > 300 || reducedMotion.matches) cameraHeading = target;
    else cameraHeading += (((target - cameraHeading) % 360 + 540) % 360 - 180) * (1 - Math.exp(-elapsed / 100));
    cameraHeadingTime = now;
    facing = reducedMotion.matches ? target : cameraHeading;
  } else cameraHeading = undefined;
  const heading = (facing ?? 0) * Math.PI / 180;
  const focus = followCourier ? { x: courier.x + 19 * Math.cos(heading), y: courier.y + 19 * Math.sin(heading) } : zoomFocus;
  const draft = cityCamera(camera, focus, streetZoom, mapAspect, facing);
  const now=performance.now(), elapsed=Math.min(300,now-cameraLiftTime);
  const wanted=followCourier&&streetZoom>.65?cameraLiftFor(draft.eye,courier,liveCity?.obstacles):0;
  cameraLift += (wanted-cameraLift)*(1-Math.exp(-elapsed/(wanted>cameraLift?70:260)));
  if(cameraLift<.02)cameraLift=0;
  cameraLiftTime=now;
  liveCamera = cameraLift ? cityCamera(camera,focus,streetZoom,mapAspect,facing,cameraLift) : draft;
  project = liveCamera.project;
}

function placeStreetPin(pin, point, elevation, restaurant = false) {
  const frontage = useLiveCity && liveCity.facades.get(point);
  const blend = frontage ? Math.min(1, Math.max(0, (streetZoom - .26) / .39)) : 0;
  if (!blend) return placeOnMap(pin, point, elevation);
  const targetHeight = restaurant ? frontage.height + 3 : 6.7;
  return placeOnMap(pin, {
    x: point.x + (frontage.x - point.x) * blend,
    y: point.y + (frontage.y - point.y) * blend,
  }, elevation + (targetHeight - elevation) * blend);
}

function syncOverviewProjection() {
  const portrait = view === 'plan' && mapAspect < .9;
  mapStage.dataset.portrait = String(portrait);
  if (view === 'plan') project = overviewProjection(mapAspect);
}

// Épingles clients : placées sur leur lieu, puis légèrement écartées à l'écran (propriété `translate`,
// qui s'ajoute au `transform` du CSS) quand deux épingles visibles sont à moins de 8 px l'une de l'autre.
// Le lieu, le trajet et les règles ne changent pas. Taille lue une fois par redimensionnement.
let clientPinSize = 0;
function placeClientPins() {
  const placed = [];
  for (const order of currentOrders()) {
    const pin = $('map-pins').querySelector(`[data-slot="${order.slot}"]`);
    if (!pin) continue;
    const position = placeStreetPin(pin, order.destination, 0);
    if (position.shown) placed.push({ pin, x: position.x, y: position.y });
    else setPinSpread(pin, '');
  }
  if (!mapSize.width) placed.length = 0;
  if (placed.length > 1 && !clientPinSize) clientPinSize = placed[0].pin.offsetWidth;
  const offsets = placed.length > 1 && clientPinSize ? spreadOffsets(placed, clientPinSize + PIN_SPACING) : [];
  placed.forEach(({ pin }, index) => {
    const { dx = 0, dy = 0 } = offsets[index] ?? {};
    setPinSpread(pin, dx || dy ? `${dx}px ${dy}px` : '');
  });
}
// La valeur relue par le navigateur peut être réécrite (« 3px 0px » → « 3px ») : on garde la nôtre.
const pinSpread = new WeakMap();
function setPinSpread(pin, value) {
  if ((pinSpread.get(pin) ?? '') === value) return;
  pinSpread.set(pin, value);
  pin.style.translate = value;
}

function reprojectMapPins() {
  const center = useLiveCity ? liveCamera.focus : home;
  const origin = project(center);
  const north = project({ x: center.x, y: center.y - 10 });
  const northAngle = Math.atan2((north.y - origin.y) / height, (north.x - origin.x) * mapAspect / width) * 180 / Math.PI + 90;
  $('map-compass').style.setProperty('--north-angle', `${northAngle}deg`);
  for (const { district, label } of districtLabels) {
    label.hidden = useLiveCity && streetZoom > .4;
    if (!label.hidden) {
      placeOnMap(label, district);
      label.style.left = `clamp(42px, ${label.style.left}, calc(100% - 42px))`;
      label.style.top = `clamp(24px, ${label.style.top}, calc(100% - 24px))`;
    }
  }
  for (const { water, label } of waterLabels) {
    label.hidden = useLiveCity && streetZoom > .4;
    if (!label.hidden) placeOnMap(label, water);
  }
  for (const [restaurant, { pin }] of restaurantControls) placeStreetPin(pin, restaurant, 11, true);
  placeClientPins();
  journal.reposition();
  deliveryEffects?.reposition();
  placeFeedback();
}

function refreshLiveMap() {
  if (!useLiveCity) return;
  updateLiveCamera();
  mapStage.dataset.close = String(streetZoom > .64);
  reprojectMapPins();
  paintStreets();
  moveCar(false);
  ambientMotion.sync();
}

function syncCameraControls() {
  $('map-light').hidden = view !== '3d';
  $('map-light').setAttribute('aria-pressed', String(chosenSunset !== null && sunset));
  $('map-light').dataset.mode = chosenSunset === null ? 'auto' : sunset ? 'dusk' : 'day';
  $('map-light').setAttribute('aria-label', chosenSunset === null ? `Lumière à l’heure réelle (${realLightLabel(lightLevel)}). Passer en plein jour`
    : sunset ? 'Lumière dorée. Revenir à l’heure réelle' : 'Plein jour. Activer la lumière dorée');
  $('map-light').title = $('map-light').getAttribute('aria-label');
  syncCargoControls();
  $('map-zoom-out').disabled = zoomTarget === 0;
  $('map-zoom-in').disabled = zoomTarget === 1;
  $('map-scale').textContent = zoomTarget < .24 ? 'Quartiers' : zoomTarget < .77 ? 'Quartier' : 'Rue';
  $('map-follow').setAttribute('aria-pressed', String(followCourier));
  $('map-follow').textContent = followCourier ? 'Vue d’ensemble' : 'Suivre la voiture';
  $('map-turn').hidden = view !== '3d' || (useLiveCity && followCourier);
}

function showPlan() {
  followCourier = false;
  zoomTarget = streetZoom = 0;
  if (zoomFrame) cancelAnimationFrame(zoomFrame);
  zoomFrame = 0;
  if (view === 'plan') syncCameraControls();
  else setView('plan');
}

function setZoom(value, focus, follow = false) {
  const level = value > 0 ? Math.max(planTransition, Math.min(1, value)) : 0;
  if (!level && (view === 'plan' || !useLiveCity || reducedMotion.matches || streetZoom <= planTransition)) {
    showPlan();
    return;
  }
  if (focus) {
    zoomFocus = {
      x: Math.max(104, Math.min(width - 19, focus.x)),
      y: Math.max(34, Math.min(height - 28, focus.y)),
    };
  }
  followCourier = follow;
  zoomTarget = level;
  if (view === 'plan') {
    streetZoom = reducedMotion.matches ? zoomTarget : Math.min(zoomTarget, planTransition);
    setView('3d');
  }
  syncCameraControls();
  if (!useLiveCity) {
    setView('3d', camera, true);
    return;
  }
  if (reducedMotion.matches) {
    streetZoom = zoomTarget;
    refreshLiveMap();
  } else if (!zoomFrame) {
    lastZoomTime = performance.now();
    zoomFrame = requestAnimationFrame(animateZoom);
  }
}

function animateZoom(timestamp) {
  zoomFrame = 0;
  if (!useLiveCity) return;
  const remaining = zoomTarget - streetZoom;
  streetZoom = Math.abs(remaining) < .004 ? zoomTarget :
    streetZoom + remaining * (1 - Math.exp(-Math.max(1, timestamp - lastZoomTime) / 85));
  lastZoomTime = timestamp;
  if (!zoomTarget && streetZoom <= planTransition) {
    showPlan();
    return;
  }
  refreshLiveMap();
  if (streetZoom !== zoomTarget) zoomFrame = requestAnimationFrame(animateZoom);
}

function changeZoom(direction) {
  const levels = direction > 0 ? [neighborhoodZoom, 1] : [neighborhoodZoom, 0];
  const level = levels.find(value => direction * (value - zoomTarget) > .015);
  if (level === undefined) return;
  const focus = followCourier ? courier : zoomTarget < .05 ? selectedOrder?.destination ?? active?.order.destination : undefined;
  setZoom(level, focus);
}

function installMapGestures() {
  const touches = new Map();
  let pinch = null;
  let drag = null;
  let lastGesture = -Infinity;
  const hitGround = (clientX, clientY) => {
    const rect = mapContent.getBoundingClientRect();
    const x = (clientX - rect.left) * width / rect.width;
    const y = (clientY - rect.top) * height / rect.height;
    return useLiveCity ? liveCamera.groundAt(x, y) : project.groundAt?.(x, y) ?? { x, y };
  };
  const measurePinch = () => {
    const [a, b] = touches.values();
    return { distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
  };
  mapContent.addEventListener('pointerdown', event => {
    if (event.button !== 0 || touches.size >= 2) return;
    touches.set(event.pointerId, event);
    if (touches.size === 2) {
      const { distance, x, y } = measurePinch();
      pinch = { distance: Math.max(1, distance), zoom: zoomTarget, focus: hitGround(x, y) };
      drag = null;
      for (const id of touches.keys()) mapContent.setPointerCapture(id);
      lastGesture = performance.now();
    } else if (useLiveCity && streetZoom > .19 && !followCourier) {
      drag = { x: event.clientX, y: event.clientY, moved: false };
    }
  });
  mapContent.addEventListener('pointermove', event => {
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId, event);
    if (pinch && touches.size === 2) {
      const { distance } = measurePinch();
      const value = pinch.zoom + Math.log2(Math.max(distance, 1) / pinch.distance) * .79;
      setZoom(value > .08 ? value : 0, pinch.focus);
      lastGesture = performance.now();
      return;
    }
    if (!drag) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
    if (!drag.moved) mapContent.setPointerCapture(event.pointerId);
    const before = hitGround(drag.x, drag.y);
    const after = hitGround(event.clientX, event.clientY);
    if (before && after) {
      setZoom(zoomTarget, { x: zoomFocus.x + before.x - after.x, y: zoomFocus.y + before.y - after.y });
    }
    drag = { x: event.clientX, y: event.clientY, moved: true };
    lastGesture = performance.now();
  });
  const end = event => {
    if (!touches.delete(event.pointerId)) return;
    if (pinch || drag?.moved) lastGesture = performance.now();
    pinch = null;
    drag = null;
  };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) mapContent.addEventListener(event, end);
  mapContent.addEventListener('pointerleave', event => {
    if (!mapContent.hasPointerCapture(event.pointerId)) end(event);
  });
  mapContent.addEventListener('click', event => {
    if (!event.detail || performance.now() - lastGesture > 280) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  // Après le filtre des gestes : un toucher à côté d'une épingle choisit la plus proche du doigt.
  const coarsePointer = matchMedia('(pointer: coarse)');
  installNearestTap(mapContent, { selector: '.restaurant-pin, .map-pin', coarse: () => coarsePointer.matches });
  mapContent.addEventListener('wheel', event => {
    event.preventDefault();
    const focus = zoomTarget < .15 ? hitGround(event.clientX, event.clientY) : undefined;
    setZoom(zoomTarget - Math.sign(event.deltaY) * .14, focus);
  }, { passive: false });
}

// Moment calme de l'accueil : la ville 3D se prépare par petites étapes (le navigateur reprend la main entre elles),
// puis se construit quand le navigateur est libre, pour que « Jouer » l'ouvre sans longue attente.
// Si le joueur passe en 3D avant, setView termine simplement ce qui manque.
const whenIdle = (timeout = 1000) => new Promise(resolve => 'requestIdleCallback' in window
  ? requestIdleCallback(() => resolve(), { timeout }) : setTimeout(resolve, 50));
async function warmLiveCity() {
  await whenIdle(3000);
  if (webglAttempted) { arriveIn3D(); return; }
  if (view === '3d') return;
  if (!await prepareLiveCity(() => whenIdle())) return;
  await whenIdle(3000);
  if (webglAttempted || document.hidden) { arriveIn3D(); return; }
  if (view === '3d') return;
  webglAttempted = true;
  try {
    webglCity = createLiveCity(liveCanvas);
  } catch (error) {
    console.warn('La scène 3D en temps réel est indisponible.', error);
  }
  arriveIn3D();
}

// Arrivée dans le jeu (refonte immersive, 02/01/2027) : dès que la ville 3D est prête, l'accueil passe
// de la carte 2D à la rue, à côté de la voiture. Jamais pendant le guide, une tournée ou un panneau ouvert,
// ni si le joueur a lui-même choisi « Plan » entre-temps.
let planChosen = false;
function arriveIn3D() {
  if (planChosen || view !== 'plan' || status !== 'ready' || training || document.hidden) return;
  if (document.querySelector('dialog[open]') || gameScreen.panelOpen()) return;
  setZoom(1, courier, true);
}

function setView(next, angle = camera, force = false) {
  if (!force && view === next && camera === angle) return;
  view = next;
  camera = angle;
  const is3D = view === '3d';
  if (is3D && !webglAttempted) {
    webglAttempted = true;
    try {
      webglCity = createLiveCity(liveCanvas);
    } catch (error) {
      console.warn('La scène 3D en temps réel est indisponible.', error);
    }
  }
  if (is3D && !webglCity) perspectiveCity ??= createPerspectiveCity(perspectiveCanvas);
  liveCity = webglCity || perspectiveCity;
  liveCity?.setCommunityStage?.(humanHub.stage);
  useLiveCity = is3D && Boolean(liveCity);
  if (useLiveCity) {
    updateLiveCamera();
    background = null;
  } else {
    if (zoomFrame) cancelAnimationFrame(zoomFrame);
    zoomFrame = 0;
    streetZoom = zoomTarget;
    const key = is3D ? `3d-${camera}-${sunset}` : 'plan';
    const saved = mapCache.get(key);
    if (saved) {
      ({ projection: project, picture: background } = saved);
    } else {
      project = is3D ? makeProjection(camera) : flatProject;
      background = is3D ? makeMap3D(project, sunset) : makeMap(createScenery().objects);
      mapCache.set(key, { projection: project, picture: background });
    }
  }
  mapStage.dataset.live = String(useLiveCity);
  mapStage.dataset.renderer = useLiveCity ? webglCity ? 'webgl' : 'perspective' : is3D ? 'canvas' : 'plan';
  mapStage.dataset.follow = String(followCourier && !useLiveCity);
  mapStage.dataset.close = String(useLiveCity && streetZoom > .64);
  mapStage.dataset.view = view;
  syncOverviewProjection();
  mapStage.dataset.sunset = String(sunset);
  $('map-3d').setAttribute('aria-pressed', String(is3D));
  $('map-plan').setAttribute('aria-pressed', String(!is3D));
  syncCameraControls();
  canvas.setAttribute('aria-label', is3D
    ? 'Carte en 3D de Biscarrosse et Parentis. Les commandes sont aussi accessibles dans la liste.'
    : 'Plan de Biscarrosse et Parentis. Les commandes sont aussi accessibles dans la liste.');
  car.hidden = is3D;
  carCanvas.hidden = !is3D || useLiveCity;
  liveCanvas.hidden = !useLiveCity || !webglCity;
  perspectiveCanvas.hidden = !useLiveCity || Boolean(webglCity);
  carContext.clearRect(0, 0, width, height);
  lastCarPosition = null;
  reprojectMapPins();
  paint();
}

function updateRouteProgress(now) {
  if (!active) return;
  const step = Math.floor(now / 100);
  if (active.progressStep === step) return;
  active.progressStep = step;
  $('route-bar').value = Math.min((now - active.start) / (active.end - active.start), 1);
  const eta = Math.max(0, Math.ceil((active.end - now) / 1000));
  const label = `${eta} s`;
  if ($('route-eta').textContent !== label) $('route-eta').textContent = label;
}

function updateUnlocks() {
  if (isFixedChallenge()) {
    const count = roundSettings.challengeRestaurants.size;
    $('unlock-progress').textContent = `${count} restaurant${count === 1 ? '' : 's'} dans ce défi`;
    $('next-unlock').hidden = true;
    $('result-progress').hidden = true;
    return;
  }
  const total = progress.totalDelivered;
  const open = openRestaurantCount(total);
  $('unlock-progress').textContent = `${open} / ${restaurants.length} ouverts`;
  const nextRestaurant = restaurants[open];
  const nextCourier = couriers.find(courier => courier.unlock > total);
  const goal = Math.min(RESTAURANT_MILESTONES[open] ?? Infinity, nextCourier?.unlock ?? Infinity);
  $('next-unlock').hidden = !Number.isFinite(goal);
  $('result-progress').hidden = !Number.isFinite(goal);
  if (!Number.isFinite(goal)) return;
  const names = [];
  if (RESTAURANT_MILESTONES[open] === goal) names.push(nextRestaurant[mode === 'daily' ? 'daily' : 'general']);
  if (nextCourier?.unlock === goal) names.push(nextCourier.name);
  const left = goal - total;
  $('next-unlock-text').textContent = `${names.join(' et ')} dans ${left} livraison${left === 1 ? '' : 's'}`;
  $('next-unlock-bar').max = goal;
  $('next-unlock-bar').value = total;
  $('result-progress-text').textContent = `Prochain déblocage · ${$('next-unlock-text').textContent}`;
  $('result-progress-bar').max = goal;
  $('result-progress-bar').value = total;
}

function distanceText(order) {
  const previousStop = active?.companion === order ? active.order.destination :
    active?.order === order && active.loaded ? active.origin : null;
  const length = previousStop ? distance(previousStop, order.destination, order.mapVersion) :
    distance(courier, order.restaurant, order.mapVersion) + distance(order.restaurant, order.destination, order.mapVersion);
  return `${(length / 175).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}

function deadlineText(order, now) {
  const seconds = Math.ceil((order.due - now) / 1000);
  return now <= order.due ? `${seconds} s` : `Retard +${Math.ceil((now - order.due) / 1000)} s`;
}

function updateClientDeadline(now) {
  const deadline = $('client-deadline');
  const order = active?.order ?? selectedOrder;
  deadline.hidden = !order || Boolean(groupCompanion);
  if (deadline.hidden) return;
  const late = now > order.due;
  deadline.replaceChildren(...(late ? [] : [Object.assign(document.createElement('span'), { className: 'deadline-label', textContent: 'Délai client · ' })]), deadlineText(order, now));
  deadline.classList.toggle('late', now > order.due);
}

function updateDeadlines(now) {
  for (const order of currentOrders()) {
    const deadline = document.querySelector(`[data-deadline="${order.slot}"]`);
    if (!deadline) continue;
    deadline.textContent = deadlineText(order, now);
    deadline.classList.toggle('late', now > order.due);
    deadline.classList.toggle('soon', order.due > now && order.due - now <= 5000);
    const pin = document.querySelector(`#map-pins [data-slot="${order.slot}"]`);
    const late = now > order.due;
    const urgent = order.due - now <= 10_000;
    pin.classList.toggle('deadline-soon', urgent && !late);
    pin.classList.toggle('deadline-late', late);
    pin.setAttribute('aria-label', `${pin.dataset.label}, ${deadlineText(order, now)}`);
    const timer = pin.querySelector('.map-pin-deadline');
    timer.hidden = !urgent;
    timer.textContent = late ? `+${Math.ceil((now - order.due) / 1000)} s` : `${Math.max(0, Math.ceil((order.due - now) / 1000))} s`;
  }
  updateClientDeadline(now);
  updateRouteChoices(now);
  updateMapPickup(now);
}

function getOrderNames(order) {
  const key = mode === 'daily' ? 'daily' : 'general';
  const destination = order.regular
    ? `${order.regular.name} · ${order.destination.general}`
    : order.incident || order.slot === FLASH_SLOT ? order.destination.general : order.destination[key];
  return { restaurant: order.restaurant[key], destination };
}

function clientName(order) {
  return order.regular?.name ?? order.destination.general;
}

function clientAvatar(order) {
  const avatar = document.createElement('span');
  avatar.className = 'client-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  setPortrait(avatar, portraitIndex(order, destinations.indexOf(order.destination)));
  return avatar;
}

function meetingPlace(point) {
  if (point.general === 'Le Front de mer') return 'sur le front de mer';
  if (point.general === 'La Promenade') return 'sur la promenade';
  const articles = { Le: 'au', La: 'à la', Les: 'aux' };
  const [article, ...name] = point.general.split(' ');
  return articles[article] ? `${articles[article]} ${name.join(' ').toLowerCase()}` : `à ${point.general}`;
}

function createRestaurantControls() {
  for (const [index, restaurant] of restaurants.entries()) {
    const icon = document.createElement('span');
    icon.textContent = restaurant.icon;
    icon.setAttribute('aria-hidden', 'true');
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'restaurant-pin';
    pin.classList.toggle('premium', Boolean(restaurant.bonus));
    placeStreetPin(pin, restaurant, 11, true);
    pin.append(icon);
    pin.addEventListener('click', () => pickupSelection(restaurant));
    $('restaurant-pins').append(pin);

    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'restaurant-option';
    option.classList.toggle('premium', Boolean(restaurant.bonus));
    const name = document.createElement('strong');
    const milestone = document.createElement('small');
    milestone.textContent = `🔒 ${RESTAURANT_MILESTONES[index]}`;
    milestone.setAttribute('aria-hidden', 'true');
    option.append(icon.cloneNode(true), name, milestone);
    option.addEventListener('click', () => pickupSelection(restaurant));
    $('restaurant-directory').append(option);
    restaurantControls.set(restaurant, { pin, option, name, milestone, unlock: RESTAURANT_MILESTONES[index] });
  }
}

function isFirstGuide() {
  return mode === 'free' && progress.totalDelivered === 0 && !progress.driverGuideCompleted && !progress.guideDismissed;
}

function showGuideStep() {
  for (const [restaurant, controls] of restaurantControls) {
    controls.pin.classList.toggle('guide-target', training && selectedOrder?.restaurant === restaurant);
  }
  $('map-pickup').classList.toggle('guide-target', training && Boolean(selectedOrder) && (guiding || Boolean(groupCompanion)));
  if (training) driverGuide.update({
    selected: Boolean(selectedOrder), paired: Boolean(groupCompanion), active: Boolean(active), pickedUp: active?.pickedUp,
  });
}

function showRegularReaction(regular, line) {
  const reaction = $('regular-reaction');
  reaction.hidden = !line;
  if (!line) return;
  $('reaction-portrait').src = portraitImage(regular);
  $('reaction-name').textContent = regular.name;
  $('reaction-line').textContent = `« ${line} »`;
}

function currentOrders() {
  if (mode === 'rush') return orders.filter(order => order.slot <= rushWave);
  const extra = flashOrder ?? (active?.order.slot === FLASH_SLOT ? active.order : null);
  return extra ? [...orders, extra] : orders;
}

function updateFlash(now) {
  if (isFixedChallenge() || active || training || guiding || flashDelivered || remainingOrders() === 0) return;
  const candidate = lastMinuteOrder(roundSettings.seed, orders, courier,
    roundSettings.total + delivered, roundSettings.speed, now);
  if (candidate?.destination === flashOrder?.destination && candidate?.restaurant === flashOrder?.restaurant) return;
  if (selectedOrder === flashOrder) selectedOrder = null;
  flashOrder = candidate;
  renderOrders(now);
}

function updateRouteChoices(now) {
  const choice = $('route-choice');
  const alternative = selectedOrder?.incident && !groupCompanion && !active && !guiding
    ? deliveryTimes(courier, selectedOrder, now, roundSettings.speed, true) : null;
  choice.hidden = !alternative;
  if (!alternative) return;
  $('route-alert').textContent = selectedOrder.incident.traffic;
  const direct = deliveryTimes(courier, selectedOrder, now, roundSettings.speed);
  for (const [id, plan] of [['route-direct', direct], ['route-detour', alternative]]) {
    const button = $(id);
    const eta = Math.ceil((plan.end - now) / 1000);
    const late = Math.ceil((plan.end - selectedOrder.due) / 1000);
    button.querySelector('span').textContent = `${eta} s · ${plan.end > roundDuration() ? 'Hors tournée' : late > 0 ? `+${late} s de retard` : 'À l’heure'}`;
    button.disabled = plan.end > roundDuration();
  }
}

function availableCompanions(order = selectedOrder) {
  if (status !== 'playing' || !order || active || guiding ||
    order.slot === FLASH_SLOT || !supportsGroupedOrders(roundSettings.seed) ||
    (!isFixedChallenge() && remainingOrders() < 2)) return [];
  return currentOrders().filter(companion => companion.slot !== FLASH_SLOT &&
    canGroupOrders(order, companion, roundSettings.seed));
}

function arrivalText(order, end, now) {
  const eta = `${clientName(order)} · ${Math.ceil((end - now) / 1000)} s`;
  const late = Math.ceil((end - order.due) / 1000);
  return `${eta} · ${end > roundDuration() ? 'Hors tournée' : late > 0 ? `+${late} s de retard` : 'À l’heure'}`;
}

function updateMapPickup(now) {
  const pickup = $('map-pickup');
  const arrivals = $('map-arrivals');
  pickup.hidden = !selectedOrder || !$('route-choice').hidden;
  pickup.textContent = groupCompanion ? 'Récupérer les 2 commandes' : 'Récupérer la commande';
  pickup.disabled = false;
  syncCargoControls();
  arrivals.hidden = !groupCompanion;
  if (!groupCompanion) return;
  const { end, secondEnd } = groupedDeliveryTimes(courier, selectedOrder, groupCompanion, now, roundSettings.speed);
  pickup.disabled = secondEnd > roundDuration();
  arrivals.textContent = `1. ${arrivalText(selectedOrder, end, now)} · 2. ${arrivalText(groupCompanion, secondEnd, now)}`;
}

function updateJourney() {
  const phase = active ? (active.pickedUp ? 3 : 2) : selectedOrder ? 2 : delivered ? 4 : 1;
  for (const step of $('journey-strip').children) {
    const value = Number(step.dataset.phase);
    step.toggleAttribute('data-done', value < phase);
    if (value === phase) step.setAttribute('aria-current', 'step'); else step.removeAttribute('aria-current');
  }
}

function updateOrderSelection() {
  updateJourney();
  const scene=selectedOrder??active?.order;$('delivery-scene').hidden=!scene;if(scene)$('delivery-scene').textContent=orderVignette(scene);
  const companions = availableCompanions();
  if (!companions.includes(groupCompanion)) groupCompanion = null;
  const first = active?.order ?? selectedOrder;
  const second = active?.companion ?? groupCompanion;
  const pairedSlots = new Set(companions.map(order => order.slot));
  for (const button of document.querySelectorAll('#order-list [data-slot], #map-pins [data-slot]')) {
    const slot = Number(button.dataset.slot);
    const selected = slot === first?.slot || slot === second?.slot;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    const indicator = button.querySelector('.map-pin-stop');
    if (indicator) {
      const compatible = !second && pairedSlots.has(slot);
      const finalStop = active?.loaded && slot === first?.slot;
      indicator.textContent = finalStop || slot === second?.slot ? '2' :
        second && slot === first?.slot ? '1' : compatible ? '+' : '';
      if (compatible) button.setAttribute('aria-description', 'Commande compatible avec le premier client');
      else button.removeAttribute('aria-description');
    }
  }
  for (const [restaurant, { pin, option, name, milestone, unlock }] of restaurantControls) {
    const title = mode === 'daily' ? restaurant.daily : restaurant.general;
    const challenge = isFixedChallenge();
    const locked = challenge ? !roundSettings.challengeRestaurants.has(restaurant) : progress.totalDelivered < unlock;
    const details = locked ? challenge ? ' · Hors du parcours' : ` · Débloqué après ${unlock} livraisons` : '';
    name.textContent = title;
    milestone.hidden = challenge || !locked;
    for (const control of [pin, option]) {
      control.disabled = locked || status !== 'playing' || !selectedOrder || Boolean(active);
      control.classList.toggle('locked', locked);
      control.classList.toggle('selected', active?.order.restaurant === restaurant && !active.pickedUp);
      control.classList.toggle('next-pickup', selectedOrder?.restaurant === restaurant);
      const specialty = restaurant.bonus ? `${restaurant.specialty} · +${Math.round(restaurant.bonus * 100)} % de pièces` : restaurant.specialty;
      control.title = `${title} · ${specialty}${details}`;
      control.setAttribute('aria-label', control.title);
    }
  }
  $('order-panel').classList.toggle('on-route', Boolean(active));
  $('route-progress').hidden = !active;
  $('end-round').hidden = status !== 'playing' || training;
  $('regulars-link').hidden = status === 'playing' || status === 'starting';
  $('end-round').disabled = Boolean(active);
  const request = selectedOrder?.regular?.request;
  const note = $('regular-request');
  note.hidden = !request || guiding;
  if (request) note.textContent = `${selectedOrder.regular.name} · « ${request} ${meetingPlace(selectedOrder.destination)}. »`;
  const now = roundElapsed();
  updateRouteChoices(now);
  updateClientDeadline(now);
  updateMapPickup(now);
  renderRegulars(progress, status === 'playing' && !active
    ? currentOrders().filter(order => !guiding || order.regular?.id === 'christian') : []);
  showGuideStep();
  $('play-step').hidden = guiding || Boolean(active) || (!isFixedChallenge() && remainingOrders() === 0) || status === 'finished';
  $('play-step').textContent = selectedOrder ? 'Récupère la commande.' :
    status === 'playing' ? 'Choisis une commande.' : 'Tes commandes de départ';
  updateFullAction();
}

function renderOrders(now = 0) {
  const orderList = document.createDocumentFragment();
  const pins = document.createDocumentFragment();
  for (const order of currentOrders()) {
    const guideTarget = training && (guiding ? order.regular?.id === 'christian' : !selectedOrder);
    const canChoose = status === 'playing' && !active && (!guiding || guideTarget);
    const names = getOrderNames(order);
    const label = `${clientName(order)}, commande ${order.slot}, ${order.dish}, retrait chez ${names.restaurant}`;
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'order-row';
    row.classList.toggle('premium', Boolean(order.restaurant.bonus));
    row.classList.toggle('regular-order', Boolean(order.regular));
    row.classList.toggle('aboard', active?.companion === order);
    row.classList.toggle('flash-order', order.slot === FLASH_SLOT);
    row.classList.toggle('guide-target', guideTarget && !active && !selectedOrder);
    row.dataset.slot = order.slot;
    row.disabled = !canChoose;
    const customer = order.regular
      ? `<span class="order-regular"><span aria-hidden="true">✉</span> ${order.regular.name} · ${order.regular.district}</span>` : '';
    const zone = order.destination.general;
    const flash = order.slot === FLASH_SLOT ? '<span class="flash-label">Dernière minute</span>' : '';
    const premium = order.restaurant.bonus ? `<span class="premium-label">+${Math.round(order.restaurant.bonus * 100)} % de pièces</span>` : '';
    const grouped = canChoose && availableCompanions(order).length ? '<span class="group-label">Retrait groupé</span>' : '';
    row.innerHTML = `<span class="order-text"><span class="order-name"><span aria-hidden="true">${order.restaurant.icon}</span> ${order.dish}</span><span class="order-restaurant">Chez ${names.restaurant}</span><span class="order-zone"><span aria-hidden="true">→ </span>${zone}</span>${customer}<span class="order-vignette">${orderVignette(order)}</span>${premium}${flash}${grouped}</span><span class="order-meta"><span class="order-deadline" data-deadline="${order.slot}"></span><span class="order-distance">${distanceText(order)}</span></span>`;
    row.prepend(clientAvatar(order));
    if (canChoose) row.addEventListener('click', () => {
      selectOrder(order);
    });
    orderList.append(row);

    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'map-pin';
    pin.classList.toggle('aboard', active?.companion === order);
    pin.classList.toggle('guide-target', guideTarget && !active && !selectedOrder);
    pin.dataset.slot = order.slot;
    pin.dataset.label = label;
    pin.disabled = !canChoose;
    pin.setAttribute('aria-label', label);
    pin.title = clientName(order);
    placeStreetPin(pin, order.destination, 0);
    const dishIcon = document.createElement('span');
    dishIcon.className = 'map-pin-dish';
    dishIcon.setAttribute('aria-hidden', 'true');
    dishIcon.textContent = order.restaurant.icon;
    const indicator = document.createElement('span');
    indicator.className = 'map-pin-stop';
    indicator.setAttribute('aria-hidden', 'true');
    const deadline = document.createElement('span');
    deadline.className = 'map-pin-deadline';
    deadline.hidden = true;
    deadline.setAttribute('aria-hidden', 'true');
    pin.append(clientAvatar(order), dishIcon, indicator, deadline);
    if (canChoose) {
      pin.addEventListener('click', () => selectOrder(order));
      for (const [event, highlighted] of [['mouseenter', true], ['mouseleave', false], ['focus', true], ['blur', false]]) {
        row.addEventListener(event, () => pin.classList.toggle('highlighted', highlighted));
        pin.addEventListener(event, () => row.classList.toggle('highlighted', highlighted));
      }
    }
    pins.append(pin);
  }
  $('order-list').replaceChildren(orderList);
  $('map-pins').replaceChildren(pins);
  placeClientPins();
  $('order-count').textContent = currentOrders().length;
  $('flash-notice').hidden = !flashOrder || Boolean(active);
  updateOrderSelection();
  updateUnlocks();
  updateDeadlines(now);
  showReviews($('round-reviews'));
}

function updateControls() {
  const playing = status === 'playing' || status === 'finishing' || status === 'starting';
  const daily = mode === 'daily';
  const rush = mode === 'rush';
  const express = mode === 'express';
  const fixed = isFixedChallenge();
  const full = !fixed && remainingOrders() === 0;
  journal.updatePlaying(playing);
  gameScreen.setPlaying(playing);
  updateJourney();
  const objective = nextObjective(progress, lifetimeDeliveryCredits());
  $('next-goal-title').textContent = objective.title;
  $('next-goal-copy').textContent = objective.text;
  $('next-goal-bar').max = objective.max;
  $('next-goal-bar').value = objective.value;
  const heroDriver = playing ? couriers.find(driver => driver.id === roundSettings.courier) : getCourier();
  $('hero-driver-portrait').dataset.courier = heroDriver.id;
  $('hero-driver-name').textContent = heroDriver.name;
  scenicJourney.update({playing,driver:heroDriver});
  tourPlay.update({playing});
  $('order-panel').classList.toggle('playing', playing);
  $('free-mode').setAttribute('aria-pressed', String(mode === 'free'));
  $('daily-mode').setAttribute('aria-pressed', String(daily || express));
  $('rush-mode').setAttribute('aria-pressed', String(rush));
  for (const id of ['free-mode', 'daily-mode', 'rush-mode', 'team', 'help']) $(id).disabled = playing;
  $('challenge-action').disabled = playing || full;
  $('express-action').disabled = playing;
  $('express-quick').disabled = playing;
  $('express-quick').hidden = !daily;
  $('start').disabled = playing || full;
  $('guide-launch').hidden = false;
  $('guide-launch').disabled = playing;
  $('replay').disabled = full;
  $('start').firstChild.nodeValue = full ? 'Quota du jour atteint ' : status === 'starting' ? 'Préparation… ' :
    playing ? 'Tournée en cours ' : express ? 'Jouer le défi express ' : rush ? 'Jouer le rush ' :
      isFirstGuide() ? 'Commencer le guide ' : status === 'finished' ? 'Rejouer ' : 'Jouer ';
  $('map-description').textContent = training ? 'Guide du livreur · entraînement' : express ? 'Défi express' : rush ? 'Rush de la plage' :
    daily ? `Défi du ${date.format(day)}` : 'Tournée libre';
  $('challenge-action').hidden = daily && playing;
  $('challenge-card').hidden = fixed;
  $('reward-card').hidden = fixed;
  $('delivery-rewards').hidden = fixed;
  $('intro-copy').textContent = express ? `${roundSettings.objective} Tu as 30 secondes. Le score se joue en pièces.` :
    rush ? 'Livre les trois commandes de la Plage à l’heure. Le score se joue en pièces.' :
    'Choisis un client sur la carte pour commencer.';
  $('rush-target').hidden = !rush || !rushInvite;
  if (rushInvite) $('rush-target').textContent = `Défi d’un ami · ${number.format(rushInvite.points)} pièces · ${rushInvite.punctual} / ${RUSH_ORDER_COUNT} à l’heure.`;
  $('speed-food').hidden = !daily;
  updateQuota();
  updateFullAction();
}

function setDay(value = new Date()) {
  day = value;
  dayKey = parisDay(value);
}

function reset(seed, driver = getCourier(), challengeDay = dayKey) {
  cargoDoor.reset();
  scenicJourney.start();
  tourPlay.start(training);
  seed ??= withLongerDeadlines(withMatchingMeals(EXPANDED_LOCAL_SEED_PREFIX + (mode === 'daily' ? `speed-food:${dayKey}` : 'les-pins')));
  courier = home;
  active = null;
  selectedOrder = null;
  groupCompanion = null;
  counterUsed = false;
  rushWave = 1;
  $('counter-offer').hidden = true;
  flashOrder = null;
  flashDelivered = false;
  itineraryAdvice = '';
  $('group-tip').hidden = true;
  onTimeByArea = {};
  score = 0;
  delivered = 0;
  onTimeDeliveries = 0;
  combo = 0;
  peakCombo = 0;
  roundRecord = training ? 0 : readBest();
  recordCelebrated = false;
  roundRecap.reset();
  clearTimeout(recordTimer);
  $('record-banner').hidden = true;
  roundReviews = {};
  unlocks = [];
  newLetters = [];
  liveCity?.npcLife?.reset();
  deliveryEffects.reset();
  showRegularReaction();
  lastClock = -1;
  feedbackStart = 0;
  feedbackLocation = null;
  $('feedback').hidden = true;
  $('coin-burst').hidden = true;
  $('map-reaction').hidden = true;
  const rush = mode === 'rush';
  const express = mode === 'express' ? expressChallenge(challengeDay) : null;
  const rushDay = rush ? rushInvite?.day ?? challengeDay : null;
  if (rush) seed = withMatchingMeals(RUSH_SEED_PREFIX + rushDay);
  if (express) seed = express.seed;
  if (isFixedChallenge()) driver = couriers[0];
  const scenario = localScenario(seed);
  if (chosenSunset === null) lightLevel = rush || scenario?.id === 'plage' ? Math.max(1, realLightLevel()) : realLightLevel();
  const nextSunset = chosenSunset ?? lightLevel >= .5;
  roundSettings = { mode, seed, scenario, total: progress.totalDelivered, remaining: remainingOrders(), courier: driver.id, speed: driver.speed };
  if (isFixedChallenge()) {
    orders = express?.orders ?? rushOrders(seed);
    roundSettings.rushDay = rushDay;
    roundSettings.objective = express?.objective;
    roundSettings.challengeRestaurants = new Set(orders.map(order => order.restaurant));
  } else {
    generateOrder = createOrderGenerator(seed);
    orders = initialOrders(generateOrder, roundSettings.total, roundSettings.remaining);
  }
  roundTrace = [];
  if (nextSunset !== sunset) {
    sunset = nextSunset;
    setView(view, camera, true);
  }
}

function showReady() {
  status = 'ready';
  training = false;
  guiding = false;
  $('delivery-guide').hidden = true;
  $('round-start-notice').hidden = true;
  trackRewardRound(null);
  reset();
  updateControls();
  renderOrders();
  updateScoreboard(0);
  reportReady();
  paint();
}

function switchMode(next) {
  if (status === 'playing' || status === 'finishing' || status === 'starting' || mode === next) return;
  mode = next;
  setDay();
  showReady();
}

function updateFullAction() {
  syncCargoControls();
  const button = $('full-action');
  button.hidden = status === 'playing';
  button.disabled = $('start').disabled;
  button.textContent = $('start').firstChild.nodeValue.trim();
}

const boardPosition = document.createComment('Carte');

// Vrai plein écran du navigateur (barre d'adresse et onglets masqués). Bouton caché là où l'API
// n'existe pas (Safari sur iPhone) ; Échap ou le même bouton en sortent.
function initScreenFullscreen() {
  const button = $('screen-fullscreen');
  const root = document.documentElement;
  const request = root.requestFullscreen ?? root.webkitRequestFullscreen;
  const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
  const current = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
  if (!request || !exit || (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) === false) return;
  const sync = () => {
    const on = Boolean(current());
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
    button.title = button.getAttribute('aria-label');
  };
  button.hidden = false;
  sync();
  button.addEventListener('click', () => {
    try {
      const result = current() ? exit.call(document) : request.call(root, { navigationUI: 'hide' });
      result?.catch?.(() => {});
    } catch {}
  });
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
}

function toggleFullMap() {
  if (mapDialog.open) {
    mapDialog.close();
    return;
  }
  const board = $('board');
  board.before(boardPosition);
  mapDialog.prepend(board);
  $('map-fullscreen').textContent = 'Quitter';
  $('map-fullscreen').setAttribute('aria-label', 'Quitter le plein écran');
  mapDialog.showModal();
  updateFullAction();
}

function startDriverTraining() {
  void tourSound.prepare();
  if (mapDialog.open) mapDialog.close();
  mode = 'free';
  setDay();
  training = true;
  guiding = true;
  trainingElapsed = 0;
  status = 'playing';
  const seed = withLongerDeadlines(withMatchingMeals(GUIDED_EXPANDED_LOCAL_SEED_PREFIX + 'les-pins'));
  reset(seed, couriers[0]);
  const generate = createOrderGenerator(seed);
  orders = initialOrders(generate, 0, 3);
  const first = orders[0];
  orders = orders.map(order => ({
    ...order, restaurant: first.restaurant, dish: first.dish,
  }));
  roundSettings.total = 0;
  roundSettings.remaining = 3;
  trackRewardRound(null);
  showPlan();
  updateControls();
  renderOrders();
  updateScoreboard(0);
  updateStatus('Guide du livreur · choisis Christian dans Clients.');
  startTime = performance.now();
  gameScreen.openOrders();
  paint();
}

async function exitDriverTraining(completed) {
  cancelAnimationFrame(frameId);
  clearTimeout(clockId);
  await commitProgress(state => {
    if (completed) state.driverGuideCompleted = 1;
    else state.guideDismissed = true;
  });
  gameScreen.closeAll();
  showReady();
  setZoom(1, courier, true);
}

async function start(practice = false) {
  if (status === 'playing' || status === 'finishing' || status === 'starting') return;
  if (isFirstGuide()) {
    driverGuide.open();
    return;
  }
  setDay();
  progress = { ...progress, ...readSavedProgress() };
  if (!isFixedChallenge() && remainingOrders() === 0) {
    showReady();
    return;
  }
  void tourSound.prepare();
  const shuffle = status === 'finished';
  status = 'starting';
  $('round-start-notice').hidden = true;
  updateControls();
  updateStatus('Préparation de ta tournée…');
  const driver = getCourier();
  const settings = { mode, total: progress.totalDelivered, remaining: remainingOrders(), courier: driver.id, mapVersion: MAP_VERSION, regulars: 3, grouped: true, local: true, counter: true, matchingMeals: true, longerDeadlines: true, challengeDay: rushInvite?.day ?? dayKey };
  const fixed = isFixedChallenge();
  let session;
  if (!practice) {
    try {
      session = await beginRewardRound(settings);
    } catch (error) {
      if (!fixed) {
        showReady();
        const signedOut = error.status === 401;
        const message = signedOut
          ? 'Connecte-toi avec ChatGPT pour recevoir les crédits de tes livraisons.'
          : error.status === 429 ? 'Patiente un instant, puis appuie de nouveau sur Jouer.'
            : 'Le service de remise est indisponible. Réessaie avant de démarrer une tournée avec crédits.';
        $('round-start-message').textContent = message;
        $('round-sign-in').hidden = !signedOut;
        $('round-start-notice').hidden = false;
        if (mapDialog.open) mapDialog.close();
        updateStatus(message);
        return;
      }
    }
  }
  status = 'playing';
  const practiceSeed = mode === 'free' ? COUNTER_SEED_PREFIX + (shuffle ? Math.random() : 'les-pins') : undefined;
  const seed = session?.seed ?? (practiceSeed ? withLongerDeadlines(withMatchingMeals(practiceSeed)) : undefined);
  guiding = false;
  reset(seed, driver, session?.day);
  trackRewardRound(session?.id, practice, fixed);
  updateControls();
  renderOrders();
  updateScoreboard(0);
  updateStatus(guiding ? 'Touche le portrait de Christian, puis Récupérer.' :
    roundSettings.objective ?? 'Touche un client pour tracer ton trajet.');
  gameScreen.closeAll();
  gameScreen.openOrders();
  startTime = performance.now();
  if(view==='plan')setZoom(1,courier,true);
  syncMapSize();
  paint();
  scheduleTick();
}

function selectOrder(order) {
  if (status !== 'playing' || active || !currentOrders().includes(order) || (guiding && order.regular?.id !== 'christian')) return;
  if (roundElapsed() >= roundDuration()) return;

  if (order === groupCompanion) {
    groupCompanion = null;
  } else if (order === selectedOrder) {
    selectedOrder = null;
    groupCompanion = null;
  } else if (availableCompanions().includes(order)) {
    groupCompanion = order;
  } else {
    selectedOrder = order;
    groupCompanion = null;
  }

  $('map-reaction').hidden = true;
  $('group-tip').hidden = true;
  showRegularReaction();
  document.querySelectorAll('.guide-target').forEach(target => target.classList.remove('guide-target'));
  if (guiding && !selectedOrder) {
    document.querySelectorAll(`[data-slot="${order.slot}"]`).forEach(target => target.classList.add('guide-target'));
  }
  updateOrderSelection();
  if (groupCompanion) {
    updateStatus(`Double livraison · ${clientName(selectedOrder)} puis ${clientName(groupCompanion)}.`);
  } else if (selectedOrder) {
    const pickup = `${clientName(selectedOrder)} · ${selectedOrder.dish} à récupérer chez ${getOrderNames(selectedOrder).restaurant}.`;
    updateStatus(availableCompanions().length ? `${pickup} Touche un client marqué + pour l’ajouter.` : pickup);
  } else {
    updateStatus('Touche un client sur la carte.');
  }
  paintStreets();
  if (selectedOrder) tourSound.effect('select');
  gameScreen.select(training && delivered === 1 && !groupCompanion);
}

function pickupSelection(restaurant = selectedOrder?.restaurant) {
  if (selectedOrder) dispatch(restaurant, groupCompanion ? [selectedOrder, groupCompanion] : undefined);
}

function dispatch(restaurant, sequence, detour = false) {
  tourPlay.depart();
  if (status !== 'playing' || active || !selectedOrder) return;
  cargoDoor.close(true);
  if (training && delivered === 1 && !groupCompanion) {
    updateStatus('Touche le deuxième client marqué + pour préparer la double livraison.');
    return;
  }
  const now = Math.floor(roundElapsed());
  if (now >= roundDuration()) return;
  const [order, companion] = sequence ?? [selectedOrder];
  if (order.slot === FLASH_SLOT) {
    const candidate = lastMinuteOrder(roundSettings.seed, orders, courier,
      roundSettings.total + delivered, roundSettings.speed, now);
    if (candidate?.destination !== order.destination || candidate.restaurant !== order.restaurant) {
      updateFlash(now);
      return;
    }
  }
  if (sequence && (!sequence.includes(selectedOrder) ||
    !availableCompanions().includes(order === selectedOrder ? companion : order))) return;
  const names = getOrderNames(order);
  if (restaurant !== order.restaurant) {
    updateStatus(`Mauvais restaurant. Récupère la commande ${order.slot} chez ${names.restaurant}.`);
    return;
  }
  const timing = companion
    ? groupedDeliveryTimes(courier, order, companion, now, roundSettings.speed)
    : deliveryTimes(courier, order, now, roundSettings.speed, detour);
  if (companion && (!timing || timing.secondEnd > roundDuration())) {
    updateMapPickup(now);
    updateStatus('Il reste trop peu de temps pour faire ces deux livraisons.');
    return;
  }
  if (!timing || ((detour || order.slot === FLASH_SLOT) && timing.end > roundDuration())) return;
  gameScreen.closeAll();
  const alternateGroup = companion ? groupedDeliveryTimes(courier, companion, order, now, roundSettings.speed) : null;
  const offer = !counterUsed && !companion && !detour && remainingOrders() >= 2
    ? counterOffer(roundSettings.seed, orders, order, courier, now, roundSettings.speed) : null;
  selectedOrder = null;
  groupCompanion = null;
  flashOrder = null;
  active = {
    order, companion, detour, alternateGroup, offer, origin: courier, start: now,
    ...timing,
    pickedUp: false,
  };
  if (training) startTime = performance.now() - now;
  $('route-phase').textContent = companion ? `Retrait de 2 commandes · ${names.restaurant}` :
    `Retrait · ${names.restaurant}`;
  updateStatus(companion ? `Un seul retrait chez ${names.restaurant}, puis ${clientName(order)} et ${clientName(companion)}.`
    : `En route vers ${names.restaurant} pour récupérer ${order.dish}.`);
  renderOrders(now);
  updateRouteProgress(now);
  paint();
  clearTimeout(clockId);
  frameId = requestAnimationFrame(tick);
}

function presentCounter(delivery, now) {
  const { offer, origin, order, start } = delivery;
  const { companion } = offer;
  if (!offer.shown) {
    offer.shown = true;
    counterUsed = true;
    $('counter-customer').textContent = `${companion.dish} à livrer · ${getOrderNames(companion).destination}`;
    $('counter-offer').hidden = false;
    $('route-phase').textContent = 'Au restaurant';
    updateStatus('Un deuxième plat est prêt au comptoir.');
    updateFullAction();
  }
  const seconds = Math.ceil((offer.expires - now) / 1000);
  if (seconds === offer.seconds) return;
  offer.seconds = seconds;
  const plan = groupedDeliveryTimes(origin, order, companion, start, roundSettings.speed, now);
  $('counter-clock').textContent = `${seconds} s`;
  $('counter-arrivals').textContent = `${arrivalText(order, plan.end, now)} · puis ${arrivalText(companion, plan.secondEnd, now)}`;
}

function chooseCounter(accept, leave = Math.floor(performance.now() - startTime)) {
  const delivery = active;
  if (!delivery?.offer?.shown) return;
  const { origin, order, start, offer } = delivery;
  const departure = Math.min(offer.expires, leave);
  const companion = accept && leave < offer.expires ? offer.companion : undefined;
  const plan = companion
    ? groupedDeliveryTimes(origin, order, companion, start, roundSettings.speed, departure)
    : deliveryTimes(origin, order, start, roundSettings.speed, false, departure);
  Object.assign(delivery, plan, { companion, leave: departure, pickup: departure, offer: null });
  $('counter-offer').hidden = true;
  if (companion) renderOrders(departure);
  paintStreets();
}

function showDeliveryFeedback(outcome, medal) {
  const feedback = $('feedback');
  $('feedback-icon').textContent = medal?.icon ?? outcome.review.icon;
  $('feedback-value').textContent = `+${number.format(outcome.points)}`;
  feedback.className = `feedback ${outcome.review.id}`;
  feedbackLocation = courier;
  placeFeedback();
  feedback.hidden = false;

  const burst = $('coin-burst');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  burst.hidden = reduceMotion || outcome.points === 0;
  if (burst.hidden) return;
  burst.replaceChildren(...[[-26, -35], [-13, -49], [2, -58], [17, -42], [30, -28]].map(([x, y], index) => {
    const coin = document.createElement('i');
    coin.className = 'coin coin-particle';
    coin.style.setProperty('--dx', `${x}px`);
    coin.style.setProperty('--dy', `${y}px`);
    coin.style.setProperty('--delay', `${index * 36}ms`);
    return coin;
  }));
  // Livraison à l'heure : pluie de confettis aux couleurs Speed Food.
  if (outcome.review.id === 'happy') {
    const colors = ['#ff7a2f', '#ffd36b', '#fff4df', '#2f8a62', '#ff7a2f'];
    for (let index = 0; index < 26; index += 1) {
      const piece = document.createElement('i');
      const angle = -Math.PI / 2 + (index / 25 - .5) * 2.8;
      const reach = 62 + (index * 37 % 7) * 11;
      piece.className = 'confetti-piece';
      piece.style.setProperty('--dx', `${Math.round(Math.cos(angle) * reach)}px`);
      piece.style.setProperty('--dy', `${Math.round(Math.sin(angle) * reach)}px`);
      piece.style.setProperty('--spin', `${(index % 2 ? 1 : -1) * (220 + index * 23)}deg`);
      piece.style.setProperty('--delay', `${index * 14}ms`);
      piece.style.background = colors[index % colors.length];
      burst.append(piece);
    }
  }
}

function showMapReaction(regular, line) {
  const bubble = $('map-reaction');
  if (!regular || !line) {
    bubble.hidden = true;
    return;
  }
  $('map-reaction-portrait').src = portraitImage(regular);
  $('map-reaction-name').textContent = regular.name;
  $('map-reaction-line').textContent = regular.id === 'alex' ? 'Merci, Loulou !' :
    regular.id === 'laurie' ? 'Mes sushis face à l’océan !' : line;
  bubble.hidden = false;
}

function explainGroup(delivery) {
  const alternative = delivery.alternateGroup;
  const first = delivery.order;
  const second = delivery.companion;
  const onTime = Number(delivery.end <= first.due) + Number(delivery.secondEnd <= second.due);
  if (!alternative) return onTime === 2 ? 'Deux commandes du comptoir livrées à l’heure !' :
    `Commande surprise livrée · ${onTime} / 2 à l’heure.`;
  const reverseOnTime = Number(alternative.end <= second.due) + Number(alternative.secondEnd <= first.due);
  const firstName = getOrderNames(second).destination;
  if (alternative.secondEnd <= roundDuration() && reverseOnTime > onTime) {
    return `En livrant ${firstName} en premier, ${reverseOnTime === 2 ? 'les deux commandes seraient arrivées à l’heure' : 'une commande de plus serait arrivée à l’heure'}.`;
  }
  const saved = Math.floor((delivery.secondEnd - alternative.secondEnd) / 1000);
  if (reverseOnTime === onTime && saved >= 1) {
    return `En commençant par ${firstName}, tu aurais gagné ${saved} s avec le même nombre de livraisons à l’heure.`;
  }
  return onTime === 2 ? 'Un seul retrait et deux commandes à l’heure. Bien joué !' :
    'L’autre ordre de passage aurait donné le même résultat ou moins de commandes à l’heure.';
}

function travelPhase(delivery, now) {
  const elapsed = now - delivery.pickup;
  const duration = delivery.end - delivery.pickup;
  const journey = delivery.journey;
  if (!journey?.delay) return elapsed / duration;
  const wait = Math.min(journey.delay, Math.max(0, elapsed - journey.halt));
  return (elapsed - wait) / (duration - journey.delay);
}

async function complete(delivery) {
  const outcome = deliveryOutcome(delivery.end, delivery.order.due, combo, delivery.order.restaurant.bonus);
  const area = neighborhoodFor(delivery.order.destination);
  const fixed = isFixedChallenge();
  const recorded = fixed || training ? { bonus: 0, unlocks: [], reaction: delivery.order.regular?.reactions[0] } : await commitProgress(state => {
    const before = state.totalDelivered;
    const result = recordDelivery(state, dayKey, mode, outcome, score);
    if (!result) return null;
    let badge = null;
    if (area) {
      state.badges ??= {};
      const visits = state.badges[area.id] ?? 0;
      state.badges[area.id] = Math.min(visits + 1, BADGE_GOAL);
      if (visits === BADGE_GOAL - 1) badge = area.badge;
      if (roundSettings.scenario === area) {
        const activity = dailyActivity(state, dayKey);
        activity.localDelivered = Math.min(MISSION_GOAL, (activity.localDelivered ?? 0) + 1);
      }
    }
    const regular = delivery.order.regular;
    const visits = state.regulars?.[regular?.id] ?? 0;
    const reaction = regular?.reactions[Math.min(visits, regular.reactions.length - 1)];
    const letter = recordRegularDelivery(state, regular) ? regular : null;
    const newRestaurants = restaurants.slice(openRestaurantCount(before), openRestaurantCount(state.totalDelivered));
    const newCouriers = couriers.filter(courier => before < courier.unlock && courier.unlock <= state.totalDelivered);
    return {
      ...result,
      letter,
      reaction,
      opened: newRestaurants.map(restaurant => restaurants.indexOf(restaurant)),
      unlocks: [
        ...newRestaurants.map(restaurant => restaurant[mode === 'daily' ? 'daily' : 'general']),
        ...newCouriers.map(courier => courier.name),
        ...(badge ? [`Écusson ${badge}`] : []),
      ],
    };
  });
  if (!recorded) {
    await finish(delivery.end);
    return;
  }

  guiding = false;
  tourSound.effect('delivered');
  showRegularReaction(delivery.order.regular, recorded.reaction);
  if(!training)scenicJourney.remember(delivery.order.destination);
  const encounter=!training?humanHub.remember(delivery.order.regular,progress.regulars?.[delivery.order.regular?.id]??1):null;
  const oldMedal = medalFor(peakCombo);
  combo = outcome.combo;
  peakCombo = Math.max(combo, peakCombo);
  const medal = medalFor(peakCombo);
  const reachedMedal = medal && medal !== oldMedal ? medal : null;
  score += outcome.points;
  delivered += 1;
  if (!training) roundRecap.record({
    order: delivery.order, companion: delivery.companion, points: outcome.points,
    happy: outcome.review.id === 'happy', early: Math.floor((delivery.order.due - delivery.end) / 1000),
    area: area?.name, place: getOrderNames(delivery.order).destination, client: clientName(delivery.order),
  });
  if (!training && roundRecord > 0 && !recordCelebrated && score > roundRecord) {
    recordCelebrated = true;
    tourSound.effect('record');
    $('record-banner-value').textContent = `${number.format(score)} pièces · ancien record ${number.format(roundRecord)}`;
    $('record-banner').hidden = false;
    clearTimeout(recordTimer);
    recordTimer = setTimeout(() => { $('record-banner').hidden = true; }, 2800);
  }
  if (outcome.review.id === 'happy') onTimeDeliveries += 1;
  if (training) trainingElapsed = delivery.end;
  if (delivery.order.slot === FLASH_SLOT) flashDelivered = true;
  if (delivery.itineraryAdvice) {
    itineraryAdvice = delivery.itineraryAdvice;
    $('group-tip').textContent = itineraryAdvice;
    $('group-tip').hidden = false;
  }
  roundTrace.push({
    slot: delivery.order.slot, at: delivery.start, carry: delivery.companion?.slot,
    detour: delivery.detour || undefined, leave: delivery.leave,
  });
  if (!training) recordRewardDelivery(roundTrace);
  const { delay } = outcome;
  const review = customerReview(outcome.review, roundSettings.courier);
  roundReviews[review.id] = (roundReviews[review.id] ?? 0) + 1;
  if (area && outcome.review.id === 'happy') onTimeByArea[area.id] = (onTimeByArea[area.id] ?? 0) + 1;
  unlocks.push(...recorded.unlocks);
  if (recorded.letter) newLetters.push(recorded.letter);
  const left = fixed ? fixedOrderCount() - delivered : remainingOrders();
  orders = fixed || training ? orders.filter(order => order !== delivery.order) :
    replaceOrder(generateOrder, orders, delivery.order, delivery.end,
      roundSettings.total + delivered, roundSettings.remaining - delivered);
  const companion = left > 0 ? delivery.companion : null;
  active = companion ? {
    order: companion, origin: courier, start: delivery.end, pickup: delivery.end,
    end: delivery.secondEnd, journey: delivery.secondJourney, pickedUp: true, loaded: true,
    itineraryAdvice: explainGroup(delivery),
  } : null;
  if (!active) orders = orders.slice(0, left);
  tourPlay.delivered(delivery.order,outcome.review.id==='happy',encounter,!active,`${delivery.end}:${delivery.order.slot}`);
  if (active) $('route-phase').textContent = `Livraison 2 / 2 · ${getOrderNames(companion).destination}`;
  showDeliveryFeedback({ ...outcome, review }, reachedMedal);
  showMapReaction(delivery.order.regular, recorded.reaction);
  liveCity?.npcLife?.deliver(delivery.order,courier,roundSettings.courier,undefined,!active);
  deliveryEffects.arrive(delivery.order);
  deliveryEffects.open(recorded.opened ?? []);
  if(!active)cargoDoor.deliver();
  feedbackStart = delivery.end;
  const timing = delay ? `Livrée avec ${delay} s de retard.` : 'Livrée à l’heure !';
  const news = recorded.unlocks.length ? ` Nouveau dans l’équipe · ${recorded.unlocks.join(' et ')}.` : '';
  const tokens = recorded.tokens ? ` +${recorded.tokens} jeton${recorded.tokens === 1 ? '' : 's'} d’équipe.` : '';
  const bonus = recorded.bonus ? ` Défi réussi · +${recorded.bonus} jetons.` : '';
  const letter = recorded.letter ? ` ✉ ${recorded.letter.name} t’a laissé un mot dans le carnet.` :
    delivery.order.regular ? ` ${delivery.order.regular.name} a reçu sa commande.` : '';
  const award = reachedMedal ? ` ${reachedMedal.icon} Médaille ${reachedMedal.name} !` : '';
  const next = companion ? ` Prochain arrêt · ${clientName(companion)}.` : '';
  updateStatus(`${review.icon} ${timing} +${number.format(outcome.points)} pièce${outcome.points === 1 ? '' : 's'}.${tokens}${award}${news}${bonus}${letter}${next}`);
  renderOrders(delivery.end);
  if (!active && left > 0) gameScreen.newOrders();
  updateRouteProgress(delivery.end);
  updateScoreboard(delivery.end);
  updateQuota();
  paint();
  if (training) {
    if (delivered === 1) {
      driverGuide.delivered({ ...outcome, review }, delivered);
      return;
    }
    if (!left) {
      showReady();
      driverGuide.delivered({ ...outcome, review }, 3);
      return;
    }
  }
  if (!left) await finish(delivery.end, !$('map-reaction').hidden);
  else scheduleTick();
}

function scheduleTick() {
  if (active) frameId = requestAnimationFrame(tick);
  else clockId = setTimeout(() => tick(performance.now()), 125);
}

function tick(timestamp) {
  const now = Math.max(0, Math.min(roundElapsed(timestamp), roundDuration()));
  const clockStep = Math.floor(now / 1000);
  if (!training && !isFixedChallenge() && (lastClock !== clockStep || (active && now >= active.end)) && parisDay() !== dayKey) {
    void finish(now);
    return;
  }
  if (mode === 'rush') {
    const wave = Math.min(RUSH_ORDER_COUNT, 1 + Math.floor(now / RUSH_WAVE_INTERVAL));
    if (wave > rushWave) {
      rushWave = wave;
      renderOrders(now);
      gameScreen.newOrders();
      tourSound.effect('order');
      if (!active && !selectedOrder) updateStatus('Une nouvelle commande vient d’arriver.');
    }
  }
  if (active?.offer && now >= active.pickup) {
    if (now < active.offer.expires) {
      courier = interpolate(active.origin, active.order.restaurant, 1, active.order.mapVersion);
      presentCounter(active, Math.floor(now));
      moveCar();
      if (lastClock !== clockStep) {
        lastClock = clockStep;
        updateScoreboard(now);
        updateDeadlines(now);
      }
      scheduleTick();
      return;
    }
    if (active.offer.shown) chooseCounter(false, active.offer.expires);
    else active.offer = null;
  }
  if (active) {
    const delivery = active;
    const from = delivery.loaded ? delivery.origin : delivery.order.restaurant;
    if (now >= delivery.end) {
      const arrival = interpolate(from, delivery.order.destination, 1, delivery.order.mapVersion, delivery.journey);
      courier = { ...delivery.order.destination, angle: arrival.angle };
      void complete(delivery);
      return;
    } else if (now >= delivery.pickup) {
      if (!delivery.pickedUp) {
        delivery.pickedUp = true;
        tourSound.effect('pickup');
        carHopAt = performance.now();
        const names = getOrderNames(delivery.order);
        $('route-phase').textContent = delivery.companion ? `Livraison 1 / 2 · ${names.destination}` :
          `${delivery.detour ? 'Détour' : 'Livraison'} · ${names.destination}`;
        showGuideStep();
        updateStatus(delivery.companion ? `Deux commandes à bord. Première livraison chez ${names.destination}.` :
          `Commande récupérée chez ${names.restaurant}. Direction ${names.destination}.`);
        updateOrderSelection();
        paintStreets();
      }
      courier = interpolate(from, delivery.order.destination, travelPhase(delivery, now), delivery.order.mapVersion, delivery.journey);
    } else {
      courier = interpolate(delivery.origin, delivery.order.restaurant, (now - delivery.start) / (delivery.pickup - delivery.start), delivery.order.mapVersion);
    }
    updateRouteProgress(now);
    moveCar();
  }
  if (lastClock !== clockStep) {
    lastClock = clockStep;
    updateScoreboard(now);
    updateFlash(now);
    updateDeadlines(now);
  }
  if (feedbackStart && now - feedbackStart > 2600) {
    $('feedback').hidden = true;
    $('coin-burst').hidden = true;
    $('map-reaction').hidden = true;
    feedbackStart = 0;
    feedbackLocation = null;
  }
  if (now >= roundDuration()) void finish(now);
  else scheduleTick();
}

async function finish(now, showArrival = false) {
  if (status !== 'playing') return;
  gameScreen.closeOrders();
  tourSound.effect('finish');
  cancelAnimationFrame(frameId);
  clearTimeout(clockId);
  finishRewardRound();
  status = 'finishing';
  updateFullAction();
  flashOrder = null;
  guiding = false;
  active = null;
  $('counter-offer').hidden = true;
  selectedOrder = null;
  const rush = mode === 'rush';
  const express = mode === 'express';
  const fixed = isFixedChallenge();
  const tokens = fixed ? 0 : teamTokensFor(score);
  const punctual = roundReviews.happy ?? 0;
  let personalBest = false;
  let unlockedCoast = false;
  await commitProgress(state => {
    personalBest = score > readBest(state);
    saveBest(state);
    if (rush && punctual === RUSH_ORDER_COUNT && !state.owned.includes(coastSkin)) {
      state.owned.push(coastSkin);
      unlockedCoast = true;
    }
  });
  if (showArrival) await new Promise(resolve => setTimeout(resolve, 1250));
  status = 'finished';
  const full = !fixed && remainingOrders() === 0;
  orders = [];
  $('feedback').hidden = true;
  $('coin-burst').hidden = true;
  $('map-reaction').hidden = true;
  feedbackLocation = null;
  updateControls();
  renderOrders(now);
  updateScoreboard(now);
  updateStatus(full ? 'Toutes les commandes du jour ont été livrées.' : 'Tournée terminée. Prêt à repartir ?');
  paint();
  $('result-total').textContent = number.format(score);
  $('result-record').hidden = !personalBest;
  $('result-deliveries').textContent = number.format(delivered);
  $('result-punctuality').textContent = delivered ? `${Math.round(onTimeDeliveries / delivered * 100)} %` : '—';
  $('result-average').textContent = delivered ? number.format(Math.round(score / delivered * 100) / 100) : '—';
  $('result-details').textContent = fixed ? `${punctual} / ${fixedOrderCount()} livrées à l’heure` :
    `${tokens} jeton${tokens === 1 ? '' : 's'} d’équipe gagné${tokens === 1 ? '' : 's'}`;
  $('result-rush').hidden = !rush;
  if (rush) {
    const target = rushInvite ? `Ton ami a marqué ${number.format(rushInvite.points)} pièces et livré ${rushInvite.punctual} / ${RUSH_ORDER_COUNT} à l’heure.` : '';
    const reward = unlockedCoast ? 'Finition Pilote de la côte débloquée dans Équipe.' :
      punctual < RUSH_ORDER_COUNT && !progress.owned.includes(coastSkin) ? 'Livre les trois commandes à l’heure pour débloquer Pilote de la côte.' : '';
    $('result-rush').textContent = [target, reward].filter(Boolean).join(' ');
    $('result-rush').hidden = !target && !reward;
  }
  if (express) {
    $('result-rush').hidden = false;
    $('result-rush').textContent = punctual === EXPRESS_ORDER_COUNT ? 'Défi express réussi !' :
      'Relance le défi pour livrer les deux commandes à l’heure.';
  }
  $('rush-share').hidden = true;
  $('rush-share-status').textContent = '';
  $('share').textContent = rush ? 'Bats ma tournée' : 'Partager le score';
  $('share').hidden = express;
  $('share').disabled = rush && delivered === 0;
  const medal = medalFor(peakCombo);
  const next = nextMedal(peakCombo);
  $('result-medal').hidden = fixed || delivered === 0;
  $('medal-icon').textContent = medal?.icon ?? '⚡';
  $('medal-title').textContent = medal ? `Médaille ${medal.name}` : 'Objectif Bronze';
  const [notedArea] = neighborhoods.map(area => ({ ...area, count: onTimeByArea[area.id] ?? 0 }))
    .sort((a, b) => b.count - a.count);
  $('medal-message').textContent = medal && notedArea.count
    ? `Bien joué ! Tu as livré ${notedArea.count} commande${notedArea.count > 1 ? 's' : ''} à l’heure · ${notedArea.name}. L’équipe Speed Food pouvait compter sur toi.`
    : medal?.message ?? 'Chaque livraison compte pour l’équipe Speed Food. En route pour le bronze !';
  $('medal-details').textContent = next
    ? `Série max ×${peakCombo} · ${next.name} à ×${next.goal}`
    : `Série max ×${peakCombo}`;
  roundRecap.render(training);
  showReviews($('result-reviews'));
  $('result-quota').hidden = !full;
  $('result-challenge').hidden = mode !== 'daily' && !unlocks.length;
  const challenge = mode === 'daily' ? $('challenge-progress').textContent : '';
  $('result-challenge').textContent = [challenge, unlocks.length ? `Nouveautés · ${unlocks.join(', ')}` : ''].filter(Boolean).join(' · ');
  const recap = $('result-itinerary');
  recap.textContent = itineraryAdvice;
  recap.hidden = !itineraryAdvice;
  $('result-local-story').hidden = $('local-mission-story').hidden;
  const letters = $('result-letters');
  letters.hidden = newLetters.length === 0;
  if (newLetters.length) {
    letters.textContent = newLetters.length === 1 ? `Lire le mot de ${newLetters[0].name} ↓` : 'Lire les nouveaux mots ↓';
  }
  scenicJourney.finish(delivered);
  tourPlay.finish(delivered);
  storyShare.setRound({ score, delivered, onTime: onTimeDeliveries, combo: peakCombo, driver: roundSettings.courier, color: getSkin().color, premium: hasPremiumCar(), scene: captureGameScene(), mode, nickname: $('stats-nickname').value.trim() });
  showResultWhenAvailable();
}

function showResultWhenAvailable() {
  if (status !== 'finished' || $('result-dialog').open) return;
  const blocker = document.querySelector('dialog[open]');
  if (blocker) { blocker.addEventListener('close', showResultWhenAvailable, { once: true }); return; }
  if (gameScreen.panelOpen()) { document.addEventListener('game-panel-closed', showResultWhenAvailable, { once: true }); return; }
  $('result-dialog').showModal();
}

function showBadges() {
  const options = neighborhoods.map(area => {
    const delivered = progress.badges?.[area.id] ?? 0;
    const equipped = progress.badge === area.id;
    const option = document.createElement('div');
    option.className = 'skin';
    const name = document.createElement('span');
    name.className = 'skin-name';
    const symbol = document.createElement('span');
    symbol.className = 'badge-mark';
    symbol.style.setProperty('--badge', area.color);
    symbol.textContent = area.symbol;
    symbol.setAttribute('aria-hidden', 'true');
    name.append(symbol, area.badge);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    button.disabled = delivered < BADGE_GOAL;
    button.textContent = delivered < BADGE_GOAL ? `${delivered} / ${BADGE_GOAL}` : equipped ? 'Retirer' : 'Équiper';
    button.setAttribute('aria-label', `${area.badge} · ${button.textContent}`);
    button.addEventListener('click', async () => {
      await commitProgress(state => {
        if ((state.badges?.[area.id] ?? 0) >= BADGE_GOAL) state.badge = state.badge === area.id ? null : area.id;
      });
      $('team-message').textContent = progress.badge === area.id ? `Écusson équipé · ${area.badge}` : 'Écusson retiré.';
      paint();
      showBadges();
      $('team-dialog').querySelector('.icon-close').focus();
    });
    option.append(name, button);
    return option;
  });
  $('badge-options').replaceChildren(...options);
}

function setAndyCarAngle(angle) {
  drawAndyCarPreview($('andy-car-preview'), angle);
  for (const button of $('andy-car-dialog').querySelectorAll('[data-car-angle]')) {
    button.setAttribute('aria-pressed', String(button.dataset.carAngle === angle));
  }
}

function openAndyCar() {
  setAndyCarAngle('front');
  $('andy-car-dialog').showModal();
}

function showTeam() {
  const fleet = document.createDocumentFragment();
  const earned = lifetimeDeliveryCredits();
  const equippedCourier = getCourier().id;
  for (const courier of couriers) {
    const premium = Boolean(courier.unlockCredits);
    const locked = !courierUnlocked(courier, progress.totalDelivered, earned);
    const equipped = equippedCourier === courier.id;
    const option = document.createElement('div');
    option.className = 'skin';
    option.classList.toggle('premium-courier', premium);
    const description = document.createElement('div');
    description.className = 'courier-details';
    const name = document.createElement('span');
    name.textContent = courier.name;
    if (premium) {
      const badge = document.createElement('small');
      badge.className = 'courier-premium-label';
      badge.textContent = 'Premium';
      name.append(' ', badge);
    }
    const detail = document.createElement('small');
    const speedBonus = Math.round((courier.speed - 1) * 100);
    detail.textContent = premium ? 'Avis en cas de retard · 😐 devient 😊 · 😠 devient 😐' :
      speedBonus ? `Vitesse +${speedBonus} %` : 'Livreur de départ';
    description.append(name, detail);
    if (premium) {
      const carNote = document.createElement('small');
      carNote.className = 'premium-car-note';
      carNote.textContent = 'Voiture exclusive · Orange cuivré, toit noir et liseré or';
      description.append(carNote);
    }
    if (premium && locked) {
      const progress = document.createElement('progress');
      progress.max = courier.unlockCredits;
      if (earned !== null) progress.value = earned;
      progress.setAttribute('aria-label', 'Progression pour débloquer Andy');
      const goal = document.createElement('small');
      const target = number.format(courier.unlockCredits);
      goal.textContent = earned === null ? `Objectif ${target} crédits de livraison cumulés` :
        `${number.format(earned)} / ${target} crédits de livraison cumulés`;
      description.append(progress, goal);
    }
    const button = document.createElement('button');
    button.className = 'secondary';
    button.type = 'button';
    button.disabled = locked || equipped;
    button.textContent = equipped ? 'En service' : !locked ? 'Choisir' : premium ? 'Verrouillé' : `${courier.unlock} livraisons`;
    button.setAttribute('aria-label', `${courier.name} · ${button.textContent}`);
    button.addEventListener('click', async () => {
      await commitProgress(state => {
        if (courierUnlocked(courier, state.totalDelivered, lifetimeDeliveryCredits())) state.courier = courier.id;
      });
      $('team-message').textContent = `${getCourier().name} est en service.`;
      showTeam();
      paint();
      $('team-dialog').querySelector('.icon-close').focus();
    });
    const identity = document.createElement('div');
    identity.className = 'courier-identity';
    const portrait = document.createElement('span');
    portrait.className = 'courier-portrait';
    portrait.dataset.courier = courier.id;
    portrait.setAttribute('aria-hidden', 'true');
    identity.append(portrait, description);
    option.append(identity);
    if (premium) {
      const actions = document.createElement('div');
      actions.className = 'courier-actions';
      const preview = document.createElement('button');
      preview.className = 'secondary car-preview-button';
      preview.type = 'button';
      preview.textContent = 'Voir la voiture';
      preview.setAttribute('aria-haspopup', 'dialog');
      preview.setAttribute('aria-controls', 'andy-car-dialog');
      preview.addEventListener('click', openAndyCar);
      actions.append(button, preview);
      option.append(actions);
    } else {
      option.append(button);
    }
    fleet.append(option);
  }
  $('courier-options').replaceChildren(fleet);

  $('team-balance').textContent = `${number.format(progress.balance)} jetons disponibles`;
  const options = document.createDocumentFragment();
  for (const skin of skins) {
    const owned = progress.owned.includes(skin.id);
    const equipped = progress.skin === skin.id;
    const option = document.createElement('div');
    option.className = 'skin';
    const name = document.createElement('span');
    name.className = 'skin-name';
    const sample = document.createElement('span');
    sample.className = 'skin-sample';
    sample.style.background = skin.color;
    sample.setAttribute('aria-hidden', 'true');
    name.append(sample, skin.name);

    const button = document.createElement('button');
    button.className = 'secondary';
    button.type = 'button';
    const rushReward = skin.id === coastSkin;
    button.disabled = equipped || (!owned && (rushReward || progress.balance < skin.cost));
    button.textContent = equipped ? 'Équipé' : owned ? 'Équiper' : rushReward ? 'Rush · 3 à l’heure' : `${skin.cost} jetons`;
    button.addEventListener('click', async () => {
      const equipped = await commitProgress(state => {
        if (!state.owned.includes(skin.id)) {
          if (rushReward || state.balance < skin.cost) return false;
          state.balance -= skin.cost;
          state.owned.push(skin.id);
        }
        state.skin = skin.id;
        return true;
      });
      $('credit-count').textContent = number.format(progress.balance);
      $('team-message').textContent = equipped ? `Finition équipée · ${skin.name}` : 'Jetons insuffisants.';
      showTeam();
      paint();
      $('team-dialog').querySelector('.icon-close').focus();
    });
    option.append(name, button);
    options.append(option);
  }
  $('team-options').replaceChildren(options);
  showBadges();
}

async function shareScore() {
  if (mode === 'rush') {
    const url = new URL('/', location.origin);
    url.searchParams.set('rush', roundSettings.rushDay);
    url.searchParams.set('pieces', score);
    url.searchParams.set('heure', roundReviews.happy ?? 0);
    const link = $('rush-link');
    const status = $('rush-share-status');
    const text = `Bats ma tournée ! ${number.format(score)} pièces et ${roundReviews.happy ?? 0} / ${RUSH_ORDER_COUNT} livraisons à l’heure au Rush de la plage.`;
    link.value = url.href;
    $('rush-share').hidden = false;
    status.textContent = '';
    try {
      if (navigator.share) await navigator.share({ title: 'Tournée Express', text, url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        status.textContent = 'Lien copié.';
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
      link.focus();
      link.select();
      status.textContent = 'Tu peux copier le lien ci-dessus.';
    }
    return;
  }
  const text = mode === 'daily'
    ? `J’ai gagné ${number.format(score)} pièces au défi Speed Food du ${date.format(day)}. À ton tour !`
    : `J’ai livré ${delivered} commandes et gagné ${number.format(score)} pièces. Rejoins ma tournée sur Tournée Express !`;
  void openInviteDialog(text);
}

function captureGameScene(){
  try{moveCar(false);const source=useLiveCity?(webglCity?liveCanvas:perspectiveCanvas):canvas;const shot=document.createElement('canvas');shot.width=source.width;shot.height=source.height;const ctx=shot.getContext('2d');ctx.drawImage(source,0,0);if(useLiveCity)ctx.drawImage($('ambient-life'),0,0,shot.width,shot.height);return shot;}catch{return null;}
}

// Entre deux livraisons, propose discrètement de rouvrir Clients. Aucun effet sur le chrono ni sur les gains.
function syncNextClient() {
  const button = $('map-next');
  const show = status === 'playing' && !training && !active && !selectedOrder && currentOrders().length > 0;
  button.hidden = !show;
  if (show) button.textContent = delivered ? 'Client suivant' : 'Choisir un client';
  return show;
}

function syncCargoControls() {
  const next = syncNextClient();
  const button=$('map-trunk');
  button.hidden=view!=='3d'||Boolean(active)||Boolean(selectedOrder)||training||next;
}
function sizeBuffer(target, bufferWidth, bufferHeight) {
  const changed = target.width !== bufferWidth || target.height !== bufferHeight;
  if (target.width !== bufferWidth) target.width = bufferWidth;
  if (target.height !== bufferHeight) target.height = bufferHeight;
  return changed;
}
// redraw : true (toujours), false (le dessin suit juste après), 'changed' (seulement si un tampon a changé).
function resizeMap(displayWidth, displayHeight, redraw = true) {
  if (!displayWidth || !displayHeight) return;
  mapSize = { width: displayWidth, height: displayHeight };
  clientPinSize = 0;
  mapAspect = displayWidth / displayHeight;
  syncOverviewProjection();
  const pixelRatio = gameSettings.ratio(displayWidth, displayHeight);
  let changed = sizeBuffer(canvas, Math.round(displayWidth * pixelRatio), Math.round(displayHeight * pixelRatio));
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  // Tampon 3D : n'écrire que la dimension qui change (chaque écriture, même identique, peut
  // réallouer le tampon WebGL et attendre la fin de l'image en cours sur certains navigateurs).
  changed = sizeBuffer(liveCanvas, Math.round(displayWidth * pixelRatio), Math.round(displayHeight * pixelRatio)) || changed;
  changed = sizeBuffer(perspectiveCanvas, liveCanvas.width, liveCanvas.height) || changed;
  if (redraw === 'changed') redraw = changed;
  if (useLiveCity) { if (redraw) refreshLiveMap(); else { updateLiveCamera(); reprojectMapPins(); } }
  else { reprojectMapPins(); if (redraw) paint(); }
}
// Au départ d'une tournée, la rangée du bouton « Jouer » disparaît et la carte grandit. Sans cette
// lecture, le jeu dessinait d'abord une image à l'ancienne taille, aussitôt jetée, et le redimensionnement
// qui suivait devait attendre qu'elle soit finie. On prend donc la nouvelle taille avant de dessiner ;
// l'observateur de taille, qui la voit ensuite, n'a plus rien à refaire.
let syncedMapSize = null;
function syncMapSize() {
  const style = getComputedStyle(mapContent);
  const displayWidth = parseFloat(style.width), displayHeight = parseFloat(style.height);
  if (!displayWidth || !displayHeight || (displayWidth === mapSize.width && displayHeight === mapSize.height)) return;
  syncedMapSize = { width: displayWidth, height: displayHeight };
  resizeMap(displayWidth, displayHeight, false);
}
const gameSettings = initGameSettings(() => resizeMap(mapSize.width, mapSize.height));
const gameScreen = initGameScreen();
const humanHub=initHumanHub({playing:()=>['playing','starting','finishing'].includes(status),open:view=>gameScreen.open(view),repaint:stage=>{liveCity?.setCommunityStage?.(stage);paint();},startFriend(){switchMode('rush');gameScreen.open('tour');},invite:()=>void openInviteDialog()});
const scenicJourney=initScenicJourney({open:(view,button)=>gameScreen.open(view,button),share:()=>{gameScreen.closeAll();$('story-open').click();}});
const tourPlay=initTourPlay({open:(view,button)=>gameScreen.open(view,button),reply:(id,index)=>humanHub.reply(id,index),sound:kind=>tourSound.effect(kind)});
const ambientMotion=createSceneryMotion({reduced:()=>reducedMotion.matches,enabled:()=>useLiveCity&&!gameSettings.stillScenery()&&streetZoom>.38&&!active&&!document.querySelector('dialog[open]')&&!gameScreen.panelOpen(),draw:()=>moveCar(false)});
const cargoDoor = createCargoDoor({
  draw(){moveCar(false);},
  reduced:()=>reducedMotion.matches,
  changed(open,handingOver){
    const label=open?'Fermer le coffre':'Ouvrir le coffre';
    $('map-trunk').textContent=label;$('map-trunk').setAttribute('aria-label',label);
    $('trunk-notice').hidden=!open;
    $('trunk-notice').textContent=handingOver?'Coffre ouvert · Commande remise':'Coffre ouvert';
  },
});
const deliveryEffects = initDeliveryEffects({
  project(element, point, elevation = 0) { placeOnMap(element, point, elevation); },
  frontage(point) { return useLiveCity ? liveCity.facades.get(point) : null; },
  restaurants, destinations,
  inScene:()=>useLiveCity,
  reduced:()=>reducedMotion.matches,
});
const storyShare = initStoryShare({ drawCar: (canvas, data) => drawAndyCarPreview(canvas, 'front', data) });
const journal = initJournal(placeOnMap, {
  onRead: () => gameScreen.open('stories'),
  onMap: () => gameScreen.closeAll(),
  onExplore: () => gameScreen.togglePlaces(),
});
const renderRegulars = initRegularsJournal(id => {
  const order = currentOrders().find(item => item.regular?.id === id);
  if (order) { selectOrder(order); gameScreen.closeAll(); }
});
const tourSound = initTourSound($('tour-sound'));
$('start').addEventListener('click', () => void start());
$('map-fullscreen').addEventListener('click', toggleFullMap);
mapDialog.addEventListener('close', () => {
  boardPosition.replaceWith($('board'));
  $('map-fullscreen').textContent = 'Plein écran';
  $('map-fullscreen').removeAttribute('aria-label');
  $('map-fullscreen').focus({ preventScroll: true });
});
$('full-action').addEventListener('click', () => void start());
$('map-3d').addEventListener('click', () => {
  if (view === 'plan') changeZoom(1);
});
$('map-plan').addEventListener('click', () => { planChosen = true; showPlan(); });
$('story-map').addEventListener('click', () => setZoom(0));
$('map-turn').addEventListener('click', () => setView('3d', 1 - camera));
$('map-light').addEventListener('click', () => {
  // Heure réelle → Plein jour → Lumière dorée → Heure réelle.
  if (chosenSunset === null) chosenSunset = false;
  else if (!chosenSunset) chosenSunset = true;
  else chosenSunset = null;
  lightLevel = chosenSunset === null ? realLightLevel() : Number(chosenSunset);
  sunset = lightLevel >= .5;
  try { if (chosenSunset === null) localStorage.removeItem('tournee-express-light'); else localStorage.setItem('tournee-express-light', chosenSunset ? 'dusk' : 'day'); } catch {}
  if (status !== 'playing') updateStatus(chosenSunset === null ? `Lumière à l’heure réelle · ${realLightLabel(lightLevel)}.` : chosenSunset ? 'Lumière dorée.' : 'Plein jour.');
  setView('3d', camera, true);
});
$('map-zoom-in').addEventListener('click', () => changeZoom(1));
$('map-zoom-out').addEventListener('click', () => changeZoom(-1));
installMapGestures();
new ResizeObserver(([entry]) => {
  const { width: displayWidth, height: displayHeight } = entry.contentRect;
  const synced = syncedMapSize;
  syncedMapSize = null;
  // Taille déjà prise au départ (le style calculé est arrondi au millième de pixel) : mise à jour exacte, sans redessiner.
  const same = synced && Math.abs(synced.width - displayWidth) < .01 && Math.abs(synced.height - displayHeight) < .01;
  resizeMap(displayWidth, displayHeight, same ? 'changed' : true);
}).observe(mapContent);
liveCanvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  webglCity = null;
  if (view === '3d') setView(view, camera, true);
});
liveCanvas.addEventListener('webglcontextrestored', () => {
  webglAttempted = false;
  if (view === '3d') setView(view, camera, true);
});
$('restaurant-directory-panel').open = !compactGame.matches;
$('map-follow').addEventListener('click', () => {
  if (followCourier) setZoom(0);
  else setZoom(1, courier, true);
});
$('practice').addEventListener('click', () => void start(true));
$('guide-launch').addEventListener('click', () => {
  driverGuide.open();
});
$('end-round').addEventListener('click', () => {
  if (status === 'playing' && !active) void finish(Math.min(performance.now() - startTime, roundDuration()));
});
$('map-pickup').addEventListener('click', () => pickupSelection());
$('map-trunk').addEventListener('click',()=>{if(!active&&!selectedOrder)cargoDoor.toggle();});
$('map-next').addEventListener('click', () => gameScreen.openOrders());
// Sur petit écran, le message du bas tient sur deux lignes ; un appui l'affiche en entier.
document.querySelector('.board-footer').addEventListener('click', () => document.querySelector('.board-footer').classList.toggle('is-expanded'));
new MutationObserver(() => document.querySelector('.board-footer').classList.remove('is-expanded')).observe($('route-status'), { childList: true, characterData: true, subtree: true });
$('counter-accept').addEventListener('click', () => chooseCounter(true));
$('counter-skip').addEventListener('click', () => chooseCounter(false));
for (const [id, detour] of [['route-direct', false], ['route-detour', true]]) {
  $(id).addEventListener('click', () => {
    if (selectedOrder) dispatch(selectedOrder.restaurant, undefined, detour);
  });
}
$('local-mission-story').addEventListener('click', () => journal.readStory(roundSettings.scenario.story));
$('result-local-story').addEventListener('click', () => {
  $('result-dialog').close();
  journal.readStory(roundSettings.scenario.story);
});
$('replay').addEventListener('click', () => {
  $('result-dialog').close();
  start();
});
$('free-mode').addEventListener('click', () => switchMode('free'));
$('daily-mode').addEventListener('click', () => switchMode('daily'));
$('rush-mode').addEventListener('click', () => switchMode('rush'));
$('challenge-action').addEventListener('click', () => {
  switchMode('daily');
  void start();
});
for (const id of ['express-action', 'express-quick']) {
  $(id).addEventListener('click', () => {
    switchMode('express');
    void start();
  });
}
$('help').addEventListener('click', () => $('help-dialog').showModal());
const headerMenu = $('header-menu');
headerMenu.addEventListener('click', event => {
  if (event.target.closest('.header-menu-panel a, .header-menu-panel button')) headerMenu.open = false;
});
document.addEventListener('click', event => {
  if (!headerMenu.contains(event.target)) headerMenu.open = false;
});
headerMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    headerMenu.open = false;
    headerMenu.querySelector('summary').focus();
  }
});
$('team').addEventListener('click', () => {
  $('team-message').textContent = '';
  showTeam();
  $('team-dialog').showModal();
});
for (const button of $('andy-car-dialog').querySelectorAll('[data-car-angle]')) {
  button.addEventListener('click', () => setAndyCarAngle(button.dataset.carAngle));
}
$('share').addEventListener('click', shareScore);
$('result-letters').addEventListener('click', () => {
  $('result-dialog').close();
  const heading = newLetters.length === 1
    ? $(`habitue-${newLetters[0].id}`).querySelector('h4')
    : $('regulars-title');
  gameScreen.open('regulars');
  heading.focus({ preventScroll: true });
});
document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => $(button.dataset.close).close());
});
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]:not(#map-dialog)') || gameScreen.panelOpen()) return;
  if (!['1', '2', '3', '4'].includes(event.key) || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  const order = currentOrders().find(item => item.slot === Number(event.key));
  if (order) selectOrder(order);
});

function refreshDay() {
  if (status === 'playing' || status === 'finishing' || status === 'starting') return;
  // Keep the completed tour available while its result or another drawer is open.
  if (status === 'finished' && (document.querySelector('dialog[open]') || gameScreen.panelOpen())) return;
  const today = new Date();
  if (parisDay(today) === dayKey) return;
  setDay(today);
  showReady();
}

window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY || status === 'playing' || status === 'finishing' || status === 'starting') return;
  progress = { ...progress, ...readSavedProgress() };
  if (status === 'ready') {
    showReady();
  } else {
    updateControls();
    updateOrderSelection();
    updateUnlocks();
    updateScoreboard(displayTime);
  }
  if ($('team-dialog').open) showTeam();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDay();
});
setInterval(refreshDay, 5000);

const driverGuide = initDriverGuide({
  onTrain: startDriverTraining,
  onExit: () => exitDriverTraining(false),
  onComplete: () => exitDriverTraining(true),
  onPlay: () => void start(),
  onOrders: () => gameScreen.openOrders(),
});

mapStage.style.setProperty('--camera-zoom', followZoom);
setView('plan');
createRestaurantControls();
showReady();
getCarLogo().addEventListener('load', () => {
  if (view === '3d') paint();
  const preview = $('andy-car-dialog');
  if (preview.open) setAndyCarAngle(preview.querySelector('[data-car-angle][aria-pressed="true"]').dataset.carAngle);
});
void initShopLink();
initRewards(wallet => {
  if (wallet) {journal.updateDays(wallet.storyDays);humanHub.wallet(wallet);scenicJourney.wallet(wallet);tourPlay.wallet(wallet);}
  updateLocalMission();
  updateControls();
  if ($('team-dialog').open) showTeam();
  if (status === 'ready' || status === 'finished') paint();
});
if (new URLSearchParams(location.search).get('voiture') === 'andy') openAndyCar();
else if (isFirstGuide()) driverGuide.open();

initScreenFullscreen();
document.body.classList.remove('is-loading');
void warmLiveCity();
