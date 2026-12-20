export const BADGE_GOAL = 5;
export const MISSION_GOAL = 3;

export const neighborhoods = [
  {
    id: 'bourg', name: 'Biscarrosse Bourg', badge: 'Bisca Bourg', symbol: '✈', color: '#287786',
    stops: ['Le Parc', 'Le Marché', 'Le Moulin'], regular: 'christian', laterRegular: 'alex', story: 'hydravion',
    mission: 'Le marché du bourg', scene: 'Les étals se replient. Trois commandes à livrer au bourg.',
    traffic: 'Sortie du marché', delay: 5900,
  },
  {
    id: 'plage', name: 'Biscarrosse Plage', badge: 'Bisca Plage', symbol: '≈', color: '#3078ad',
    stops: ['Les Dunes', 'Le Front de mer', 'Les Pins', 'Les Villas', 'La Promenade'], regular: 'laurie', story: 'plage',
    mission: 'Dernières commandes au couchant', scene: 'Le soleil descend sur la plage. Livre trois commandes au bord de l’océan.',
    traffic: 'Sortie de plage', delay: 6400,
  },
  {
    id: 'parentis', name: 'Parentis-en-Born', badge: 'Parentis', symbol: '◎', color: '#7a4b9a',
    stops: ['La Place', 'Les Jardins', 'La Passerelle'], regular: 'mireille', laterRegular: 'jeremy', story: 'arenes',
    mission: 'Coup de feu aux arènes', scene: 'Le public sort des arènes. Trois commandes sont attendues à Parentis.',
    traffic: 'Foule autour des arènes', delay: 6200,
  },
];

export function neighborhoodFor(destination) {
  return neighborhoods.find(area => area.stops.includes(destination.general));
}

export function neighborhoodForDay(day) {
  return neighborhoods[Math.floor(Date.parse(day) / 86_400_000) % neighborhoods.length];
}
