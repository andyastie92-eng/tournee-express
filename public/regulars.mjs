export const LETTER_GOAL = 3;

export const regularsV1 = [
  {
    id: 'christian',
    name: 'Christian',
    district: 'Biscarrosse Bourg',
    favorite: 'Pizza margherita',
    request: 'Je ferme l’atelier. On se retrouve',
    stops: ['Le Parc', 'Le Marché', 'Le Moulin'],
    reactions: [
      'Merci ! Ça sent bon jusque dans l’atelier.',
      'Ah, te revoilà ! Je t’ai entendu arriver.',
      'Une margherita et un visage familier. La soirée commence bien.',
    ],
    letter: 'Quand je ferme l’atelier, j’aime bien m’asseoir dehors avec ma pizza. Maintenant, tu connais le chemin par cœur. Merci pour ces petits soirs tranquilles. Et roule doucement en repartant !',
  },
  {
    id: 'lou',
    name: 'Steven',
    district: 'Biscarrosse Plage',
    favorite: 'Cheeseburger',
    request: 'J’ai presque fini de ranger les planches. Je t’attends',
    stops: ['Les Dunes', 'Le Front de mer', 'Les Pins', 'La Promenade'],
    reactions: [
      'Mon burger, pile quand je range la dernière planche. Merci !',
      'Tiens, te revoilà ! Cette fois, même les mouettes étaient à l’heure.',
      'Je commence à reconnaître le bruit de ta voiture dans les dunes.',
    ],
    letter: 'Aujourd’hui, le vent avait vidé la plage. J’ai attendu le dernier rayon avec mon burger. Un de ces soirs, je te montrerai d’où on voit le mieux le soleil se coucher.',
  },
  {
    id: 'mireille',
    name: 'Mireille',
    district: 'Parentis-en-Born',
    favorite: 'Pizza quatre fromages',
    request: 'La table est mise pour ma petite-fille et moi. Je te retrouve',
    stops: ['La Place', 'Les Jardins', 'La Passerelle'],
    reactions: [
      'Merci, je vais chercher les assiettes !',
      'Ah, te voilà ! La petite t’a reconnu depuis la fenêtre.',
      'Tu tombes bien, on vient de mettre la table.',
    ],
    letter: 'Ma petite-fille était à la maison ce soir. On a partagé la pizza jusqu’à la dernière part, puis elle t’a fait coucou par la fenêtre. Merci d’avoir livré notre petit rituel.',
  },
];

export const regularsV2 = [
  ...regularsV1,
  {
    id: 'laurie',
    name: 'Laurie',
    district: 'Biscarrosse Plage',
    favorite: 'Plateau sushi mixte',
    request: 'J’ai commandé mes sushis ! On se retrouve',
    stops: ['Le Front de mer', 'La Promenade', 'Les Villas'],
    reactions: [
      'Merci pour les sushis ! Je vais les manger face à l’océan.',
      'Ah, te revoilà ! Tu connais ma commande par cœur, maintenant.',
      'J’ai gardé la terrasse pour les sushis. Merci d’être repassé !',
    ],
    letter: 'J’aime manger mes sushis dehors quand la plage se vide. Ce soir, il y avait juste le bruit des vagues et assez de lumière pour rester encore un peu. Merci d’avoir apporté le meilleur de ma soirée !',
  },
];

export const regulars = [
  ...regularsV2,
  {
    id: 'alex',
    name: 'Alex',
    district: 'Biscarrosse Bourg',
    favorite: 'Penne au pesto',
    request: 'Loulou, mes pâtes sont prêtes ! Je t’attends',
    stops: ['Le Marché', 'Le Parc', 'Le Moulin'],
    reactions: [
      'Merci pour les penne, Loulou ! Ça sent bon le basilic.',
      'Ah, te revoilà, Loulou ! J’ai déjà sorti les assiettes.',
      'J’ai gardé deux feuilles de basilic pour mettre dessus. Merci, Loulou !',
    ],
    letter: 'Quand le marché remballe et que la place se vide, je m’installe dehors avec mes pâtes. Maintenant, je reconnais la voiture orange avant même qu’elle tourne au coin de la rue. Merci pour ce petit rendez-vous, Loulou.',
  },
  {
    id: 'jeremy',
    name: 'Jérémy',
    district: 'Parentis-en-Born',
    favorite: 'Kebab poulet',
    request: 'Je rentre du lac, pile à temps pour mon kébab. Je te retrouve',
    stops: ['Les Jardins', 'La Passerelle', 'La Place'],
    reactions: [
      'Pile quand je rentre du lac ! Merci pour le kébab.',
      'Ça fait plaisir de te revoir. Toujours le même, bien joué !',
      'Tu dois connaître le chemin de Parentis par cœur, maintenant.',
    ],
    letter: 'Il y a des soirs où je rentre tard et où je n’ai qu’une envie, me poser avec un bon kébab. Ta voiture orange au bout de la rue, c’est le signe que la journée est finie. Merci d’avoir fait la route.',
  },
];

export function recordRegularDelivery(progress, regular) {
  if (!regular) return false;
  progress.regulars ??= {};
  const previous = progress.regulars[regular.id] ?? 0;
  if (previous >= LETTER_GOAL) return false;
  progress.regulars[regular.id] = previous + 1;
  return previous + 1 === LETTER_GOAL;
}
