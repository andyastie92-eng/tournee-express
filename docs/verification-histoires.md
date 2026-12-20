# Un carnet de 24 histoires — 7 décembre 2026

## Contenu

Le catalogue passe de 8 à 24 histoires. Les seize nouveaux textes portent sur Biscarrosse : gare du bourg, résiniers, vol du Latécoère 521, Petit Lac, Saint-Martin et la garluche, échasses, Hourtiquets, trains vers la plage, canal transaquitain, château de Montbron, passage des mécaniciens dans l’aile du Latécoère 631, Lette du Vivier, charte de 1277, trois lacs, naissance du musée de l’Hydraviation et quartier de Meyrie.

Les huit histoires initiales gardent leur contenu, leur ordre, leurs identifiants et leurs repères. Les seize ajouts prolongent le catalogue. Le déblocage reste d’une histoire par jour à minuit, heure de Paris, depuis la date déjà enregistrée par le serveur. Ni migration, ni nouveau compteur, ni changement aux gains. Les anciens signets numériques restent valides.

Un sélecteur permet de retrouver directement un chapitre disponible. Les chapitres à venir annoncent le délai et restent désactivés. La catégorie accompagne le titre. Les illustrations existantes sont réutilisées avec la mention Illustration d’ambiance, et ne sont pas présentées comme des photographies d’archives ou des vues exactes des nouveaux lieux.

Le catalogue de lecture est séparé des huit repères construits dans la scène. Les nouveaux récits n’ajoutent donc pas de bâtiments fictifs, de coordonnées approximatives ou de points superposés. Les deux nouveaux récits relatifs aux collections et à la naissance du musée retrouvent le repère existant du musée ; les autres restent des lectures dans le carnet. Aucun calcul supplémentaire dans la boucle de rendu.

## Sources consultées

Chaque nouveau texte contient un lien vers sa source. Les textes sont des reformulations courtes ; les éléments d’ambiance liés au jeu ne sont pas présentés comme des témoignages réels.

- Ville de Biscarrosse, Histoire de Biscarrosse : https://www.ville-biscarrosse.fr/histoire-biscarrosse/ — gares et Meyrie. La chronologie du Laté 38-02 de cette page présente une divergence avec le rapport communal et le musée ; cette date n’a pas été reprise.
- Musée de l’Hydraviation, fiche de visite : https://www.hydravions-biscarrosse.com/fiche-visite-en-francais.php?p=9 — Laté 521 et vol du 14 juillet 1939, équipements des Hourtiquets, passage à l’intérieur de l’aile du Laté 631. Les dates contradictoires relatives aux Hourtiquets sont évitées ; le texte situe seulement le développement dans les années 1930.
- Musée de l’Hydraviation, histoire du musée : https://www.hydravions-biscarrosse.com/histoire.php — exposition commémorative, anciens travailleurs et création en 1982.
- Bisca Grands Lacs, résiniers : https://www.biscagrandslacs.com/decouvrir/culture-traditions/les-resiniers-le-gemmage-dans-la-foret-des-landes
- Bisca Grands Lacs, Saint-Martin : https://www.biscagrandslacs.com/activites/sites-de-visites-musees-culture/eglise-saint-martin-de-biscarrosse — datation conservée avec son incertitude XIVe ou XVe siècle.
- Bisca Grands Lacs, échasses : https://www.biscagrandslacs.com/decouvrir/culture-traditions/les-echassiers-landais ; association Les Hérons des Lacs : https://lesheronsdeslacs.fr/index.php/initiations/
- Communauté de communes des Grands Lacs, lacs : https://www.ccgrandslacs.fr/vivre-ici/environnement-lacs-et-biodiversite/lacs/ — Petit Lac, canal et projet ancien ; présentation de Biscarrosse : https://www.ccgrandslacs.fr/nous-connaitre/territoire/biscarrosse/ — les trois plans d’eau.
- Comité départemental du tourisme des Landes, Montbron : https://www.tourismelandes.com/patrimoine-culturel/chateau-de-montbron-pcuaqu040fs000dd/ — fiche obtenue par recherche ; l’ouverture détaillée du site n’a pas abouti. Seuls les éléments explicitement retournés par cette fiche ont été repris.
- ONF, Lette du Vivier : https://www.onf.fr/vivre-la-foret/%2B/22bc::sentier-pedagogique-de-la-lette-du-vivier-biscarrosse-plage.html?lang=fr
- Ville de Biscarrosse, rapport de présentation 2019, page 20 : https://www.ville-biscarrosse.fr/wp-content/uploads/2020/02/RAPPORT-DE-PRESENTATION-web.pdf#page=20 — charte du 2 juillet 1277.

## Vérification

- Contrôle du catalogue : 24 identifiants uniques ; les huit entrées initiales et les huit repères sont exactement égaux à ceux de la version 58 ; illustrations présentes pour chaque chapitre ; bornage à 1, 8, 9 et 24 histoires disponibles selon l’ancienneté.
- `npm test` : sauvegardes, crédits, quotas, statistiques, collectif, PNJ, souvenirs et petits défis passent avec le nouveau catalogue.
- Aperçu normal, nouveau compte : 1 histoire disponible sur 24, les 23 suivantes désactivées et annoncées avec le bon délai.
- Aperçu avec compte de contrôle ancien dans une base SQLite en mémoire : 24 histoires disponibles. Les seize nouveaux chapitres ont été sélectionnés avec le sélecteur réel ; textes, titres, sources et illustrations cohérents. Dernier chapitre, navigation précédente/suivante et restauration de la dernière lecture après rechargement vérifiés.
- Le bouton de carte du nouveau chapitre sur les mécaniciens retrouve le repère du musée. Les huit points existants restent présents et la scène 3D se charge normalement.
- Formats 320 × 720, 390 × 844, 844 × 390 et fenêtre de bureau. Le sélecteur tient à 320 pixels sans débordement horizontal. Les textes défilent dans le panneau superposé, sans quitter le jeu.
- Aucune erreur de l’application observée dans la console.
- Le compte ancien et la page de dimensions sont des outils temporaires de contrôle, retirés avant construction. Le serveur d’aperçu ordinaire est rétabli. Aucun compte de production n’a été modifié.
- Le paquet doit être reconstruit, ses assets comparés aux sources et les modules journal.mjs et local-stories.mjs vérifiés dans le Worker compilé avant publication.

Captures du jeu réel en aperçu : [aviation](captures-histoires/aviation.jpg), [résiniers](captures-histoires/resiniers.jpg), [mobile](captures-histoires/mobile.jpg). Les vues avec 24 chapitres ouverts utilisent le compte ancien de contrôle. Les cadres mobiles vérifient la mise en page, sans simuler les performances d’un téléphone physique.
