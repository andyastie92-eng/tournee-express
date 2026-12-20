export const stories = [
  {
    id: 'hydravion', city: 'Biscarrosse', place: 'Musée de l’Hydraviation', icon: '✈', x: 511, y: 421, z: 25, radius: 23,
    title: 'Quand le lac était une piste',
    text: 'Imagine le grondement des moteurs au bord du lac. Dans les années 1930, Latécoère y installa une base pour ses hydravions. Le musée occupe aujourd’hui ce même site. On peut y retrouver les traces de ces géants qui ralliaient New York ou Fort-de-France.',
    credit: 'Musée de l’Hydraviation', source: 'https://www.hydravions-biscarrosse.com/',
  },
  {
    id: 'arenes', city: 'Parentis-en-Born', place: 'Arènes Roland Portalier', icon: '◎', x: 870, y: 363, z: 25, radius: 24,
    title: 'Un air de fête aux arènes',
    text: 'Depuis 1927, les arènes rassemblent Parentis autour des courses landaises. Elles portent le nom de Roland Portalier, ancien maire qui élevait aussi des vaches de course. Parentis est la seule commune du nord des Landes à avoir ses arènes.',
    credit: 'Office de tourisme Bisca Grands Lacs', source: 'https://www.biscagrandslacs.com/decouvrir/culture-traditions/decouvrez-parentis-en-born',
  },
  {
    id: 'orme', city: 'Biscarrosse', place: 'Café de l’Orme', icon: '☕', x: 618, y: 287, z: 21, radius: 18,
    title: 'On se retrouve à l’Orme ?',
    text: 'Dans les années 1940, le Café de l’Orme était l’un des trois cafés autour de la place de l’église. Des générations de Biscarrossais y avaient leurs habitudes. Trop abîmé pour être restauré, il a été reconstruit en gardant l’allure du café d’autrefois.',
    credit: 'Ville de Biscarrosse', source: 'https://www.ville-biscarrosse.fr/cafe-de-lorme/',
  },
  {
    id: 'petrole', city: 'Parentis-en-Born', place: 'Les derricks du lac', icon: '⛏', x: 684, y: 527, z: 28, radius: 18,
    title: 'Le jour où Parentis a trouvé de l’or noir',
    text: 'En 1954, la découverte d’un gisement de pétrole change le paysage de Parentis. Des tours métalliques se dressent entre les pins et jusque sur le lac. On entend alors parler du « Texas landais ».',
    credit: 'Ville de Parentis-en-Born', source: 'https://www.parentis.fr/ma-ville/bienvenue-a-parentis-en-born/notre-histoire/',
  },
  {
    id: 'plage', city: 'Biscarrosse Plage', place: 'Place de l’Océan', icon: '≈', x: 146, y: 224, z: 14, radius: 18,
    title: 'Le rond-point du bout du monde',
    text: 'Philippe Clément avait dix ans quand il a découvert Biscarrosse-Plage dans les années 1950. Il se souvient de l’avenue qui s’arrêtait en rond-point devant l’hôtel de la plage. Après, il y avait le sable et l’Atlantique. Pour lui, on était arrivé au bout du monde.',
    credit: 'Témoignage recueilli par Bisca Grands Lacs', source: 'https://www.biscagrandslacs.com/decouvrir/gens-d-ici-rencontres-avec-des-passionnes/philippe-clement-histoires-de-plages',
  },
  {
    id: 'eglise', city: 'Parentis-en-Born', place: 'Église Saint-Pierre', icon: '✦', x: 866, y: 478, z: 41, radius: 19,
    title: 'Les détails cachés de Saint-Pierre',
    text: 'L’église Saint-Pierre remonte à la fin du XVe siècle. Si tu passes la porte, lève les yeux. Certaines clefs de voûte portent des armoiries et des symboles de saint Pierre. Au-dessus de l’autel de la Vierge, quatre des cinq clefs sont décentrées.',
    credit: 'Office de tourisme Bisca Grands Lacs', source: 'https://www.biscagrandslacs.com/decouvrir/culture-traditions/decouvrez-parentis-en-born',
  },
  {
    id: 'traditions', city: 'Biscarrosse', place: 'Musée des Traditions', icon: '♣', x: 613, y: 424, z: 18, radius: 16,
    title: 'Un musée sorti des greniers',
    text: 'Le Musée des Traditions est né de dons des familles de Biscarrosse et des communes voisines. Des outils, des meubles et des documents racontent le travail de la résine et la vie quotidienne dans les Landes. Des objets familiers sont devenus la mémoire d’un pays.',
    credit: 'Office de tourisme Bisca Grands Lacs', source: 'https://www.biscagrandslacs.com/activites/sites-de-visites-musees-culture/musee-des-traditions',
  },
  {
    id: 'germinal', city: 'Parentis-en-Born', place: 'Villa Germinal', icon: '⌂', x: 777, y: 404, z: 23, radius: 17,
    title: 'Avant que la villa devienne mairie',
    text: 'Quand les fêtes animaient les arènes, la Villa Germinal accueillait des réceptions. Elle a ensuite logé des cadres de l’usine CECA, avant que la commune la rachète et y installe l’hôtel de ville. Une même porte a vu défiler plusieurs époques de Parentis.',
    credit: 'Office de tourisme Bisca Grands Lacs', source: 'https://www.biscagrandslacs.com/decouvrir/culture-traditions/decouvrez-parentis-en-born',
  },
  // New chapters extend the original order; existing bookmarks and daily unlocks stay valid.
  {
    id: 'gare-ville', city: 'Biscarrosse', place: 'L’ancienne gare du bourg', icon: '▣', category: 'Le bourg autrefois', illustration: 'orme',
    title: 'Avant les tournées, les trains',
    text: 'En 1903, une gare ouvre à Biscarrosse-Ville. Le train transporte des voyageurs, mais aussi des marchandises. Bien avant les voitures orange du jeu, le territoire avait déjà ses trajets et ses chargements à organiser. La plage aura sa propre gare quelques années plus tard.',
    credit: 'Ville de Biscarrosse', source: 'https://www.ville-biscarrosse.fr/histoire-biscarrosse/',
  },
  {
    id: 'resiniers', city: 'Biscarrosse', place: 'La forêt et les résiniers', icon: '♣', category: 'Forêt et traditions', illustration: 'traditions',
    title: 'Quand les pins faisaient vivre les familles',
    text: 'Avant de devenir un décor de promenade, la forêt était un lieu de travail. Les résiniers récoltaient la résine des pins : c’est le gemmage. Cette activité s’est développée dans les Landes, puis a reculé avec les produits de synthèse. Les Gascons de Biscarrosse en transmettent la mémoire.',
    credit: 'Office de tourisme Bisca Grands Lacs', source: 'https://www.biscagrandslacs.com/decouvrir/culture-traditions/les-resiniers-le-gemmage-dans-la-foret-des-landes',
  },
  {
    id: 'late-521', city: 'Biscarrosse', place: 'Le lac et les grandes traversées', icon: '✈', category: 'Les ailes du lac', illustration: 'hydravion',
    title: 'Un 14 juillet venu de New York',
    text: 'Le 14 juillet 1939, le Latécoère 521 relie New York à Biscarrosse sans escale. Henri Guillaumet est chef pilote ; Antoine de Saint-Exupéry voyage comme passager. Le lac devient le point d’arrivée d’une traversée de l’Atlantique. Drôle de destination pour un auteur que l’on associe si souvent au ciel !',
    credit: 'Musée de l’Hydraviation', source: 'https://www.hydravions-biscarrosse.com/fiche-visite-en-francais.php?p=9',
  },
  {
    id: 'petit-lac', city: 'Biscarrosse', place: 'Le Petit Lac', icon: '◌', category: 'Lacs et paysages', illustration: 'plage',
    title: 'Le petit frère des grands lacs',
    text: 'Entre ses deux grands voisins, le Petit Lac occupe environ cent hectares. Les dunes ont retenu les eaux et façonné ce paysage. Relié aux autres lacs par le canal, ce coin discret rappelle que Biscarrosse ne se résume pas à l’océan. Ici, l’eau douce a aussi son histoire.',
    credit: 'Communauté de communes des Grands Lacs', source: 'https://www.ccgrandslacs.fr/vivre-ici/environnement-lacs-et-biodiversite/lacs/',
  },
  {
    id: 'saint-martin', city: 'Biscarrosse', place: 'Église Saint-Martin', icon: '✦', category: 'Le bourg autrefois', illustration: 'orme',
    title: 'La pierre des Landes au cœur du bourg',
    text: 'L’église Saint-Martin est bâtie en garluche, la pierre des Landes. L’office de tourisme situe sa construction au XIVe ou au XVe siècle. À l’intérieur, trois nefs, des voûtes et des vitraux invitent à lever les yeux. Le bourg raconte aussi son passé dans ses matériaux.',
    credit: 'Office de tourisme Bisca Grands Lacs', source: 'https://www.biscagrandslacs.com/activites/sites-de-visites-musees-culture/eglise-saint-martin-de-biscarrosse',
  },
  {
    id: 'echasses', city: 'Biscarrosse', place: 'Les traditions landaises', icon: '♧', category: 'Forêt et traditions', illustration: 'traditions',
    title: 'Prendre de la hauteur avant les spectacles',
    text: 'Les échasses n’étaient pas seulement faites pour danser. Les bergers landais s’en servaient pour traverser les terrains humides et surveiller leurs moutons. Cette pratique a ensuite gagné les jeux et les fêtes. À Biscarrosse, l’association Les Hérons des Lacs fait vivre cette culture.',
    credit: 'Bisca Grands Lacs et Les Hérons des Lacs', source: 'https://www.biscagrandslacs.com/decouvrir/culture-traditions/les-echassiers-landais',
  },
  {
    id: 'hourtiquets', city: 'Biscarrosse', place: 'L’hydrobase des Hourtiquets', icon: '✈', category: 'Les ailes du lac', illustration: 'hydravion',
    title: 'Une porte sur l’Atlantique',
    text: 'Dans les années 1930, les Hourtiquets prennent l’allure d’un lieu de grands départs : hangars, bureaux, tour de contrôle et même hôtel pour les passagers. Des hydravions y préparent des traversées vers New York ou les Antilles. Le lac devient une porte ouverte sur d’autres continents.',
    credit: 'Musée de l’Hydraviation', source: 'https://www.hydravions-biscarrosse.com/fiche-visite-en-francais.php?p=9',
  },
  {
    id: 'train-plage', city: 'Biscarrosse Plage', place: 'L’ancienne desserte de la plage', icon: '▣', category: 'Le bourg autrefois', illustration: 'plage',
    title: 'À la plage par les rails',
    text: 'Biscarrosse-Plage possède une gare dès 1909. Les voyageurs quittent les trains en 1950, mais le transport de marchandises continue encore : il s’arrête définitivement en 1983. Derrière les trajets vers l’Atlantique se cache donc une histoire ferroviaire, bien moins visible que les vagues.',
    credit: 'Ville de Biscarrosse', source: 'https://www.ville-biscarrosse.fr/histoire-biscarrosse/',
  },
  {
    id: 'canal', city: 'Biscarrosse', place: 'Le canal transaquitain', icon: '≈', category: 'Lacs et paysages', illustration: 'plage',
    title: 'Le canal d’un grand projet',
    text: 'En 1681, Vauban imagine une liaison entre le bassin d’Arcachon et Bayonne par les étangs landais. Le canal creusé en 1834 n’en réalise qu’une partie. Autour de Biscarrosse, il relie les plans d’eau. Un passage paisible conserve ainsi la trace d’une ambition beaucoup plus vaste.',
    credit: 'Communauté de communes des Grands Lacs', source: 'https://www.ccgrandslacs.fr/vivre-ici/environnement-lacs-et-biodiversite/lacs/',
  },
  {
    id: 'montbron', city: 'Biscarrosse', place: 'Château de Montbron', icon: '⌂', category: 'Le bourg autrefois', illustration: 'orme',
    title: 'Deux tours, et des siècles derrière elles',
    text: 'Le château de Montbron remonte au XIIIe siècle. Il possédait autrefois quatre tours, ainsi que des douves ; la tour sud servait de prison. Sa silhouette a changé au fil des transformations. On peut en découvrir l’histoire sans confondre ce domaine privé avec un lieu de visite ouvert.',
    credit: 'Comité départemental du tourisme des Landes', source: 'https://www.tourismelandes.com/patrimoine-culturel/chateau-de-montbron-pcuaqu040fs000dd/',
  },
  {
    id: 'mecaniciens', city: 'Biscarrosse', place: 'Musée de l’Hydraviation', icon: '✈', category: 'Les ailes du lac', illustration: 'hydravion', relatedPlace: 'hydravion',
    title: 'Le passage secret dans l’aile',
    text: 'Sur le Latécoère 631, l’aile était assez grande pour contenir un passage. Les mécaniciens pouvaient l’emprunter afin d’intervenir près des moteurs pendant le vol. Le musée en présente un tronçon. Derrière les grands noms des pilotes se cachent aussi des métiers étonnants.',
    credit: 'Musée de l’Hydraviation', source: 'https://www.hydravions-biscarrosse.com/fiche-visite-en-francais.php?p=9',
  },
  {
    id: 'vivier', city: 'Biscarrosse Plage', place: 'La Lette du Vivier', icon: '♣', category: 'Lacs et paysages', illustration: 'plage',
    title: 'Entre les dunes, une autre petite vie',
    text: 'À la Lette du Vivier, les dunes côtoient des zones humides. Un sentier sur pilotis permet d’observer ce milieu sans le piétiner. L’ONF y signale même un crapaud rare et protégé, le pélobate cultripède. Sous les grands paysages se cachent parfois de tout petits habitants.',
    credit: 'Office national des forêts', source: 'https://www.onf.fr/vivre-la-foret/%2B/22bc::sentier-pedagogique-de-la-lette-du-vivier-biscarrosse-plage.html?lang=fr',
  },
  {
    id: 'charte-1277', city: 'Biscarrosse', place: 'La mémoire du bourg', icon: '✎', category: 'Le bourg autrefois', illustration: 'orme',
    title: 'Un village déjà défendu sur le papier',
    text: 'Le 2 juillet 1277, une charte confirme les droits des habitants de Biscarrosse dans un conflit avec un seigneur voisin. Le rapport historique de la commune la présente comme une première trace de son existence juridique. Bien avant les cartes du jeu, le village avait déjà ses affaires à défendre.',
    credit: 'Ville de Biscarrosse · rapport de présentation, page 20', source: 'https://www.ville-biscarrosse.fr/wp-content/uploads/2020/02/RAPPORT-DE-PRESENTATION-web.pdf#page=20',
  },
  {
    id: 'trois-lacs', city: 'Biscarrosse', place: 'Les trois plans d’eau', icon: '◌', category: 'Lacs et paysages', illustration: 'plage',
    title: 'Un nom, plusieurs rivages',
    text: 'Quand on dit « le lac de Biscarrosse », on peut parler de paysages différents. Au nord se trouve le lac de Cazaux-Sanguinet ; au sud, celui de Biscarrosse-Parentis. Entre les deux, le Petit Lac garde une ambiance plus discrète. Trois plans d’eau participent à une même identité.',
    credit: 'Communauté de communes des Grands Lacs', source: 'https://www.ccgrandslacs.fr/nous-connaitre/territoire/biscarrosse/',
  },
  {
    id: 'musee-naissance', city: 'Biscarrosse', place: 'Musée de l’Hydraviation', icon: '✈', category: 'Les ailes du lac', illustration: 'hydravion', relatedPlace: 'hydravion',
    title: 'L’exposition qui est devenue un musée',
    text: 'Pour les cinquante ans de la base Latécoère, Marie-Paule Vié-Klaze et d’anciens travailleurs réunissent objets et documents dans une exposition. L’intérêt du public donne envie de poursuivre l’aventure. En 1982, le musée voit le jour : une mémoire partagée trouve une maison au bord du lac.',
    credit: 'Musée de l’Hydraviation', source: 'https://www.hydravions-biscarrosse.com/histoire.php',
  },
  {
    id: 'meyrie', city: 'Biscarrosse', place: 'Le quartier de Meyrie', icon: '⌂', category: 'Le bourg autrefois', illustration: 'orme',
    title: 'Quand de nouvelles familles ont changé la ville',
    text: 'En 1962, le Centre d’essais des Landes s’installe à Biscarrosse. Des familles de militaires et de techniciens arrivent, notamment à Meyrie. Cette étape transforme la vie de la commune. L’histoire locale, ce sont aussi de nouveaux voisins, des commerces et des habitudes qui se construisent ensemble.',
    credit: 'Ville de Biscarrosse', source: 'https://www.ville-biscarrosse.fr/histoire-biscarrosse/',
  },
];

// Only the original mapped landmarks create scenery or pins. New reading-only
// chapters never add placeholder buildings, overlapping pins, or render cost.
export const storyLandmarks = stories.filter(story => Number.isFinite(story.x) && Number.isFinite(story.y));
export const storyIllustration = story => `/story-${story.illustration || story.id}.webp`;
export const availableStories = days => Math.max(1, Math.min(stories.length, Number.isInteger(days) ? days : 1));
