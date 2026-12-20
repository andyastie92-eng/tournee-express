import { MAP_VERSION, home, restaurants, originalRestaurants, destinations, originalDestinations, distance, findDetour } from './map.mjs';
import { DAILY_ORDER_LIMIT, RESTAURANT_MILESTONES, deliveryOutcome } from './progression.mjs';
import { regulars, regularsV1, regularsV2 } from './regulars.mjs';
import { neighborhoodForDay } from './neighborhoods.mjs';

export const ROUND_TIME = 90_000;
export const ROUTE_SEED_PREFIX = 'routes-v2:';
export const REGULARS_V1_SEED_PREFIX = ROUTE_SEED_PREFIX + 'habitues-v1:';
export const REGULARS_SEED_PREFIX = ROUTE_SEED_PREFIX + 'habitues-v2:';
export const GUIDED_SEED_PREFIX = REGULARS_SEED_PREFIX + 'guide:';
export const GROUPED_SEED_PREFIX = REGULARS_SEED_PREFIX + 'groupe:';
export const GUIDED_GROUPED_SEED_PREFIX = GUIDED_SEED_PREFIX + 'groupe:';
export const LOCAL_SEED_PREFIX = GROUPED_SEED_PREFIX + 'local:';
export const GUIDED_LOCAL_SEED_PREFIX = GUIDED_GROUPED_SEED_PREFIX + 'local:';
export const EXPANDED_LOCAL_SEED_PREFIX = LOCAL_SEED_PREFIX + 'habitues-v3:';
export const GUIDED_EXPANDED_LOCAL_SEED_PREFIX = GUIDED_LOCAL_SEED_PREFIX + 'habitues-v3:';
export const COUNTER_SEED_PREFIX = EXPANDED_LOCAL_SEED_PREFIX + 'comptoir:';
export const RUSH_SEED_PREFIX = EXPANDED_LOCAL_SEED_PREFIX + 'rush:';
export const RUSH_WAVE_INTERVAL = 2_000;
export const RUSH_ORDER_COUNT = 3;
export const EXPRESS_TIME = 30_000;
export const EXPRESS_ORDER_COUNT = 2;
const COUNTER_WINDOW = 5_000;
const LONG_DEADLINE_SUFFIX = ':delai-v2';
const MATCHING_MEALS_SUFFIX = ':plats-identiques';
export const FLASH_SLOT = 4;
const FLASH_START = ROUND_TIME - 20_000;

export function withLongerDeadlines(seed) {
  return seed + LONG_DEADLINE_SUFFIX;
}

export function withMatchingMeals(seed) {
  return seed + MATCHING_MEALS_SUFFIX;
}

function withoutDeadlineSuffix(seed) {
  return seed.endsWith(LONG_DEADLINE_SUFFIX) ? seed.slice(0, -LONG_DEADLINE_SUFFIX.length) : seed;
}

function requiresMatchingMeals(seed) {
  return withoutDeadlineSuffix(seed).endsWith(MATCHING_MEALS_SUFFIX);
}

function routeSeed(seed) {
  const base = withoutDeadlineSuffix(seed);
  return requiresMatchingMeals(seed) ? base.slice(0, -MATCHING_MEALS_SUFFIX.length) : base;
}

export function canGroupOrders(first, second, seed) {
  return first !== second && first.restaurant === second.restaurant &&
    (!requiresMatchingMeals(seed) || first.dish === second.dish);
}

export function localScenario(seed) {
  const localPrefix = seed.startsWith(EXPANDED_LOCAL_SEED_PREFIX) ? EXPANDED_LOCAL_SEED_PREFIX : LOCAL_SEED_PREFIX;
  const dailyPrefix = localPrefix + 'speed-food:';
  return seed.startsWith(dailyPrefix) ? neighborhoodForDay(routeSeed(seed).slice(dailyPrefix.length)) : null;
}

export function supportsGroupedOrders(seed) {
  return seed.startsWith(GROUPED_SEED_PREFIX) || seed.startsWith(GUIDED_GROUPED_SEED_PREFIX);
}

export function openRestaurantCount(total) {
  return RESTAURANT_MILESTONES.filter(milestone => total >= milestone).length;
}

function seededRandom(seedText) {
  let seed = 2166136261;
  for (const char of seedText) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function rushOrders(seed) {
  const random = seededRandom(routeSeed(seed));
  const [burger, sushi] = [restaurants[1], restaurants[5]];
  const [lou, laurie] = [regulars.find(item => item.id === 'lou'), regulars.find(item => item.id === 'laurie')];
  const near = destinations.filter(point => ['Les Dunes', 'Les Pins'].includes(point.general));
  if (random() < .5) near.reverse();
  const coast = destinations.filter(point => ['Le Front de mer', 'La Promenade'].includes(point.general));
  const burgerSpecial = burger.menu[1 + Math.floor(random() * 2)];
  const secondDish = requiresMatchingMeals(seed) ? lou.favorite : burgerSpecial;
  return [
    { restaurant: burger, destination: near[0], dish: lou.favorite, regular: lou, due: 14_000 },
    { restaurant: burger, destination: near[1], dish: secondDish, due: 17_000 },
    { restaurant: sushi, destination: coast[Math.floor(random() * coast.length)], dish: laurie.favorite, regular: laurie, due: 23_000 },
  ].map((order, index) => ({ ...order, slot: index + 1, mapVersion: MAP_VERSION }));
}

const expressTours = [
  { regular: 'christian', stops: ['Le Marché', 'Le Moulin'], objective: 'Livre deux pizzas à l’heure au Bourg.' },
  { regular: 'lou', stops: ['Les Pins', 'Les Dunes'], objective: 'Livre deux burgers à l’heure à la Plage.' },
  { regular: 'laurie', stops: ['Le Front de mer', 'Les Villas'], objective: 'Livre deux commandes de sushis à l’heure à la Plage.' },
];

export function expressChallenge(day) {
  const turn = Math.floor(Date.parse(day) / 86_400_000);
  const tour = expressTours[(turn % expressTours.length + expressTours.length) % expressTours.length];
  const regular = regulars.find(item => item.id === tour.regular);
  const restaurant = restaurants.find(item => item.menu.includes(regular.favorite));
  const orders = tour.stops.map((stop, index) => ({
    slot: index + 1, restaurant, destination: destinations.find(point => point.general === stop),
    dish: regular.favorite, regular: index ? undefined : regular,
    due: index ? 16_000 : 12_000, mapVersion: MAP_VERSION,
  }));
  return { seed: withMatchingMeals(`${EXPANDED_LOCAL_SEED_PREFIX}express:${day}`), orders, objective: tour.objective };
}

export function createOrderGenerator(seed) {
  const expanded = seed.startsWith(ROUTE_SEED_PREFIX);
  const mapVersion = expanded ? MAP_VERSION : 1;
  const kitchens = expanded ? restaurants : originalRestaurants;
  const addresses = expanded ? destinations : originalDestinations;
  const itinerary = routeSeed(seed);
  const random = seededRandom(itinerary);
  const dishRandom = seededRandom(`${itinerary}:menu`);
  const expandedRoster = seed.startsWith(EXPANDED_LOCAL_SEED_PREFIX) || seed.startsWith(GUIDED_EXPANDED_LOCAL_SEED_PREFIX);
  const roster = expandedRoster ? regulars : seed.startsWith(REGULARS_SEED_PREFIX) ? regularsV2
    : seed.startsWith(REGULARS_V1_SEED_PREFIX) ? regularsV1 : [];
  const guided = seed.startsWith(GUIDED_SEED_PREFIX);
  const grouped = supportsGroupedOrders(seed);
  const scenario = localScenario(seed);
  let nextRegular = Math.floor(seededRandom(`${itinerary}:habitues`)() * roster.length);
  const longerDeadlines = seed.endsWith(LONG_DEADLINE_SUFFIX);
  const matchingMeals = requiresMatchingMeals(seed);
  const baseDeadline = expanded ? (longerDeadlines ? 35_000 : 16_000) : 17_000;
  const deadlineRange = expanded ? (longerDeadlines ? 10_001 : 11_000) : 12_000;
  const pick = options => options[Math.floor(random() * options.length)];
  return (slot, now, orders, total) => {
    const availableDestinations = addresses.filter(destination => orders.every(order => destination !== order.destination));
    const openRestaurants = kitchens.slice(0, openRestaurantCount(total));
    const availableRestaurants = openRestaurants.filter(restaurant => orders.every(order => restaurant !== order.restaurant));
    const local = scenario ? availableDestinations.filter(point => scenario.stops.includes(point.general)) : [];
    const destination = pick(local.length ? local : availableDestinations);
    const chosen = pick(availableRestaurants.length ? availableRestaurants : openRestaurants);
    const premium = availableRestaurants.find(restaurant => restaurant.bonus);
    const firstOrder = grouped ? orders.find(order => order.slot === 1) : null;
    const pairedOrder = slot === 2 && firstOrder && !firstOrder.restaurant.bonus ? firstOrder :
      slot === 3 && firstOrder?.restaurant.bonus ? orders.find(order => order.slot === 2) : null;
    const restaurant = pairedOrder?.restaurant ?? (premium && slot === 1 ? premium : chosen);
    const menuDish = restaurant.menu[Math.floor(dishRandom() * restaurant.menu.length)];
    const dish = matchingMeals && pairedOrder ? pairedOrder.dish : menuDish;
    const due = now + baseDeadline + Math.floor(random() * deadlineRange);
    const order = { slot, destination, restaurant, dish, due, mapVersion };
    if (local.length) order.incident = scenario;
    // A guided opening starts with Christian. In regular play, slot 1 is reserved for premium.
    const introduction = guided && now === 0;
    const regularSlot = !introduction && openRestaurants.some(kitchen => kitchen.bonus) ? 2 : 1;
    if (!roster.length || slot !== regularSlot) return order;

    const useLocalLead = scenario && (!expandedRoster || now === 0);
    const laterRegular = useLocalLead && expandedRoster ? roster.findIndex(regular =>
      regular.id === scenario.laterRegular && openRestaurants.some(kitchen => kitchen.menu.includes(regular.favorite))) : -1;
    const localRegular = laterRegular >= 0 ? laterRegular :
      useLocalLead ? roster.findIndex(regular => regular.id === scenario.regular) : -1;
    const first = introduction ? 0 : localRegular >= 0 ? localRegular : total === 0 ? 0 : nextRegular;
    for (let offset = 0; offset < roster.length; offset += 1) {
      const index = (first + offset) % roster.length;
      const regular = roster[index];
      const kitchen = openRestaurants.find(item => item.menu.includes(regular.favorite));
      const stops = (local.length ? local : availableDestinations).filter(item => regular.stops.includes(item.general));
      if (!kitchen || !stops.length) continue;
      nextRegular = (index + 1) % roster.length;
      return { ...order, restaurant: kitchen, destination: pick(stops), dish: regular.favorite, regular };
    }
    return order;
  };
}

export function initialOrders(generate, total, remaining) {
  const orders = [];
  for (let slot = 1; slot <= Math.min(3, remaining); slot += 1) {
    orders.push(generate(slot, 0, orders, total));
  }
  return orders;
}

export function replaceOrder(generate, orders, order, now, total, remaining) {
  const slots = Math.min(3, remaining);
  const next = orders.filter(item => item !== order).slice(0, slots);
  if (next.length < slots) next.push(generate(order.slot, now, next, total));
  return next.sort((a, b) => a.slot - b.slot);
}

function routeDuration(from, to, mapVersion, speed) {
  const pace = mapVersion === 1 ? 5.4 : 6.15;
  return Math.ceil(distance(from, to, mapVersion) * pace / speed);
}

export function deliveryTimes(origin, order, start, speed, detour = false, leave) {
  const { restaurant, destination, mapVersion } = order;
  const pickup = start + 360 + routeDuration(origin, restaurant, mapVersion, speed);
  const dropoff = dropoffTiming(restaurant, order, leave ?? pickup, speed, detour);
  return dropoff && { pickup, ...dropoff };
}

function dropoffTiming(origin, order, start, speed, detour = false) {
  const route = order.incident ? findDetour(origin, order.destination, order.mapVersion) : null;
  if (!route) {
    return detour ? null : { end: start + 440 + routeDuration(origin, order.destination, order.mapVersion, speed) };
  }
  const path = detour ? route.bypass : route.direct;
  const delay = detour ? 0 : order.incident.delay;
  const duration = 440 + Math.ceil(path.length * 6.15 / speed);
  return { end: start + duration + delay, journey: { ...path, delay, halt: route.pause * duration } };
}

export function groupedDeliveryTimes(origin, first, second, start, speed, leave) {
  if (first === second || first.restaurant !== second.restaurant) return null;
  const timing = deliveryTimes(origin, first, start, speed, false, leave);
  const next = dropoffTiming(first.destination, second, timing.end, speed);
  return { ...timing, secondEnd: next.end, secondJourney: next.journey };
}

export function counterOffer(seed, orders, order, origin, start, speed) {
  if (!seed.startsWith(COUNTER_SEED_PREFIX) || order.slot === FLASH_SLOT) return null;
  const { pickup } = deliveryTimes(origin, order, start, speed);
  const expires = pickup + COUNTER_WINDOW;
  for (const companion of orders) {
    if (!canGroupOrders(order, companion, seed)) continue;
    const plan = groupedDeliveryTimes(origin, order, companion, start, speed, expires);
    if (plan && plan.secondEnd <= ROUND_TIME) return { companion, pickup, expires };
  }
  return null;
}

export function lastMinuteOrder(seed, orders, position, total, speed, now) {
  if (now < FLASH_START || (!seed.startsWith(LOCAL_SEED_PREFIX) && !seed.startsWith(GUIDED_LOCAL_SEED_PREFIX))) return null;
  const scenario = localScenario(seed);
  const choices = destinations.filter(point => !orders.some(order => order.destination === point));
  const kitchens = restaurants.slice(0, openRestaurantCount(total));
  const laurie = regulars.find(regular => regular.id === 'laurie');
  const sushi = scenario?.id === 'plage' && kitchens.find(kitchen => kitchen.menu.includes(laurie.favorite));
  const choicesNear = (kitchens, stops, regular) => {
    let next = null;
    let fastest = ROUND_TIME - now;
    for (const restaurant of kitchens) for (const destination of stops) {
      const dish = regular?.favorite ?? restaurant.menu[0];
      const order = { slot: FLASH_SLOT, restaurant, destination, dish, due: ROUND_TIME, mapVersion: MAP_VERSION, regular };
      const { end } = deliveryTimes(position, order, 0, speed);
      if (end <= fastest && (!next || end < fastest)) {
        next = order;
        fastest = end;
      }
    }
    return next;
  };
  return (sushi && choicesNear([sushi], choices.filter(point => laurie.stops.includes(point.general)), laurie)) ||
    choicesNear(kitchens, choices, null);
}

export function verifyDeliveries(round, events, elapsed) {
  if (!Array.isArray(events) || events.length < 1 || events.length > Math.min(round.remaining, DAILY_ORDER_LIMIT)) return null;
  const rush = round.mode === 'rush';
  const express = round.mode === 'express';
  const fixed = rush || express;
  const duration = express ? EXPRESS_TIME : ROUND_TIME;
  const generate = fixed ? null : createOrderGenerator(round.seed);
  let orders = rush ? rushOrders(round.seed) : express ? expressChallenge(routeSeed(round.seed).slice(-10)).orders :
    initialOrders(generate, round.total, round.remaining);
  let position = home;
  let lastEnd = 0;
  let combo = 0;
  const verified = [];
  const supportsGroups = supportsGroupedOrders(round.seed);
  let loadedOrder = null;
  let flashDelivered = false;
  let counterUsed = false;

  for (const [index, event] of events.entries()) {
    if (!event || !Number.isInteger(event.at) || !Number.isInteger(event.slot) || event.at < lastEnd) return null;
    const flash = event.slot === FLASH_SLOT;
    if (fixed && (flash || event.leave !== undefined)) return null;
    const available = rush ? orders.filter(order => (order.slot - 1) * RUSH_WAVE_INTERVAL <= event.at) : orders;
    const order = flash && !flashDelivered && !loadedOrder
      ? lastMinuteOrder(round.seed, orders, position, round.total + index, round.speed, event.at)
      : available.find(order => order.slot === event.slot);
    if (!order) return null;
    if (event.leave !== undefined) {
      if (counterUsed || loadedOrder || event.detour || round.remaining - index < 2) return null;
      const offer = counterOffer(round.seed, orders, order, position, event.at, round.speed);
      if (!offer || !Number.isInteger(event.leave) || event.leave < offer.pickup || event.leave > offer.expires ||
        (event.carry !== undefined && event.carry !== offer.companion.slot)) return null;
      counterUsed = true;
    }
    let end;
    if (loadedOrder) {
      if (order !== loadedOrder || event.at !== lastEnd || event.carry !== undefined || event.detour) return null;
      end = dropoffTiming(position, order, event.at, round.speed).end;
      loadedOrder = null;
    } else if (event.carry !== undefined) {
      if (!supportsGroups || flash || event.detour || !Number.isInteger(event.carry)) return null;
      const second = available.find(item => item.slot === event.carry);
      if (!second || !canGroupOrders(order, second, round.seed)) return null;
      const group = groupedDeliveryTimes(position, order, second, event.at, round.speed, event.leave);
      if (!group || group.secondEnd > duration) return null;
      end = group.end;
      loadedOrder = second;
    } else {
      const delivery = deliveryTimes(position, order, event.at, round.speed, event.detour, event.leave);
      if (!delivery) return null;
      ({ end } = delivery);
    }
    if (end > duration || end > elapsed) return null;
    if (flash) flashDelivered = true;
    const outcome = deliveryOutcome(end, order.due, combo, order.restaurant.bonus);
    verified.push({ end, review: outcome.review.id, points: outcome.points });
    combo = outcome.combo;
    lastEnd = end;
    position = order.destination;
    orders = fixed ? orders.filter(item => item !== order) :
      replaceOrder(generate, orders, order, end, round.total + index + 1, round.remaining - index - 1);
  }

  return verified;
}
