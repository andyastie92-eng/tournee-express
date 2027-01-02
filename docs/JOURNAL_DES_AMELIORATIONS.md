# Journal des améliorations

Une entrée par jour, la plus récente en haut : ce qui a changé, ce qui a été testé, la fluidité mesurée et ce qu'il reste à vérifier sur un vrai téléphone.

## 02/01/2027 (suite, à la demande d'Andy) — refonte immersive, étape 1 : on arrive dans la rue
- **Pour le joueur :** en ouvrant le jeu, on n'attend plus sur la carte 2D : dès que la ville 3D est prête (≈ 1,5 s sur téléphone en rendu logiciel), l'accueil passe seul dans la rue, à côté de la voiture, avec le même cadrage qu'à la fermeture du guide. Le guide d'un nouveau joueur n'est jamais interrompu, et si le joueur touche « Plan » avant, son choix est respecté. Nouveau bouton de **vrai plein écran** dans le menu du haut (icône à quatre coins) : la barre d'adresse et les onglets disparaissent ; Échap ou le même bouton en sortent. Il est caché là où le navigateur ne le permet pas (Safari sur iPhone). Gains, quotas, délais, vitesses, sauvegardes, clés et API inchangés.
- **Pourquoi :** Andy a demandé une refonte immersive complète (plein écran 3D, menu, HUD, carte en onglet, graphismes, niveaux de qualité). Ses choix : une étape par jour par la tâche quotidienne, écrans existants renommés dans le menu, style landais plus riche plutôt que semi-réaliste. Les 13 étapes sont en tête de la feuille de route.
- **Comment :** `public/game.mjs` : `arriveIn3D()` appelée à la fin de `warmLiveCity()` (gardes : guide, tournée, panneau ou dialogue ouvert, onglet caché, « Plan » choisi) ; `initScreenFullscreen()` (API standard et préfixe `webkit`, état suivi par `fullscreenchange`) ; `public/index.html` et `styles.css` : bouton `#screen-fullscreen` ; nouveau `tests/immersive-regressions.mjs` (échoue sur l'ancien code) ; `tests/city-preparation-regressions.mjs` adapté ; sonde `tools/playtest/arrivee-3d.py`.
- **Ce qui a été testé :** `npm test` (14 séries) et `npm run build` ; `arrivee-3d.py` sur ordinateur (1280×800) et téléphone tactile (390×760) : guide ouvert sur la carte au premier lancement, 3D après « Faire le guide plus tard », 3D seule au rechargement (1,81 s / 1,45 s), plein écran entré puis quitté, « Plan » respecté, « Jouer » en 3D ; captures regardées ; `tournee.py` et `record-bilan.py` sur les deux appareils sans erreur JavaScript.
- **Fluidité (rendu logiciel, indicatif) :** à l'accueil en 3D, même coût qu'après la fermeture du guide (`batterie.py`, téléphone : 9,3 img/s en « Automatique », **0** en « Économie de batterie ») ; conduite inchangée.
- **Limites :** sur téléphone, la carte « En route avec… » cache encore une grande partie de la rue (étape 3, HUD) ; les bandeaux du haut et du bas prennent toujours ≈ 300 px sur 800 sur ordinateur (étape 1, suite). Le plein écran n'existe pas sur iPhone (limite de Safari).
- **À vérifier sur un vrai téléphone :** ouvrir le jeu (après le guide) : on doit arriver dans la rue en une à deux secondes ; sur Android, toucher l'icône de plein écran en haut, puis en sortir.

## 02/01/2027 — « Jouer » sans gel : la carte prend sa taille avant de dessiner
- **Pour le joueur :** quand on touche « Jouer », le bouton disparaît et la carte grandit. Avant, le jeu dessinait d'abord la ville à l'ancienne taille, jetait cette image, puis attendait qu'elle soit finie pour agrandir la carte : un gel de plus d'une seconde sur ordinateur en rendu logiciel. Maintenant la carte prend sa nouvelle taille **avant** le premier dessin : le départ est **≈ 2,8 fois plus court sur ordinateur** et ≈ 1,5 fois sur téléphone (mesures ci-dessous). Sur ordinateur, fermer le guide ne fait plus **sauter la carte de 15 px** : le bouton « Suivre la voiture » a désormais 44 px de haut dès l'accueil (comme sur téléphone, cible plus facile à viser), donc l'arrivée du bouton « Ouvrir le coffre » ne change plus la rangée. Gains, quotas, délais, vitesses, horaires, sauvegardes, clés `tournee-express-v1` et sa copie, files de crédits et API inchangés.
- **Pourquoi :** première ligne non cochée de la feuille de route. Mesure avant (`tools/playtest/redimension.py`, nouvelle sonde qui chronomètre chaque écriture de `width`/`height`) : les écritures identiques ne coûtent **rien** dans Chrome (l'idée « n'écrire que si ça change » seule n'aurait rien gagné) ; le coût était dans la seule dimension qui change, la hauteur : 250–800 ms à la fermeture du guide (carte 462 → 447 px) et 1,1–1,2 s à « Jouer » (447 → 496 px), parce qu'une image venait d'être dessinée à l'ancienne taille juste avant (ordre relevé : image du décor, image de `start()` à l'ancienne taille, redimensionnement qui attend les deux, nouveau dessin). Recherche : WebGL Fundamentals (ajuster la taille « just before we render »), spécification WHATWG (une écriture identique relance le redimensionnement), web.dev CLS (réserver la place avec `min-height`).
- **Comment :**
  - `public/game.mjs` : `sizeBuffer()` n'écrit que la dimension qui change et dit si un tampon a changé ; `resizeMap(w, h, redraw)` accepte `false` (le dessin suit) ou `'changed'` ; `syncMapSize()` lit la taille de la carte (style calculé) juste avant le `paint()` de `start()` ; l'observateur de taille, qui voit ensuite la même taille (à l'arrondi du millième près), met les mesures à jour sans redessiner ;
  - `public/styles.css` : `.map-actions #map-follow { min-height: 44px }` ; carte d'imports régénérée ;
  - nouveau `tests/resize-regressions.mjs` (ajouté à `npm test`), qui échoue sur l'ancien code ; `tools/playtest/record-bilan.py` : le clic sur « Continuer » ne bloque plus quand le bouton disparaît pendant le clic (course du script, constatée aussi sur `main`).
- **Ce qui a été testé :**
  - `npm test` (13 séries) et `npm run build` réussis (Node 22 ici) ;
  - `redimension.py`, 3 essais chacun : ordinateur, fermeture du guide 6 écritures dont une hauteur à 250–800 ms → **aucune** ; « Jouer » plus longue tâche 1 772–1 845 → **647–661 ms** (attente du redimensionnement 1,1–1,2 s → ≈ 0,6 s) ; téléphone, « Jouer » 571–594 → **≈ 210–426 ms** (attente 386 → 6 ms la plupart du temps) ;
  - captures avant/après de l'accueil, du guide fermé et du départ regardées (ordinateur 1280×800, téléphone 390×760) : seule différence, le bouton « Suivre la voiture » plus haut sur ordinateur ; vue 3D nette, à la bonne taille, au départ ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur et téléphone tactile, sans erreur JavaScript (seule la feuille Google Fonts reste bloquée par le réseau de test).
- **Fluidité (rendu logiciel, indicatif) :** pendant la conduite, inchangée (`mesure-dessin.py`, ordinateur : 52–53 dessins, 57 k triangles, ≈ 1,0–1,1 ms CPU médian, GPU ≈ 585 ms avant comme après). Aucune hausse.
- **Limites :** sur ordinateur, la carte est 15 px plus basse à l'accueil (celle qu'elle avait déjà une fois le guide fermé). La fermeture du guide garde une tâche d'≈ 1,1 s en rendu logiciel sans aucun redimensionnement (premiers dessins WebGL, à profiler) ; la fin de tournée (la carte rétrécit) n'est pas traitée. Aucun vrai GPU ici : l'attente d'une image est probablement très courte sur un vrai appareil, mais l'image jetée n'est plus dessinée du tout.
- **À vérifier sur un vrai téléphone :** toucher « Jouer » et sentir si la ville apparaît agrandie sans à-coup ; vérifier que la carte ne saute pas quand on ferme le guide (ordinateur) et que le bouton « Suivre la voiture » reste bien visible.

## 01/01/2027 — la ville 3D se prépare pendant qu'on lit le guide
- **Pour le joueur :** quand on touche « Je connais déjà » ou qu'on ferme le guide, la ville 3D apparaît **sans le gel d'une demi-seconde** qui précédait : elle s'est préparée en coulisse pendant que le joueur lisait le guide ou l'accueil, par petits morceaux, seulement quand le navigateur n'avait rien d'autre à faire. Si le joueur va plus vite que la préparation, le jeu termine simplement ce qui manque (jamais plus long qu'avant). La ville affichée est exactement la même. Gains, quotas, délais, vitesses, horaires, sauvegardes, clés `tournee-express-v1` et sa copie, files de crédits et API inchangés.
- **Pourquoi :** première ligne non cochée de la feuille de route (suite de la veille). Mesure avant : à la fermeture du guide, `createLiveCity` occupait 474–492 ms d'une seule traite (rendu logiciel). Recherche : Chrome for Developers (« Break up long tasks », rendre la main avec `scheduler.yield()` ou `setTimeout`), CrazyGames (« continuer à charger pendant le tutoriel »).
- **Comment :**
  - `public/map-live.mjs` : la partie sans WebGL (décor, rues, terrain 2048², atlas, masque d'eau, carte des hauteurs, sommets des bâtiments, routes et détails) passe dans un générateur `cityPreparation()` qui rend la main entre les étapes (et dès que 40 ms sont dépassées dans les boucles de sommets) ; `prepareLiveCity(pause)` l'avance ; `createLiveCity` appelle `takePreparedCity()`, qui termine d'un coup ce qui manque puis libère la préparation ; `mesh()` accepte des sommets déjà prêts ;
  - `public/game.mjs` : `warmLiveCity()` lancée à la fin du chargement : attend un moment libre (`requestIdleCallback`, repli `setTimeout`), prépare par étapes, puis construit la ville WebGL si le joueur n'est toujours pas en 3D et que l'onglet est visible ; rien ne se passe si la 3D est déjà ouverte ; carte d'imports régénérée ;
  - nouveau `tests/city-preparation-regressions.mjs` (ajouté à `npm test`) : avec un faux canevas et un faux WebGL, construction directe, préparée et interrompue à mi-chemin envoient les **209 maillages identiques octet pour octet** ; plusieurs étapes ; branchement dans le jeu. Le test échoue sur l'ancien code ;
  - `tools/playtest/ouverture-3d.py` : variable `ATTENTE` (0 = toucher tout de suite), tâches longues de l'accueil, de la fermeture du guide et de « Jouer » séparées.
- **Ce qui a été testé :**
  - `npm test` (12 séries) et `npm run build` réussis (Node 22 ici) ;
  - profil CDP de la fermeture du guide : `setView` 506 → 8 ms (ordinateur) et 484 → 7 ms (téléphone), `createLiveCity` n'y figure plus ;
  - `ouverture-3d.py`, 3 essais : téléphone, plus longue tâche après « Je connais déjà » 513 → 175 ms (5 s d'accueil) et ≈ 110 ms en touchant tout de suite ; « Jouer » inchangé (≈ 260 ms) ; pendant l'accueil, nouvelles tâches de 58 à 115 ms (étapes de préparation) au lieu d'une seule de ≈ 500 ms plus tard ;
  - captures de la vue 3D avant/après sur ordinateur (1280×800) et téléphone (390×760) regardées : ville identique, mêmes triangles (65 k / 58 k) et dessins ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur et téléphone tactile, sans erreur JavaScript (seule la feuille Google Fonts reste bloquée par le réseau de test).
- **Fluidité (rendu logiciel, indicatif) :** pendant la conduite, inchangée (téléphone ≈ 85 ms GPU, ordinateur ≈ 283 ms GPU, mêmes dessins). Aucune hausse.
- **Limites :** sur ordinateur, un autre blocage d'≈ 500 ms reste à la fermeture du guide et à « Jouer » : le redimensionnement du canevas WebGL attend la fin de l'image précédente, très lente en rendu logiciel ; probablement bref sur un vrai GPU (ajouté à la feuille de route pour vérification). La préparation prend un peu de mémoire dès l'accueil (celle que la 3D aurait prise de toute façon). Aucun vrai GPU ici.
- **À vérifier sur un vrai téléphone :** ouvrir le jeu, lire le guide quelques secondes puis toucher « Je connais déjà » : la ville 3D doit apparaître aussitôt ; pendant la lecture du guide, l'écran doit rester fluide (défilement, boutons).

## 31/12/2026 — la ville 3D s'ouvre deux fois plus vite
- **Pour le joueur :** au moment où l'on ferme le guide ou touche « Jouer », le jeu construit la ville 3D ; pendant ce temps l'écran ne répond plus. Ce gel est maintenant **presque deux fois plus court** (en rendu logiciel : ≈ 1,2–1,3 s → ≈ 0,67 s). Les nouveaux passants qui apparaissent en cours de tournée sont aussi préparés plus vite (même fonction). La ville affichée est exactement la même. Gains, quotas, délais, vitesses, horaires, sauvegardes, clés `tournee-express-v1` et sa copie, files de crédits et API inchangés.
- **Pourquoi :** première ligne non cochée de la feuille de route (envois de textures 2D et `willReadFrequently`). Mesure : les six envois de textures coûtent ≈ 140 ms (dont 112 ms pour le terrain 2048²) et `willReadFrequently` forcé sur tous les canevas 2D ne change rien (≈ 137–146 ms dans les deux cas, mêmes 4 avertissements « GPU stall ») : **non retenu**. Le profil de la même ouverture montrait en revanche que plus de la moitié de la construction (≈ 610 ms sur 1 170) se passait dans `mesh()`, qui empilait 20 nombres par sommet dans un tableau JavaScript avec `push(...)` et créait de petits tableaux à chaque face. Recherche : web-features (`willReadFrequently`), fil Chromium graphics-dev sur les relectures `ReadPixels`, web.dev « Optimize long tasks » (au-delà de 50 ms, l'interface ne répond plus).
- **Comment :**
  - nouveau `public/mesh-data.mjs` (sans dépendance, à plat dans `public/`) : `meshVertices()` compte d'abord les sommets, puis les écrit directement dans un `Float32Array` ; couleurs analysées une seule fois par teinte ;
  - `public/map-live.mjs` : `mesh()` appelle `meshVertices()` et envoie le tableau tel quel ; le calcul de la surface (`surfaceOf`) est inchangé ; carte d'imports et préchargements régénérés (`node scripts/module-graph.mjs --write`) ;
  - `tests/mesh-regressions.mjs` (ajouté à `npm test`) : garde l'ancienne écriture comme référence et vérifie que les sommets sont **identiques octet pour octet** sur des cas limites (sans z, sans alpha, face dégénérée, pentagone, face sans couleur) et sur toute la ville réelle (bâtiments détaillés et simplifiés, détails, routes : 618 k sommets) ; sous Node, 770–819 → 49–69 ms. Le test échoue sur l'ancien code ;
  - nouvelle sonde `tools/playtest/ouverture-3d.py` (envois de textures, plus longue tâche, avertissements, option `wrf`).
- **Ce qui a été testé :**
  - `npm test` (11 séries) et `npm run build` réussis (Node 22 ici) ;
  - profil CDP de l'ouverture, 3 essais avant / 3 après (ancien code remis temporairement) : `createLiveCity` ordinateur 1 102–1 469 → 643–758 ms, téléphone 1 089–1 438 → 636–676 ms ; `mesh` ≈ 510–720 → 150–220 ms (le reste est l'envoi `bufferData`, coûteux en rendu logiciel) ;
  - captures de la vue 3D avant/après sur ordinateur (1280×800) et téléphone (390×760) regardées : ville identique, mêmes triangles (65 k / 58 k) et appels de dessin ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur et téléphone tactile, sans erreur JavaScript (un premier essai sur ordinateur a manqué le bouton « Continuer » qui disparaissait pendant le clic, course du script ; deux nouveaux essais réussis). Seule la feuille Google Fonts reste bloquée par le réseau de test.
- **Fluidité (rendu logiciel, indicatif) :** pendant la conduite, inchangée (vue rue ≈ 0,3–0,5 ms CPU, mêmes dessins) ; seule l'ouverture de la ville est raccourcie. Aucune hausse.
- **Limites :** la construction reste une seule tâche d'≈ 0,67 s (ajouté à la feuille de route : la découper) ; les 4 avertissements « GPU stall » ont une autre origine, non trouvée aujourd'hui ; aucun vrai GPU ici.
- **À vérifier sur un vrai téléphone :** fermer le guide (ou toucher « Jouer ») et sentir si le petit blocage avant que la ville 3D apparaisse est plus court qu'hier ; la ville doit être strictement identique (maisons, routes, passants).

## 30/12/2026 — le jeu revient presque instantanément à la visite suivante
- **Pour le joueur :** quand on rouvre Tournée Express (le lendemain, ou après avoir fermé l'onglet), le jeu est prêt bien plus vite : le navigateur garde maintenant les 50 fichiers du jeu et la feuille de style sans redemander s'ils ont changé. À 150 ms de latence, sur téléphone, l'écran « Les quartiers se réveillent » laisse place au jeu en **0,64 s au lieu de 1,76 s**. Après une mise à jour, les fichiers modifiés (et eux seuls) sont retéléchargés. Rien d'autre ne change : gains, quotas, délais, vitesses, horaires, sauvegardes, clés `tournee-express-v1` et sa copie, files de crédits et API identiques.
- **Pourquoi :** première ligne non cochée de la feuille de route, sous condition « seulement si simple à générer ». Mesure préalable (`retour.py`, en servant tout en cache long pour estimer le gain possible) : 1,76 → 0,48 s sur téléphone ; le gain justifiait l'étape. Recherche : Philip Walton (« cascading cache invalidation » et carte d'imports), Banno (carte d'imports pour le cache), MDN (`max-age=31536000, immutable`).
- **Comment :**
  - aucun module source ne change : les imports restent `./map.mjs` ; `index.html` contient une **carte d'imports** (`<script type="importmap">`) qui redirige chaque `./x.mjs` vers `./x.mjs?v=<empreinte>`, avec les mêmes adresses pour les préchargements, les trois scripts d'entrée et `styles.css` ;
  - empreinte = 12 premiers caractères de l'empreinte SHA-256 du fichier (le même calcul que l'ETag) ;
  - `scripts/module-graph.mjs --write` régénère tout cela ; `npm test` et `npm run build` échouent si une empreinte est périmée (ajouté dans `CLAUDE.md`) ;
  - `worker/app.mjs` : `Cache-Control: public, max-age=31536000, immutable` **seulement** si `?v=` correspond au contenu servi ; sinon (empreinte inventée ou ancienne) `no-cache` comme avant ; `index.html` toujours revalidée (c'est elle qui annonce les nouvelles empreintes). Aucune règle d'économie touchée dans `worker/` ;
  - tests : `startup-regressions.mjs` (empreintes à jour, carte d'imports couvrant tous les modules, placée avant tout module, une seule) et `cache-regressions.mjs` (cache d'un an si l'empreinte est juste, `no-cache` pour 5 empreintes fausses, page jamais figée, 304 conservé). Les deux échouent sur l'ancien `index.html`.
- **Ce qui a été testé :**
  - `npm test` (10 séries) et `npm run build` réussis (Node 22 ici) ;
  - `retour.py 150` : téléphone 12 Ko / 1 756 ms → 2 Ko / 640 ms ; ordinateur 12 Ko / 1 789 ms → 2 Ko / 678 ms ; première visite inchangée (≈ 2,0 s, +4 Ko pour la carte d'imports) ;
  - aucune double requête (chaque module demandé une seule fois, toujours sous son adresse à empreinte, 50 modules) ; captures de la visite suivante à 0,8 s regardées : avant, encore l'écran de chargement ; après, le guide est déjà affiché ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur (1280×800) et téléphone tactile (390×760), sans erreur JavaScript ; version de test (`build.sh`) chargée depuis un serveur statique, sans erreur.
- **Fluidité (rendu logiciel, indicatif) :** inchangée, aucun code de rendu touché ; téléphone, vue rue 44 dessins, 62 k triangles, ≈ 0,8–1,0 ms CPU, ≈ 122–125 ms GPU avant comme après.
- **Limites :** le serveur d'aperçu est en HTTP/1.1 ; en production (HTTP/2) la revalidation coûtait déjà moins, le gain sera plus petit (au moins un aller-retour réseau). Un relais HTTP/2 local n'a pas pu servir de mesure : Chrome ne met rien en cache avec un certificat autosigné. Les images `.webp` restent revalidées (3 réponses 304).
- **À vérifier sur un vrai téléphone :** fermer puis rouvrir le jeu en 4G : il doit être prêt presque aussitôt ; après une mise à jour du jeu, vérifier que la nouveauté apparaît bien sans vider le cache. Sur un iPhone resté sous iOS 16.3 ou plus ancien (sans carte d'imports), le jeu doit se charger normalement (un peu plus de données au premier lancement).

## 29/12/2026 — épingles clients qui ne se chevauchent plus
- **Pour le joueur :** quand deux épingles clients tombent presque l'une sur l'autre à l'écran, elles s'écartent légèrement pour garder au moins 8 px d'espace entre elles : chaque visage reste lisible et facile à toucher. Le lieu sur la carte, le trajet et le chrono ne changent pas ; seul l'affichage est décalé, de quelques pixels au plus (au maximum la moitié de l'écart voulu, ≈ 22 px pour deux épingles exactement au même endroit). Gains, quotas, délais, vitesses, sauvegardes et clés inchangés.
- **Pourquoi :** première ligne non cochée de la feuille de route. Mesure avant : sur téléphone (390×760), Défi du jour, vue d'ensemble, deux clients à seulement **3 px** l'un de l'autre (en bas à gauche, près de Parentis). Recherche : Android recommande des cibles de 48 dp séparées de 8 dp ; OverlappingMarkerSpiderfier écarte les marqueurs superposés en cercle autour de leur lieu.
- **Comment :**
  - `tap-target.mjs` : `PIN_SPACING = 8` et `spreadOffsets(points, écart)` (fonction pure, déterministe, quelques passes de relâchement, décalage borné, deux épingles confondues placées côte à côte) ; pas de nouveau fichier, donc préchargements inchangés ;
  - `game.mjs` : `placeClientPins()` place les épingles clients (comme avant) puis applique le décalage par la propriété CSS `translate`, qui s'ajoute au `transform` existant ; positions calculées depuis la projection et la taille connue de la carte, **taille d'épingle lue une seule fois par redimensionnement** (pas de lecture de mise en page à chaque image) ; écriture seulement si la valeur change ; déclaration de `mapSize` remontée avant son premier usage ;
  - `tests/tap-target-regressions.mjs` : cas sans décalage, cas du téléphone (3 → 8 px, ±2,5 px), épingles confondues, groupe de trois borné et stable, branchement. Le test échoue sur l'ancien code (fonction absente) ;
  - nouveau `tools/playtest/epingles.py` : épingles clients visibles, écart minimal bord à bord, paires à moins de 8 px et décalage appliqué, en plan et à chaque cran de zoom.
- **Ce qui a été testé :**
  - `npm test` (10 séries) et `npm run build` réussis ;
  - `epingles.py` avant/après : téléphone, écart minimal 3 → 8 px, 1 → 0 paire trop proche, 2 épingles décalées de 2,5 px ; ordinateur (1280×800) : déjà 24 px, rien ne bouge ; captures regardées (les deux visages du bas sont séparés, rien d'autre ne bouge) ;
  - `toucher.py` sur téléphone tactile : l'épingle la plus proche du doigt est toujours choisie, voisines à 48 px en vue rapprochée ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur et téléphone tactile, sans erreur JavaScript (seule la feuille Google Fonts reste bloquée par le réseau de test).
- **Fluidité (rendu logiciel, indicatif) :** inchangée ; vue rue sur téléphone 44 dessins, 62 k triangles, 0,5–0,7 ms CPU comme le 27/12. Le calcul ne porte que sur les quelques épingles clients visibles.
- **À vérifier sur un vrai téléphone :** au Défi du jour, les deux clients proches de Parentis doivent être nettement séparés ; en vue 3D pendant la rotation de la caméra, les épingles proches ne doivent pas trembler (le calcul est déterministe, mais un léger glissement au moment où deux épingles se rapprochent est attendu).

## 28/12/2026 — réglage « Économie de batterie »
- **Pour le joueur :** Réglages › Qualité graphique propose maintenant « Économie de batterie », entre « Priorité à la fluidité » et « Priorité aux détails ». Le trajet reste à 30 images par seconde, la ville est dessinée en un peu moins de pixels, et surtout **le décor ne s'anime plus quand la voiture est à l'arrêt** (accueil, choix du client) : le téléphone ne redessine presque plus rien tant qu'on ne roule pas. Le choix est mémorisé. Gains, quotas, délais, vitesses, horaires, sauvegardes et clé principale inchangés ; le réglage est rangé dans la clé existante `tournee-express-quality` (une ancienne version lit une valeur inconnue comme « Automatique »).
- **Pourquoi :** première ligne non cochée de la feuille de route. Vérification préalable : « Fluidité » couvrait déjà 30 img/s, résolution réduite et détails simplifiés (vie ambiante coupée). Ce qui restait : le décor animé à 12 img/s entre deux trajets et une résolution identique à « Fluidité » sur téléphone. Recherche : rendu à la demande de Unity (ne pas redessiner à plein rythme une scène immobile), mode batterie de Meta ; l'API Batterie des navigateurs est trop peu disponible pour une bascule automatique.
- **Comment :**
  - `game-settings.mjs` : `QUALITIES`, `frameIntervalFor`, `detailFor`, `stillSceneryFor` (fonctions pures, comportement d'avant identique pour auto/fluidité/détails) ; « battery » : plafond de résolution 0,85 et budget 450 k pixels (fluidité : 1 et 700 k) ;
  - `game.mjs` : l'animation du décor à l'arrêt (`createSceneryMotion`) est coupée si `gameSettings.stillScenery()` ; la voiture, le coffre, les retours de livraison et le trajet restent animés ;
  - `index.html` : option et phrase d'explication ;
  - `tests/perf-meter-regressions.mjs` : rythme, détails, décor immobile, résolution batterie < fluidité sur téléphone et ordinateur, branchement, option et lecture de la clé. Le test échoue bien sur l'ancien code ;
  - nouveau `tools/playtest/batterie.py` : images WebGL dessinées par seconde à l'arrêt et en trajet, taille du canevas, pour chaque réglage.
- **Ce qui a été testé :**
  - `npm test` (10 séries) et `npm run build` réussis (Node 24) ;
  - `batterie.py` avant/après sur ordinateur (1280×800) et téléphone tactile (390×760) ; captures Fluidité / Batterie en trajet regardées : rendu un peu plus doux, interface identique, texte net ; capture du réglage sur téléphone ; choix conservé après rechargement, clé principale intacte ;
  - deux livraisons enchaînées (`tournee.py`) en Automatique et en Économie de batterie, et une tournée jusqu'au bilan (`record-bilan.py`), ordinateur et téléphone tactile, sans erreur JavaScript (seule la feuille Google Fonts reste bloquée par le réseau de test).
- **Fluidité (rendu logiciel, indicatif) :**
  - à l'arrêt, images réellement dessinées : téléphone 12 → 0,3 img/s, ordinateur 4,5 → 0,5 img/s (Fluidité → Batterie) ;
  - pixels du canevas 3D : téléphone 161 k → 117 k (−28 %), ordinateur 605 k → 450 k (−26 %) ;
  - en trajet : 15 → 18 img/s sur téléphone, 5 → 6 sur ordinateur ; réglages Automatique et Fluidité inchangés par rapport à avant.
- **À vérifier sur un vrai téléphone :** choisir « Économie de batterie », faire une tournée de 10 minutes et comparer la chaleur et la baisse de batterie avec « Automatique » ; vérifier que la ville reste assez nette sur un écran haute densité (résolution 0,85) ; à l'arrêt, le décor (vagues, pins) doit être immobile mais la voiture et le coffre réagir normalement.

## 27/12/2026 — temps GPU réel dans le compteur d'images
- **Pour le joueur :** rien ne change pendant le jeu. Pour qui affiche l'outil de mesure (Réglages › « Afficher le compteur d'images » ou `?perf=1`), le compteur indique maintenant aussi le temps que la carte graphique met réellement à dessiner une image (« ms GPU »), et les Réglages ajoutent « Temps GPU : … ms » ou « non proposé par ce navigateur ». Gains, quotas, délais, vitesses, sauvegardes et clés inchangés.
- **Pourquoi :** première ligne non cochée de la feuille de route. Le compteur ne mesurait que le temps JavaScript (CPU) : impossible de savoir si une saccade vient du code ou du dessin des pixels.
- **Comment :**
  - `render-budget.mjs` : `createGpuTimer(gl)` avec `EXT_disjoint_timer_query` (WebGL 1) ; une mesure à la fois, au plus 4 en attente, requêtes réutilisées, résultat lu seulement quand il est disponible, lot entier ignoré en cas de « disjoint », médiane des 30 dernières mesures ; `frameStatsLine` ajoute « ms GPU » ;
  - `map-live.mjs` : mesure autour du rendu de la ville (début après la remise à zéro des compteurs, fin après la poussière) ; **aucune mesure tant que le compteur est coupé** (`timing:gameSettings.measuring` passé par `game.mjs`) ; pas de nouveau fichier, donc préchargements inchangés ;
  - `tests/perf-meter-regressions.mjs` : fausse extension (absente, résultats différés, plafond de 4, réutilisation, « disjoint » ignoré puis reprise, coupure), ligne du compteur, branchements. Le test échoue bien sur l'ancien code.
- **Ce qui a été testé :**
  - `npm test` (11 séries) et `npm run build` réussis ;
  - `mesure-dessin.py` avant/après sur ordinateur (1280×800) et téléphone tactile (390×760) avec `?perf=1`, puis sans compteur, et avec l'extension masquée (message « non proposé ») ; capture du compteur sur téléphone : lisible, une ligne de plus ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur et téléphone tactile, sans erreur JavaScript (seule la feuille Google Fonts reste bloquée par le réseau de test).
- **Fluidité :** inchangée ; mêmes appels de dessin (48 en vue rue ordinateur, 44 sur téléphone), même rythme (≈ 4 et 12 img/s en rendu logiciel), CPU 0,7–1,6 ms comme avant. Enseignement : en rendu logiciel, le GPU prend ≈ 260–285 ms par image sur ordinateur et ≈ 70–80 ms sur téléphone pour ≈ 1 ms de CPU : la lenteur de l'environnement de test vient du dessin des pixels, pas du JavaScript.
- **À vérifier sur un vrai téléphone :** afficher le compteur en vue rue et noter « ms GPU » (Chrome Android propose souvent l'extension, Safari rarement : le message « non proposé » est alors normal) ; si le GPU dépasse nettement 16 ms, le coût par pixel est la prochaine piste (ligne ajoutée à la feuille de route).

## 26/12/2026 — écran de chargement vivant et guide raccourci
- **Pour le joueur :**
  - pendant « Les quartiers se réveillent », une petite voiture orange Speed Food traverse une route entre des pins maritimes au lieu d'un écran immobile ; elle reste arrêtée au milieu si la réduction des mouvements est demandée (réglage du téléphone ou réglage du jeu) ;
  - au premier lancement, la première étape du guide propose « Je connais déjà : jouer » : le guide se ferme (comme « Faire le guide plus tard », il reste disponible dans le menu ⋯) et une vraie tournée commence aussitôt, sans repasser par la carte.
  - Gains, quotas, délais, vitesses et sauvegardes inchangés ; le guide n'est pas marqué « terminé » (`guideDismissed`, comme « plus tard »), aucune récompense n'en dépend.
- **Pourquoi :** feuille de route (ligne du 22/12) ; Apple recommande de laisser les joueurs qui connaissent déjà les bases passer le tutoriel et jouer au plus vite.
- **Comment :**
  - `index.html` : route décorative (`aria-hidden`) en SVG intégré, aucune requête en plus ; bouton `driver-guide-known` ;
  - `styles.css` : animation par `transform` seul (traversée 2,6 s + léger rebond), uniquement sous `prefers-reduced-motion: no-preference` et seulement tant que `is-loading` est présent ; `.motion-reduced` l'arrête ; bouton de 44 px de haut sur toute la largeur (37 px au premier essai, corrigé) ;
  - `boot.mjs` applique le réglage « réduire les mouvements » du jeu dès l'écran de chargement (avant, il n'était lu qu'une fois le jeu chargé) ;
  - `driver-guide.mjs` : bouton visible seulement à l'étape 1, `exit(false, true)` ;
  - `tests/startup-regressions.mjs` : route décorative, animation réservée et coupée, `transform` seul, réglage lu dans `boot.mjs`, bouton à l'étape 1 seulement. Le test échoue bien sur l'ancien code.
- **Ce qui a été testé :**
  - captures avant/après de l'écran de chargement (game.mjs retardé de 4 s) et de l'étape 1 du guide, ordinateur 1280×800 et téléphone tactile 390×760 ;
  - « Je connais déjà » sur ordinateur et au toucher : guide fermé, tournée lancée (chrono qui défile, Clients ouvert), `guideDismissed` enregistré, guide non rouvert après rechargement ;
  - réduction des mouvements du système, réglage du jeu, et cas normal : 0, 0 et 2 animations ; voiture centrée quand elle est arrêtée ;
  - `npm test` (11 séries) et `npm run build` réussis ; deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur et téléphone tactile, sans erreur JavaScript (seule la feuille Google Fonts reste bloquée par le réseau de test).
- **Fluidité :** aucun changement de dessin 3D. Vue rue sur téléphone : 44 appels, 62 k triangles, 0,7 ms CPU (rendu logiciel, indicatif), comme le 25/12. L'animation du chargement ne touche que `transform` (composition) et s'arrête avec l'écran.
- **À vérifier sur un vrai téléphone :** la voiture roule sans saccade pendant le chargement en 4G ; elle reste immobile avec « Réduire les animations » activé ; au premier lancement (navigation privée), « Je connais déjà : jouer » lance bien une tournée.

## 25/12/2026 — plus aucune erreur 404 pendant une tournée
- **Pour le joueur :** l'onglet du navigateur affiche maintenant le petit symbole « SF » orange de Speed Food (le même que dans l'en-tête du jeu) au lieu d'une icône vide, et le jeu ne fait plus de requête inutile qui échouait. Rien d'autre ne change à l'écran. Gains, quotas, délais, vitesses et sauvegardes inchangés.
- **Pourquoi :** les deux 404 vus depuis le 21/12 étaient tous deux `/favicon.ico` : faute d'icône déclarée, le navigateur la demande à la racine, une fois au chargement (1,5 s) puis une seconde fois au départ de la tournée (≈ 16 s). Identifiées avec le journal de la console de Chrome (protocole de débogage), car l'événement `response` de Playwright ne les montrait pas.
- **Comment :**
  - `index.html` : `<link rel="icon">` avec un SVG intégré (`data:`), carré arrondi `#ff895a` et lettres « SF » `#22160f`, comme `.brand-symbol` : aucun fichier ni requête en plus, et rien à changer au chargeur de `public/` ni à la version de test (l'injection après `<title>` reste valable) ;
  - `tests/startup-regressions.mjs` vérifie une seule icône déclarée, en SVG intégré et orange Speed Food, dans `<head>`.
- **Ce qui a été testé :**
  - sonde de la console (`404.py`, non versionnée) sur une tournée de deux livraisons : avant 2 × `favicon.ico` 404 ; après aucune réponse en erreur, sur ordinateur (1280×800) et téléphone tactile (390×760). Seule reste la feuille Google Fonts, bloquée par le réseau de l'environnement de test ;
  - rendu de l'icône à 16, 32 et 64 px sur fond clair et sombre : lettres agrandies (34/64) pour rester lisibles en 16 px ;
  - `npm test` (11 séries) et `npm run build` réussis ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur et téléphone tactile, sans erreur JavaScript.
- **Fluidité :** aucun changement de dessin. Vue rue sur téléphone : 44 appels, 62 k triangles, 0,7 ms CPU (rendu logiciel, indicatif), comme le 24/12.
- **Constaté, non traité :** 4 avertissements « GPU stall due to ReadPixels » à l'ouverture de la ville 3D (envoi unique des textures dessinées en 2D), aucun pendant la conduite : ajouté à la feuille de route avec la piste `willReadFrequently`.
- **À vérifier sur un vrai téléphone :** l'onglet (ou l'écran des onglets) montre l'icône orange « SF » ; dans les outils du navigateur, plus de ligne `favicon.ico` en rouge.

## 24/12/2026 — visites suivantes : ne plus tout retélécharger (ETag)
- **Pour le joueur :** quand on revient sur le jeu (deuxième partie de la journée, lendemain), le navigateur ne retélécharge plus les ≈ 940 Ko de modules, images et styles : il demande « est-ce que ça a changé ? » et le serveur répond « non » (304). Le jeu est prêt environ 0,2 s plus tôt à 150 ms de latence, et c'est surtout beaucoup moins de données mobiles. Après une mise à jour du jeu, les fichiers modifiés sont bien renvoyés. Gains, quotas, délais, vitesses et sauvegardes inchangés.
- **Pourquoi :** les fichiers étaient servis en `Cache-Control: no-cache` sans validateur : le navigateur devait revalider à chaque visite mais n'avait rien pour le faire, donc il retéléchargeait tout.
- **Comment :**
  - `worker/app.mjs` : chaque fichier de `public/` reçoit un `ETag` fort (24 caractères de l'empreinte SHA-256 du contenu), calculé une seule fois par fichier ; le contenu décodé est gardé en mémoire (les images ne sont plus décodées du base64 à chaque demande) ; un `If-None-Match` correspondant (comparaison faible, liste, `*`) renvoie 304 sans corps avec `ETag` et `Cache-Control` ; `no-cache` est conservé ;
  - rien ne change pour `/api/*` (stats, crédits, communauté), les 404 et les 405 ; les crédits en attente et l'idempotence ne sont pas concernés ;
  - nouveau test `tests/cache-regressions.mjs` (ajouté à `npm test`) : ETag stable et distinct par fichier, 304 pour l'ETag exact, sa forme faible `W/`, une liste et `*`, 200 si la version a changé, HEAD, contenu identique à chaque demande, API sans ETag. Le test échoue bien sur l'ancien code.
- **Ce qui a été mesuré (`tools/playtest/retour.py`, nouvelle sonde, Chrome, latence 150 ms, 9 Mbit/s, médianes de 5 essais, serveur d'aperçu) :**
  - ordinateur 1280×800 : visite suivante 938 Ko → 11 Ko reçus, jeu prêt 1 972 → 1 777 ms ;
  - téléphone 390×760 : 938 Ko → 11 Ko, jeu prêt 2 008 → 1 780 ms ;
  - première visite inchangée (≈ 2,05 s) ;
  - piège noté dans la sonde : `page.route` (utilisé ailleurs pour couper les polices) désactive le cache HTTP de Playwright ; ici les polices sont coupées autrement ;
  - capture de la réouverture sur téléphone à 1,85 s : même écran avant/après, les pièces cumulées sont déjà affichées après.
- **Tests :**
  - `npm test` (11 séries) et `npm run build` réussis ; le bundle construit répond bien 304 ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur (1280×800) et sur téléphone tactile (390×760), sans erreur JavaScript.
- **Fluidité :** aucun changement de dessin. Vue rue sur téléphone : 44 appels, 62 k triangles, 0,7 ms CPU avant et 0,6 ms après (rendu logiciel, indicatif).
- **À vérifier sur un vrai téléphone / en production :**
  - rouvrir le jeu deux fois de suite en 4G : la deuxième ouverture doit être plus rapide ; dans les outils du navigateur, les fichiers doivent apparaître en 304 ;
  - vérifier que l'hébergement de production garde l'en-tête `ETag` (certains intermédiaires le passent en `W/"…"`, ce que le serveur accepte) ;
  - après la prochaine mise à jour, vérifier que les fichiers changés sont bien rechargés.
- **Constaté, non traité :** les deux 404 pendant une tournée sont toujours là (prochaine ligne de la feuille de route).

## 23/12/2026 — polices découvertes dès la page
- **Pour le joueur :** à l'ouverture, l'écran « Les quartiers se réveillent » apparaît plus tôt (environ 0,35 s à 150 ms de latence) et directement dans les bonnes polices Speed Food, au lieu de s'afficher d'abord avec une police de secours puis de changer d'aspect. Gains, quotas, délais, vitesses et sauvegardes inchangés.
- **Pourquoi :** les polices étaient appelées par un `@import` en tête de `styles.css`. Le navigateur devait recevoir la page, puis `styles.css`, puis ouvrir une connexion vers Google Fonts, puis recevoir la feuille des polices, puis ouvrir une autre connexion pour les fichiers : une cascade qui bloquait aussi le premier affichage.
- **Comment :**
  - `styles.css` ne contient plus d'`@import` ;
  - `index.html` déclare, juste avant `styles.css`, deux `preconnect` (`fonts.googleapis.com`, et `fonts.gstatic.com` en `crossorigin`, car les polices passent par CORS) puis la même feuille Google Fonts (mêmes familles, mêmes graisses, `display=swap`) ;
  - variante essayée et non retenue : feuille non bloquante (`media="print"` + `onload`) : 80 ms de mieux seulement, mais l'écran de chargement s'affiche d'abord dans une autre police puis saute ;
  - `tests/startup-regressions.mjs` vérifie l'absence d'`@import`, la présence des deux `preconnect` avant la feuille, et la feuille avant `styles.css`.
- **Ce qui a été mesuré (`tools/playtest/polices.py`, Chrome, latence 150 ms, 9 Mbit/s, médianes de 5 à 7 essais, serveur d'aperçu) :** les vraies polices Google sont hors d'atteinte ici ; un faux serveur local (`tools/playtest/faux-polices.mjs`) joue leur rôle avec un fichier de 18 Ko par police et un coût d'ouverture de connexion de 2 × latence.
  - ordinateur 1280×800 : premier affichage 1 064 → 680 ms, feuille des polices reçue 996 → 622 ms, polices prêtes 1 593 → 1 232 ms ;
  - téléphone 390×760 : premier affichage 1 032 → 676 ms, polices prêtes 1 579 → 1 234 ms ;
  - jeu prêt : 1 967 → 2 027 ms sur téléphone (≈ +60 ms) : les polices se téléchargent désormais en même temps que les modules et partagent le débit simulé. Écart faible, à surveiller sur un vrai réseau ;
  - captures à 0,8 s et 1,35 s du lancement sur téléphone : avant, le titre est d'abord dans la police de secours à 0,8 s ; après, il est déjà dans la bonne police.
- **Tests :**
  - `npm test` (10 séries) et `npm run build` réussis ; le test échoue bien si l'`@import` revient ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur (1280×800) et sur téléphone tactile (390×760), sans erreur JavaScript ; aucune réponse en erreur pendant le chargement.
- **Fluidité :** aucun changement de dessin. Vue rue sur téléphone : 44 appels, 62 k triangles, 0,7 ms CPU avant et 0,6 ms après (rendu logiciel, indicatif).
- **À vérifier sur un vrai téléphone :**
  - ouvrir le jeu en 4G après avoir vidé le cache : l'écran de chargement doit arriver plus vite et sans changement de police ;
  - vérifier que la version de test (qui bloque les requêtes externes) garde un affichage correct avec les polices de secours.
- **Constaté, non traité :** les deux 404 pendant une tournée sont toujours là (ajouté comme ligne à part dans la feuille de route).

## 22/12/2026 — premier lancement plus rapide (préchargement des modules)
- **Pour le joueur :** le jeu s'ouvre plus vite, surtout sur un réseau mobile : l'écran « Les quartiers se réveillent » disparaît environ 0,45 s plus tôt. Rien d'autre ne change à l'écran. Gains, quotas, délais, vitesses et sauvegardes inchangés.
- **Pourquoi :** le jeu charge 49 modules sans bundler, sur 5 niveaux d'imports (`game.mjs` → `map-live.mjs` → `map-3d.mjs` → …). Le navigateur ne découvrait chaque niveau qu'après avoir reçu le précédent : 5 allers-retours réseau à la suite.
- **Comment :**
  - `index.html` liste les 46 dépendances en `<link rel="modulepreload">` (chemins relatifs, les plus profondes d'abord, après les trois scripts d'entrée qui gardent la priorité) : tout part en parallèle dès la lecture de la page ;
  - la liste est générée par `scripts/module-graph.mjs` (`node scripts/module-graph.mjs`) depuis les vrais imports ;
  - nouveau test `tests/startup-regressions.mjs` : la liste doit être exactement le graphe des imports (un module ajouté ou retiré plus tard fait échouer `npm test`), sans doublon ni chemin absolu.
- **Ce qui a été mesuré (`tools/playtest/demarrage.py`, Chrome, latence 150 ms, 9 Mbit/s, polices coupées, médianes) :**
  - relais HTTP/2 local (proche de la production), ordinateur : modules reçus 1 488 → 965 ms, jeu prêt 1 756 → 1 309 ms ;
  - même relais, téléphone 390×760 : jeu prêt 1 771 → 1 317 ms ;
  - serveur d'aperçu HTTP/1.1 (6 connexions) : jeu prêt 2 406 → 2 056 ms ;
  - capture à 1,05 s du lancement sur téléphone : avant, encore l'écran de chargement ; après, le guide du livreur est déjà affiché.
- **Tests :**
  - `npm test` (10 séries) et `npm run build` réussis ; le nouveau test échoue bien si un préchargement est retiré ;
  - deux livraisons enchaînées (`tournee.py`) et une tournée jusqu'au bilan (`record-bilan.py`) sur ordinateur (1280×800) et sur téléphone tactile (390×760), sans erreur JavaScript.
- **Fluidité :** aucun changement de dessin. Vue rue sur téléphone : 44 appels, 62 k triangles, 0,8 ms CPU médian, comme hier (rendu logiciel, indicatif).
- **À vérifier sur un vrai téléphone :**
  - ouvrir le jeu en 4G après avoir vidé le cache : l'écran de chargement doit être plus court qu'avant ;
  - vérifier que la version de test (servie depuis un sous-dossier) se charge normalement.
- **Constaté, non traité (ajouté à la feuille de route) :**
  - les polices passent par un `@import` dans `styles.css` (cascade supplémentaire) ;
  - les fichiers sont servis en `no-cache` sans `ETag` : chaque visite retélécharge tout ;
  - deux ressources renvoient toujours 404 pendant une tournée.

## 21/12/2026 — viser l'épingle la plus proche du doigt
- **Pour le joueur :** toucher à côté d'une épingle client ou restaurant la sélectionne quand même, et quand deux épingles se chevauchent, c'est celle dont le centre est le plus proche du doigt qui est choisie. Un toucher franc sur une épingle visible n'est jamais détourné. Gains, quotas, délais, vitesses et sauvegardes inchangés.
- **Comment :**
  - nouveau module `public/tap-target.mjs`, branché sur la carte juste après le filtre des gestes (un glisser ou un pincement ne devient jamais un toucher) ;
  - portée : 30 px au doigt (la moitié des 48 dp recommandés par Android, plus une marge), 22 px à la souris, et toujours au moins 12 px (doigt) ou 8 px (souris) au-delà du bord des grandes épingles ;
  - seules les épingles visibles et actives comptent ; le clavier, les clics rejoués et les autres boutons de la carte ne sont pas touchés ;
  - le choix rejoue le clic de l'épingle : mêmes règles, aucune donnée enregistrée.
- **Ce qui a été mesuré (sonde `tools/playtest/toucher.py`, Défi du jour, Chrome) :**
  - téléphone 390×760 : touchers à 28 px du centre d'une épingle client de 36 px, entre 0 et 50 % réussis avant selon la scène, 100 % après ; à 12 et 20 px, inchangé (déjà bon) ;
  - ordinateur 1280×800 : à 28 px du centre d'une épingle de 45 px, 50 % avant (bord seulement), 100 % après ; un vrai clic à 28 px sélectionne bien le client et trace le trajet.
- **Tests :**
  - `npm test` (9 séries, dont la nouvelle `tests/tap-target-regressions.mjs` : plus proche, portée, égalité, toucher franc respecté, ordre après le filtre des gestes) et `npm run build` réussis ;
  - tournées jouées jusqu'au bilan sur ordinateur (1280×800) et sur téléphone tactile (390×760), plus deux livraisons enchaînées avec « Client suivant », sans erreur JavaScript ;
  - captures avant et après regardées (vue rue, sélection par un toucher décalé).
- **Fluidité :** aucun changement de dessin. Vue rue sur téléphone : 44 appels et 62 k triangles avant comme après, temps CPU médian 0,6 ms dans les deux cas (rendu logiciel, indicatif). Le calcul ne tourne qu'au moment d'un toucher.
- **À vérifier sur un vrai téléphone :**
  - toucher juste à côté d'une épingle client en vue rue, puis entre deux épingles proches : la plus proche doit être choisie ;
  - vérifier qu'un glisser de la carte ne sélectionne jamais rien.
- **Constaté, non traité :**
  - la mesure « points à 20 px » de `tournee.py` ne voit que la zone CSS (pas la visée) et les épingles restaurant y sont désactivées entre deux livraisons : utiliser `toucher.py` ;
  - en vue rue, les épingles proches du haut de la carte passent sous la barre de zoom (prochaine idée : écarter les épingles superposées) ;
  - deux ressources renvoient toujours 404 pendant une tournée.

## 21/12/2026 — boutique Speed Food (Hyperzod), à la demande d'Andy
- **Bouton sur le suivi :** code à coller dans Hyperzod (`integrations/hyperzod/bouton-suivi.html`) ; le bouton « Jouer à Tournée Express » n'apparaît que sur la page de suivi.
- **Retour au suivi :** bandeau dans le jeu, adresse vérifiée (https, domaine de la boutique).
- **Échange des crédits :** solde et seuils vérifiés côté serveur, coupon Hyperzod à usage unique, crédits rendus si Hyperzod refuse, nouvel essai sans doublon.
- **Mentions des remises :** pilotées par `HYPERZOD_COUPONS` (off, vérification, actif).
- **Tests :** `tests/hyperzod-regressions.mjs` ; parcours complets sur téléphone avec un faux Hyperzod local (création du coupon, fenêtre du code, bandeau, mentions masquées en vérification, adresse étrangère refusée, mode off inchangé) ; bouton testé sur une fausse page de suivi qui change de page sans recharger.
- **Pas testé :** le vrai Hyperzod (clé, chemin et champs de « Create Coupon » à confirmer), la vraie page de suivi.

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
