# Journal des améliorations

Une entrée par jour, la plus récente en haut : ce qui a changé, ce qui a été testé, la fluidité mesurée et ce qu'il reste à vérifier sur un vrai téléphone.

## 20/12/2026 (soir) — mesurer la fluidité et alléger le dessin
- **Pour le joueur :** rien ne change à l'écran, mais chaque image de la vue 3D demande environ 40 % d'appels de dessin en moins. Gains, quotas, délais, vitesses et sauvegardes inchangés.
- **Compteur d'images (outil de mesure, coupé par défaut) :**
  - case « Afficher le compteur d'images » dans Réglages, ou adresse avec `?perf=1` ;
  - affiche les images réellement dessinées par seconde, le temps de dessin CPU, les appels de dessin, les triangles, la vue (rue, quartier, large) et la résolution automatique ;
  - préférence dans sa propre clé `tournee-express-perf-hud`, la sauvegarde `tournee-express-v1` n'est pas touchée ;
  - texte fixe, sans animation ; placé sous la bulle Clients et transparent au toucher.
- **Temps de rendu par vue :** le résumé des Réglages donne la médiane par vue.
- **Correction de mesure :** l'ancien « rythme img/s » ignorait les intervalles de plus de 250 ms. Il affichait 43 img/s alors que le jeu n'en dessinait que 3 en rendu logiciel. Il compte désormais les images réellement dessinées sur la dernière seconde. La qualité automatique garde exactement sa règle.
- **Moins d'appels WebGL :**
  - un VAO par maillage quand `OES_vertex_array_object` existe, avec repli identique sinon. Les `vertexAttribPointer` passent d'environ 490–600 par image à presque 0 ;
  - l'uniforme sol n'est renvoyé que lorsqu'il change ;
  - les tronçons de route sont regroupés par îlot de 150 unités, dans leur ordre d'origine. Les routes passent d'environ 50 appels par image à 10.
- **Ce qui a été mesuré (Chrome, rendu logiciel SwiftShader, indicatif) :**
  - vue rue sur ordinateur : de 81–91 à 48–49 appels de dessin ; triangles stables, de 56 à 65 k selon la scène ;
  - zoom maximal : de 100 à 63 appels ;
  - répartition : environ 22 îlots de bâtiments, 13 de détails, 10 de routes et 1 à 6 PNJ ;
  - temps CPU médian de dessin : de 2,0 à 1,3–1,5 ms ; p95 de 29,8 à 16–19 ms. Le rendu logiciel est très bruité ;
  - PNJ (1 à 6 appels) et détails (environ 13) : pas de regroupement utile aujourd'hui.
- **Tests :**
  - `npm test` (8 séries, dont la nouvelle `tests/perf-meter-regressions.mjs`) et `npm run build` réussis ;
  - tournées complètes jouées jusqu'au bilan sur ordinateur (1280×800) et sur téléphone tactile (390×760), sans erreur JavaScript ;
  - captures avant et après regardées : routes, passages piétons et marquages intacts ;
  - compteur et réglage vérifiés sur téléphone.
- **À vérifier sur un vrai téléphone :**
  - ouvrir le jeu avec `?perf=1`, faire une tournée et noter les img/s et le temps CPU en vue rue et en vue large ;
  - vérifier qu'aucune route ne disparaît au loin pendant un trajet ;
  - repérer la vue qui chauffe le plus.
- **Constaté, non traité :**
  - en vue rue, les épingles restaurant ne réagissent pas à 20 px de leur centre. C'est la prochaine ligne de la feuille de route (toucher) ;
  - deux ressources renvoient 404 pendant une tournée (déjà présentes avant la journée).

## 20/12/2026 — reprise de la version 59
- **Jouabilité :**
  - bouton « Client suivant » entre deux livraisons ;
  - bulle Clients signalée tant qu'elle n'est pas ouverte ;
  - zones de toucher élargies ;
  - délai compact sur téléphone.
- **Visuel :**
  - toits et arbres du premier plan estompés quand ils cachent la voiture ;
  - débords de toit ;
  - maisons landaises à colombages ;
  - villas de plage ;
  - pins maritimes et sous-bois.
- **Envie de revenir :**
  - record à battre en direct ;
  - temps forts et carte du trajet dans le bilan ;
  - calendrier landais (Noël, 14 Juillet, été, Halloween) ;
  - lumière à l'heure réelle.
- **Plaisir :**
  - poussière derrière la voiture ;
  - rebond au chargement ;
  - confettis Speed Food pour une livraison à l'heure ;
  - ganivelles toute l'année et parasols en été ;
  - bas-côtés sableux et pistes cyclables.
- **Tests :**
  - `npm test` (7 séries) et `npm run build` réussis ;
  - tournées jouées sur ordinateur et sur téléphone (390 px) ;
  - version de test vérifiée dans l'affichage réel.
- **À vérifier sur un vrai téléphone :**
  - fluidité de la 3D ;
  - tramage du fondu ;
  - son du record sur iPhone.
