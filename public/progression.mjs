export const DAILY_ORDER_LIMIT = 12;
export const ANDY_CREDIT_GOAL = 30_000;
export const RESTAURANT_MILESTONES = [0, 5, 12, 24, 42, 52, 64, 76, 88, 100];
export const couriers = [
  { id: 'alex', name: 'Alex', unlock: 0, speed: 1 },
  { id: 'camille', name: 'Camille', unlock: 12, speed: 1.12 },
  { id: 'sam', name: 'Sam', unlock: 24, speed: 1.24 },
  { id: 'andy', name: 'Andy', unlockCredits: ANDY_CREDIT_GOAL, speed: 1.24 },
];
export const reviews = [
  { id: 'happy', icon: '😊', label: 'Avis positifs' },
  { id: 'neutral', icon: '😐', label: 'Avis mitigés' },
  { id: 'angry', icon: '😠', label: 'Avis négatifs' },
];

export function courierUnlocked(courier, deliveries, earnedCredits = 0) {
  return courier.unlockCredits ? earnedCredits >= courier.unlockCredits : deliveries >= courier.unlock;
}

export function customerReview(review, courier) {
  if (courier !== 'andy' || review.id === 'happy') return review;
  return review.id === 'neutral' ? reviews[0] : reviews[1];
}

const challenges = [
  { id: 'punctual-4', metric: 'happy', goal: 4, text: 'Livre 4 commandes à l’heure.' },
  { id: 'deliver-7', metric: 'delivered', goal: 7, text: 'Termine 7 livraisons.' },
  { id: 'score-800', metric: 'points', goal: 800, text: 'Cumule 800 pièces dans le défi.' },
  { id: 'punctual-6', metric: 'happy', goal: 6, text: 'Livre 6 commandes à l’heure.' },
  { id: 'combo-3', metric: 'combo', goal: 3, text: 'Enchaîne 3 livraisons à l’heure.' },
  { id: 'score-1000', metric: 'points', goal: 1000, text: 'Cumule 1 000 pièces dans le défi.' },
  { id: 'combo-4', metric: 'combo', goal: 4, text: 'Enchaîne 4 livraisons à l’heure.' },
];
const medals = [
  { name: 'Bronze', icon: '🥉', goal: 2, message: 'Bienvenue dans l’équipe Speed Food ! Deux clients ont pu passer à table à l’heure grâce à toi.' },
  { name: 'Argent', icon: '🥈', goal: 4, message: 'On sait qu’on peut compter sur toi quand les commandes s’enchaînent. Bravo pour cette tournée !' },
  { name: 'Or', icon: '🥇', goal: 6, message: 'Six clients livrés à l’heure. Toute l’équipe Speed Food te tire son chapeau !' },
];

const dayFormat = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Paris',
});

export function parisDay(date = new Date()) {
  return dayFormat.format(date);
}

export function challengeFor(day, saved) {
  const previous = saved && challenges.find(challenge => challenge.id === saved.id);
  if (previous) return previous;
  const daysSinceEpoch = Date.parse(day) / 86_400_000;
  const count = saved && !saved.id ? 4 : challenges.length;
  return challenges[((daysSinceEpoch % count) + count) % count];
}

export function medalFor(combo) {
  return medals.findLast(medal => medal.goal <= combo);
}

export function nextMedal(combo) {
  return medals.find(medal => medal.goal > combo);
}

export function dailyActivity(progress, day) {
  return progress.days?.[day] ?? {
    delivered: 0,
    challenge: { id: challengeFor(day).id, happy: 0, delivered: 0, points: 0, combo: 0 },
  };
}

export function deliveryOutcome(end, due, combo, bonus = 0) {
  const delay = Math.max(0, Math.ceil((end - due) / 1000));
  const timeBonus = Math.min(70, 25 + Math.ceil((due - end) / 500));
  const base = delay ? Math.max(0, 110 - delay * 10) : 110 + timeBonus + Math.min(combo, 5) * 15;
  return {
    delay,
    review: reviews[delay === 0 ? 0 : delay <= 5 ? 1 : 2],
    points: base + Math.round(base * bonus),
    combo: delay ? 0 : combo + 1,
  };
}

export function teamTokensFor(score) {
  return Math.floor(score / 100);
}

export function recordDelivery(progress, day, mode, outcome, scoreBefore) {
  const activity = dailyActivity(progress, day);
  if (activity.delivered >= DAILY_ORDER_LIMIT) return null;
  progress.days ??= {};
  progress.days[day] = activity;
  activity.delivered += 1;
  progress.totalDelivered += 1;
  const tokens = teamTokensFor(scoreBefore + outcome.points) - teamTokensFor(scoreBefore);
  progress.balance += tokens;

  let bonus = 0;
  if (mode === 'daily') {
    const tally = activity.challenge;
    const { id, metric, goal } = challengeFor(day, tally);
    const wasComplete = (tally[metric] ?? 0) >= goal;
    tally.id = id;
    tally.delivered += 1;
    tally.happy += Number(outcome.review.id === 'happy');
    tally.points += outcome.points;
    tally.combo = Math.max(tally.combo ?? 0, outcome.combo);
    if (!wasComplete && tally[metric] >= goal) {
      bonus = 5;
      progress.balance += bonus;
    }
  }

  for (const oldDay of Object.keys(progress.days).sort().slice(0, -7)) {
    delete progress.days[oldDay];
  }
  return { bonus, tokens };
}
