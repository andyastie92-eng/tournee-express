# Feuille de route — plaisir de jeu, fluidité, envie de revenir

Ce document guide la tâche quotidienne. Chaque jour, une amélioration concrète est faite, testée, puis notée dans `docs/JOURNAL_DES_AMELIORATIONS.md`. Cocher la ligne une fois la PR ouverte. Ajouter de nouvelles idées en bas, dans la bonne section, après recherche.

## Règles qui ne changent jamais
- Gains, quotas, délais, vitesses, crédits, seuils et calculs : identiques. Les fichiers `public/progression.mjs`, `public/reward-rules.mjs`, `worker/*` et les tests font référence. Aucune nouveauté ne rapporte de pièces, de jetons ou de crédits supplémentaires.
- Identité : Biscarrosse, Parentis et les Landes (pins, lacs, océan, dunes, airiaux) ; logo orange Speed Food ; voiture Premium d'Andy ; restaurants fictifs ; ton humain et convivial.
- Respect du joueur : pas de série qui punit une absence, pas de compte à rebours anxiogène pour revenir, pas de tirage au sort, pas de notification insistante. Toute animation est coupée avec la réduction des mouvements.
- Fluidité d'abord : chaque ajout 3D est mesuré, allégé en mode « Fluidité » et limité à ce qui est proche de la caméra.

## Ce que disent les jeux qui marchent (recherche du 20/12/2026)
- **Mini Motorways / Mini Metro :**
  - démarrage immédiat, une seule tâche au début, puis une montée progressive de la difficulté qui donne envie de relancer « encore une partie » ;
  - beaucoup de plaisir à regarder le petit monde s'animer (le « Wuselfaktor », la vie qui grouille) ;
  - le son accompagne l'action ;
  - un mode photo qui transforme la ville en carte postale.
- **Wordle :**
  - un défi par jour, le même pour tous : cela crée un rendez-vous et des conversations ;
  - le partage du résultat en petite grille sans rien dévoiler a fait sa diffusion.
- **Game feel (« juice ») :**
  - petits retours visuels et sonores à chaque action : poussière, rebond, légère secousse, éclat ;
  - toujours au service de l'action, sans masquer ce qui compte ;
  - un écran immobile paraît mort : prévoir des mouvements secondaires.
- **Animal Crossing :**
  - temps réel, saisons et fêtes datées ;
  - des habitants avec qui on tisse un lien, des rendez-vous doux plutôt que des obligations.
- **Recherche sur les récompenses quotidiennes :**
  - les connexions quotidiennes et les séries perdues sont vécues comme manipulatrices par une partie des joueurs ;
  - préférer un rituel agréable et facultatif.

## Technique de fluidité (recherche du 20/12/2026, soir)
- **MDN, bonnes pratiques WebGL :** regrouper les appels de dessin ; des VAO fixes évitent de redéclarer les attributs à chaque appel ; éviter `getError`/`readPixels` en production ; rendre dans un tampon plus petit sur mobile (déjà fait par la résolution automatique). Source : https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- **Mesure du temps GPU :** `EXT_disjoint_timer_query` (WebGL 1) donne un temps GPU asynchrone, mais sa disponibilité est limitée selon les navigateurs. Source : https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query
- **Instanciation :** `ANGLE_instanced_arrays` permettrait de dessiner tous les PNJ identiques en un appel ; inutile tant qu'ils restent à 1–6 appels par image. Source : https://webglfundamentals.org/webgl/lessons/webgl-instanced-drawing.html
- **Asphalt 9 / Game Mode Android :** un mode Batterie à 30 img/s a réduit la consommation jusqu'à 70 % sur certains appareils (35 % de temps de jeu en plus en moyenne). Source : https://developer.android.com/stories/games/gameloft-gamemode

## Cibles tactiles (recherche du 21/12/2026)
- **Accessibilité Android :** cibles d'au moins 48 × 48 dp (environ 9 mm, quelle que soit la taille de l'écran), séparées d'au moins 8 dp ; la zone sensible peut dépasser le dessin de l'icône. Source : https://support.google.com/accessibility/android/answer/7101858
- **Choisir la cible la plus proche :** quand le doigt tombe entre plusieurs petites cibles, on retient celle dont le centre est le plus proche, dans une portée limitée ; un toucher franc sur une icône visible n'est jamais détourné. Appliqué le 21/12 aux épingles de la carte.

## Premier lancement (recherche du 22/12/2026)
- **web.dev, `modulepreload` :** sans bundler, le navigateur ne découvre les imports d'un module qu'après l'avoir reçu (cascade) ; lister à plat toutes les dépendances transitives en `<link rel="modulepreload">` (les plus profondes d'abord) supprime la cascade, et le navigateur ne télécharge jamais deux fois le même module. Pris en charge par Chrome 66, Firefox 115, Safari 17. Source : https://web.dev/articles/modulepreload. Appliqué le 22/12.
- **CrazyGames :** sous 100 ms c'est instantané, 1 s « ça va », vers 10 s l'attention décroche ; mesurer jusqu'au premier vrai moment de jeu, pas jusqu'à l'écran de chargement ; charger d'abord ce qu'il faut pour la première partie, le reste pendant. Source : https://docs.crazygames.com/resources/getting-to-the-first-frame/
- **Poki :** chargement progressif (l'essentiel d'abord), éviter menus et écrans titres pour un nouveau joueur, garder le jeu le plus léger possible, écran de chargement engageant. Source : https://developers.poki.com/guide/easy-access
- **Constaté le 22/12 :** les polices sont chargées par un `@import` en tête de `styles.css` (cascade HTML → CSS → CSS des polices → polices), et les fichiers sont servis en `no-cache` sans `ETag` : chaque visite retélécharge tout.

## Polices et douceur (recherche du 23/12/2026)
- **web.dev, bonnes pratiques des polices :** un `<link>` placé tôt dans le document, accompagné de `preconnect`, livre la feuille plus vite qu'un `@import` ; la connexion vers `fonts.gstatic.com` doit être en `crossorigin` (les polices passent par CORS). Source : https://web.dev/articles/font-best-practices. Appliqué le 23/12.
- **Harry Roberts, « Speed Up Google Fonts » :** feuille chargée sans bloquer (`media="print"` puis `onload`) avec `preload` ; gain d'affichage mesuré en 3G, mais texte d'abord dans la police de secours. Essayé le 23/12 : −80 ms de plus seulement, au prix d'un saut de police sur l'écran de chargement ; non retenu. Source : https://raw.githubusercontent.com/csswizardry/csswizardry.github.com/refs/heads/master/_posts/2020-05-19-the-fastest-google-fonts.md
- **Kitfox Games, « Designing for Coziness » :** un jeu douillet repose sur la sécurité, l'abondance et la douceur ; les mécaniques douillettes doivent être facultatives et plaisantes pour elles-mêmes, les récompenses extérieures (statut, progression) peuvent abîmer ce sentiment. Source : https://medium.com/kitfox-games/designing-for-coziness-d33d2519a59e

## Visites suivantes (recherche du 24/12/2026)
- **web.dev, « HTTP Cache » :** `Cache-Control: no-cache` oblige le navigateur à revalider à chaque utilisation ; avec un `ETag`, le serveur répond 304 (« garde ce que tu as ») sans renvoyer le fichier. Pour des adresses versionnées (empreinte dans le nom), `max-age=31536000` évite même la question. Source : https://web.dev/http-cache/. ETag appliqué le 24/12.
- **MDN, `If-None-Match` :** comparaison faible (`W/"x"` vaut `"x"`) ; un 304 reprend `Cache-Control`, `ETag`, `Vary`… qu'aurait portés le 200. Source : https://developer.mozilla.org/docs/Web/HTTP/Headers/If-None-Match
- **Cloudflare, en-têtes ETag :** la compression peut transformer un ETag fort en `W/"…"` ; un ETag sans guillemets est supprimé. D'où la comparaison faible et des guillemets obligatoires. Source : https://developers.cloudflare.com/cache/reference/etag-headers/
- **Piste suivante :** noms de fichiers à empreinte + `max-age` d'un an supprimeraient même les 57 allers-retours de revalidation ; demande de changer les imports et le préchargement : à peser plus tard.

## Requêtes inutiles et douceur de fin de journée (recherche du 25/12/2026)
- **OpenReplay, « Fix 404 favicon.ico » :** sans `<link rel="icon">`, le navigateur demande `/favicon.ico` à la racine (WHATWG) ; robots, aperçus de liens et lecteurs RSS l'ignorent et demandent quand même `/favicon.ico`. Source : https://blog.openreplay.com/fix-404-favicon-ico-error/. Constaté le 25/12 : les deux 404 d'une tournée étaient `/favicon.ico` (au chargement, puis au départ de la tournée) ; icône SVG intégrée à la page.
- **Chromium graphics-dev, « GLES2::ReadPixels stalling » :** une relecture GPU vient de `getImageData`, `toDataURL`, `toBlob` ou d'un `drawImage` depuis un canevas accéléré ; l'option `getContext('2d', { willReadFrequently: true })` garde le canevas côté processeur ; avec le rendu logiciel la relecture est plus lente qu'avec un vrai GPU. Source : https://groups.google.com/a/chromium.org/g/graphics-dev/c/Q_29VVa-Vfc. Constaté le 25/12 : 4 messages « GPU stall due to ReadPixels » à l'ouverture de la ville 3D (envoi des textures dessinées en 2D), aucun pendant la conduite.
- **Cozy Grove (Vice, 2021) :** après une vingtaine de minutes, le jeu dit qu'on peut s'arrêter et revenir demain, sans l'imposer ; le développeur parle de rythmer le récit plutôt que de limiter le joueur, pour laisser le sentiment d'avoir accompli quelque chose et d'avoir quelque chose à attendre. Source : https://www.vice.com/en/article/bvx9vw/cozy-grove-is-ok-telling-players-to-log-off-its-delightful

## Accueil et guide (recherche du 26/12/2026)
- **Apple, « Onboarding for Games » :** certains joueurs connaissent déjà les bases ou veulent jouer tout de suite : prévoir un moyen de passer l'introduction et le tutoriel ; laisser jouer librement le plus tôt possible ; garder une section de référence consultable à tout moment (exemple : un bouton « Comment jouer » qui rejoue le tutoriel). Source : https://developer.apple.com/app-store/onboarding-for-games/. « Je connais déjà : jouer » appliqué le 26/12.
- **web.dev, animations performantes :** se limiter à `transform` et `opacity` (étape de composition, sans mise en page ni peinture) ; `will-change` avec parcimonie, seulement en cas de problème mesuré. Source : https://web.dev/articles/animations-guide. Voiture de l'écran de chargement animée par `transform` seul, sans `will-change`.

## Temps GPU et boucle sans pression (recherche du 27/12/2026)
- MDN : `EXT_disjoint_timer_query` est réservé à WebGL 1 (WebGL 2 a son propre `EXT_disjoint_timer_query_webgl2`) et marqué « disponibilité limitée » ; durées en nanosecondes. Khronos : ne lire un résultat que lorsqu'il est disponible et ignorer tout lot touché par `GPU_DISJOINT_EXT`. Sources : https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query, https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query/
- Tatomamo Games (jeu de cuisine « cosy ») : pas d'écran d'échec, minuteurs qui récompensent la vitesse sans punir la lenteur, retour encourageant même pour un résultat imparfait, niveaux courts, pas d'amélioration obligatoire. Source : https://dev.to/tatomamo_games/designing-a-stress-free-game-loop-balancing-engagement-vs-pressure-2976

## Économie de batterie (recherche du 28/12/2026)
- **Unity, « on-demand rendering » :** « Menus tend to be relatively simple Scenes and as such do not need to render at full speed » ; baisser le rythme quand le contenu est le plus souvent immobile et revenir à plein rythme dès un toucher ; économies d'énergie annoncées sans chiffre. Source : https://unity.com/en/blog/technology/how-on-demand-rendering-can-improve-mobile-performance. Appliqué le 28/12 : décor immobile entre deux trajets en « Économie de batterie ».
- **Meta, mode économie de batterie (Horizon) :** rafraîchissement abaissé, résolution réduite en périphérie, pas de montée en fréquence ; les applications sont invitées à réduire la finesse visuelle et couper les effets non essentiels. Source : https://developers.meta.com/horizon/essentials/battery-saver-mode/
- **MDN, Battery Status API :** « disponibilité limitée », hors Baseline, contexte sécurisé seulement. Source : https://developer.mozilla.org/docs/Web/API/Battery_Status_API. Conséquence : pas de bascule automatique selon la batterie ; le mode reste un choix explicite du joueur.

## Épingles superposées (recherche du 29/12/2026)
- **Google, Accessibilité Android :** « Consider making touch targets at least 48x48dp, separated by 8dp of space or more » ; 48 dp ≈ 9 mm quel que soit l'écran ; pour de très petits boutons proches, les zones sensibles ne peuvent pas toujours être agrandies sans se chevaucher. Source : https://support.google.com/accessibility/android/answer/7101858. Appliqué le 29/12 aux épingles clients.
- **OverlappingMarkerSpiderfier (cartes Google/Leaflet) :** les marqueurs qui se chevauchent (rayon `nearbyDistance` de 20 px par défaut) sont écartés en cercle jusqu'à 8, en spirale au-delà, et reliés à leur vrai lieu par une fine « jambe ». Source : https://github.com/terikon/OverlappingMarkerSpiderfier. Ici, avec au plus quelques clients, un simple écartement symétrique suffit ; idée de « jambe » notée dans la liste.

## Adresses à empreinte (recherche du 30/12/2026)
- **Philip Walton, « Cascading Cache Invalidation » :** une empreinte dans le nom d'un fichier oblige à changer aussi tous les fichiers qui l'importent ; avec une carte d'imports, « the source code of your modules can safely reference the un-revisioned module names ». Source : https://philipwalton.com/articles/cascading-cache-invalidation/. Appliqué le 30/12 : sources inchangées, seule `index.html` porte les empreintes.
- **Banno, « Improving caching with import maps » :** clés non versionnées, valeurs à empreinte ; une balise `<script src>` n'utilise pas la carte d'imports (d'où les scripts d'entrée versionnés directement) ; prévoir le cas des navigateurs sans carte d'imports. Source : https://banno.com/articles/improving-caching-with-import-maps/.
- **MDN, Cache-Control :** `immutable` = pas de revalidation même au rechargement ; recommandation `max-age=31536000, immutable` pour les fichiers dont l'adresse porte une version. Source : https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control.

## Ouverture de la ville 3D (recherche du 31/12/2026)
- **web-features (WebDX), `willReadFrequently` :** « permits the browser to optimize for frequent `getImageData()` calls by avoiding hardware acceleration » ; Baseline « Newly Available » depuis le 16/09/2024 (Chrome 99, Firefox 28, Safari 18). Source : https://web-platform-dx.github.io/web-features-explorer/features/canvas-2d-willreadfrequently
- **Chromium graphics-dev :** une relecture `ReadPixels` vient de `toDataURL`/`toBlob`/`getImageData` sur un canevas accéléré, d'un `drawImage` d'une source accélérée vers un canevas qui ne l'est pas, ou d'un `CanvasPattern` créé depuis une image accélérée ; `willReadFrequently` revient à dire « n'utilise pas le GPU ». Source : https://groups.google.com/a/chromium.org/g/graphics-dev/c/Q_29VVa-Vfc. Essayé le 31/12 sur tous les canevas 2D : ni plus rapide ni moins d'avertissements ; non retenu.
- **web.dev, « Optimize long tasks » :** « Any task that takes longer than 50 milliseconds is a long task » ; pendant ce temps l'interface ne répond plus ; découper le travail et rendre la main (`scheduler.yield()` : Chrome 129, Firefox 142, pas Safari ; repli `setTimeout(…, 0)`). Source : https://web.dev/articles/optimize-long-tasks. Constaté le 31/12 : la construction de la ville 3D est une seule tâche de ≈ 1,2 s, dont plus de la moitié dans le remplissage des sommets ; ramenée à ≈ 0,67 s.

## Préparer pendant l'accueil (recherche du 01/01/2027)
- **Chrome for Developers, « Break up long tasks » :** rendre la main régulièrement (« yield control back to the browser periodically with `scheduler.yield()` »), avec un repli `setTimeout` pour les navigateurs qui ne l'ont pas. Source : https://developer.chrome.com/docs/modern-web-guidance/guides/performance/break-up-long-tasks
- **CrazyGames, « Getting to the first frame » :** « Continue loading main-game content while the player is in the tutorial » ; garder l'initialisation légère et reporter le travail lourd. Source : https://docs.crazygames.com/resources/getting-to-the-first-frame/. Appliqué le 01/01 : la ville 3D se prépare pendant que le joueur lit le guide ou l'accueil, par étapes de moins de ≈ 120 ms, aux moments où le navigateur est libre (`requestIdleCallback`).

## Redimensionner sans attendre (recherche du 02/01/2027)
- **WebGL Fundamentals, « Resizing the canvas » :** ne réécrire la taille du canevas que si elle diffère (« Check if the canvas is not the same size ») et ajuster la taille « just before we render so it will always adjust the canvas to our desired size just before drawing » ; `ResizeObserver` pour suivre la taille. Source : https://webglfundamentals.org/webgl/lessons/webgl-resizing-the-canvas.html. Appliqué le 02/01 : taille prise juste avant le premier dessin de la tournée.
- **WHATWG, élément `canvas` :** les étapes de redimensionnement « also run when the width or height content attribute is set to the value it already has » (une écriture identique remet le canevas 2D à zéro). Source : https://html.spec.whatwg.org/multipage/the-canvas-element.html. Constaté le 02/01 : dans Chrome, une écriture identique sur le canevas WebGL ne coûte rien ; garde ajoutée pour les autres navigateurs.
- **web.dev, « Optimize CLS » :** « add a `min-height` CSS rule to reserve space » pour ce qui apparaît plus tard. Source : https://web.dev/articles/optimize-cls. Appliqué le 02/01 : rangée des boutons sous la carte à 44 px dès l'accueil sur ordinateur (le bouton du coffre ne fait plus sauter la carte).

## À faire, dans l'ordre (une ligne = une journée, sauf mention)
### Refonte immersive (demande d'Andy du 02/01/2027, prioritaire, dans cet ordre)
Choix d'Andy du 02/01 : une étape par jour par la tâche quotidienne ; menu = écrans existants renommés (pas de classement entre joueurs) ; style landais illustré, plus riche, pas de semi-réalisme lourd. Économie, sauvegardes et règles intangibles inchangées ; tout ajout 3D mesuré et allégé en « Fluidité ».
- [x] Étape 1 — Plein écran 3D : l'accueil passe seul en 3D dès que la ville est prête (jamais pendant le guide, une tournée, un panneau, ni si le joueur a choisi « Plan ») ; bouton de vrai plein écran du navigateur dans le menu (caché là où l'API manque, Safari iPhone). *(02/01 : 3D à l'accueil à ≈ 1,8 s (ordinateur) et ≈ 1,45 s (téléphone) du chargement ; sonde `tools/playtest/arrivee-3d.py`.)*
- [ ] Étape 1, suite — Surface de jeu : mesurer la part de l'écran prise par les bandeaux (ordinateur ≈ 300 px sur 800 : menu 56, score 72, outils 50, étapes 33, boutons 56, état 34) ; fusionner score, outils et étapes en une seule barre fine posée sur la 3D, sans rien retirer.
- [ ] Étape 2 — Menu supérieur compact et translucide, regroupant les écrans existants sous des noms clairs : Jeu 3D, Carte, Équipe (livreurs), Garage (voiture d'Andy, tenues), Histoires, Missions (défi du jour, objectifs), Statistiques, Mes gains (finances), Réglages ; tout s'ouvre en panneau superposé. Garder chaque bouton actuel accessible.
- [ ] Étape 3 — HUD de livraison : panneau Clients, carte « En route avec… » et suivi réduits de 30 à 40 % (essentiel seulement, détails au toucher), repliables, jamais sur la voiture ni la route devant elle ; lisibilité vérifiée sur téléphone 390×760.
- [ ] Étape 4 — Carte 2D dans un onglet « Carte » du menu : restaurants, clients, itinéraire et position de la voiture ; retour instantané à la 3D sans interrompre la livraison.
- [ ] Étape 5 — Trottoirs, bordures, passages piétons et marquages au sol près de la caméra (allégés en « Fluidité »).
- [ ] Étape 6 — Ambiances par secteur : bourg et commerces, quartiers résidentiels, pinède, départementales, bords de lac, plage et dunes (palette, végétation, mobilier propres à chacun).
- [ ] Étape 7 — Façades et toitures plus variées (moins de répétition), mobilier urbain (bancs, panneaux, lampadaires, poubelles).
- [ ] Étape 8 — Ciel dégradé et brume de distance légère ; lumière ambiante plus douce ; reflets simples sur la voiture.
- [ ] Étape 9 — Caméra de poursuite : distance qui suit la vitesse, mouvements lissés, jamais cachée par un bâtiment (toits estompés existants) ; coupée avec la réduction des mouvements.
- [ ] Étape 10 — Voitures de décor et passants : plus de variété, marche plus naturelle, roues qui tournent.
- [ ] Étape 11 — Qualité graphique en quatre niveaux (Faible, Moyen, Élevé, Ultra) plus « Automatique », à partir des réglages actuels (Fluidité, Économie de batterie, résolution automatique) ; viser 60 img/s sur appareil performant, 30 stables ailleurs.
- [ ] Étape 12 — Optimisations selon mesures : niveaux de détail, instanciation des objets répétés (pins, lampadaires), élimination hors champ, textures plus légères.
- [ ] Étape 13 — Vérification complète sur ordinateur et téléphone de toutes les fonctions existantes (tournée, guide, histoires, équipe, carnet, gains, réglages, sauvegardes).

### Fluidité et jouabilité
- [x] Mesurer la fluidité réelle : compteur d'images en option développeur, temps de rendu par vue, nombre d'appels de dessin. Réduire les appels de dessin des détails (regroupement par îlot déjà en place ; vérifier les pins et les PNJ). *(20/12 : compteur, VAO, routes regroupées ; PNJ = 1 à 6 appels, détails ≈ 13, rien à regrouper de plus aujourd'hui.)*
- [x] Toucher : agrandir la zone sensible des épingles clients en vue rue quand elles se chevauchent ; viser l'épingle la plus proche du doigt. *(21/12 : `public/tap-target.mjs`, portée 30 px au doigt, 22 px à la souris, marge au-delà des grandes épingles.)*
- [x] Premier lancement : réduire le temps avant la première action utile (préchargement, écran de chargement vivant, guide raccourci si déjà joué ailleurs). *(22/12 : préchargement des 46 modules, jeu prêt en 1,3 s au lieu de 1,76 s à 150 ms de latence en HTTP/2 ; écran vivant et guide raccourci repris ci-dessous.)*
- [x] Polices : remplacer l'`@import` de `styles.css` par des `<link rel="preconnect">` et un `<link rel="stylesheet">` dans `index.html` (découverte en parallèle) ; mesurer avec `tools/playtest/demarrage.py` (polices réelles nécessaires, hors d'atteinte dans l'environnement de test actuel). *(23/12 : premier affichage 1,03 → 0,68 s et polices prêtes 1,58 → 1,23 s à 150 ms de latence, mesuré avec un faux serveur de polices, `tools/playtest/polices.py`.)*
- [x] Visites suivantes : ajouter un `ETag` aux fichiers servis pour que le navigateur réponde « inchangé » (304) au lieu de tout retélécharger ; vérifier l'idempotence et ne rien changer aux réponses de l'API. *(24/12 : 940 Ko → 11 Ko reçus à la visite suivante, jeu prêt ≈ 1,99 → 1,78 s à 150 ms de latence ; API inchangée.)*
- [x] Deux ressources renvoient 404 pendant une tournée (constaté depuis le 21/12, aucune au chargement) : les identifier et les corriger. *(25/12 : c'était `/favicon.ico` deux fois ; icône « SF » orange intégrée en SVG dans `index.html`, plus aucune réponse en erreur sur une tournée.)*
- [x] Écran de chargement vivant et guide raccourci : petite voiture qui roule sur l'écran de chargement (immobile avec la réduction des mouvements) ; proposer « Je connais déjà » dès la première étape du guide. *(26/12 : voiture orange qui traverse les pins, `transform` seul, arrêtée avec la réduction des mouvements du système ou du jeu ; « Je connais déjà : jouer » à l'étape 1 lance directement une tournée.)*
- [x] Mesurer le temps GPU réel avec `EXT_disjoint_timer_query` quand le navigateur le propose (extension WebGL 1 à disponibilité limitée, résultats asynchrones à ignorer en cas de « disjoint ») et l'ajouter au compteur d'images. *(27/12 : « ms GPU » dans le compteur et les Réglages, mesuré seulement quand le compteur est affiché, 4 mesures en attente au plus ; en rendu logiciel ≈ 260–285 ms GPU pour ≈ 1 ms CPU sur ordinateur.)*
- [x] Mode « économie de batterie » explicite : 30 img/s et effets simplifiés, à l'image du mode Batterie d'Asphalt 9 (jusqu'à 70 % d'énergie en moins sur certains appareils selon Gameloft). Vérifier d'abord ce que « Priorité à la fluidité » couvre déjà. *(28/12 : « Fluidité » couvrait déjà 30 img/s et détails simplifiés ; nouveau réglage « Économie de batterie » : en plus, résolution plafonnée à 0,85 et 450 k pixels, décor immobile entre deux trajets (≈ 12 → 0,3 img/s dessinées à l'arrêt sur téléphone).)*
- [x] Épingles superposées : quand deux épingles affichées sont à moins de 8 dp l'une de l'autre, les écarter légèrement à l'écran (sans bouger le lieu sur la carte), pour respecter l'espacement recommandé par Android. *(29/12 : épingles clients écartées par la propriété CSS `translate`, décalage borné à la moitié de l'écart voulu ; sur téléphone, Défi du jour, écart minimal 3 → 8 px, deux épingles décalées de 2,5 px.)*
- [x] Adresses à empreinte (`game.mjs?v=…` ou nom haché) et `max-age` long pour éviter même la revalidation ; à faire seulement si le préchargement et les imports restent simples à générer. *(30/12 : `?v=` = début de l'empreinte SHA-256, carte d'imports générée par `node scripts/module-graph.mjs --write` ; cache d'un an seulement si l'empreinte correspond ; visite suivante prête en 0,64 s au lieu de 1,76 s sur téléphone à 150 ms de latence.)*
- [x] Ouverture de la ville 3D : mesurer le coût des 4 envois de textures dessinées en 2D (« GPU stall due to ReadPixels » vu le 25/12) et essayer `willReadFrequently: true` sur ces canevas temporaires ; ne garder que si le premier affichage 3D est plus rapide sur un vrai GPU. *(31/12 : six envois ≈ 140 ms dont 112 ms pour le terrain 2048², `willReadFrequently` sans effet, non retenu ; le vrai coût était le remplissage des sommets : `public/mesh-data.mjs` écrit directement dans un `Float32Array`, construction de la ville 1,2–1,3 s → ≈ 0,67 s, sommets identiques octet pour octet ; sonde `tools/playtest/ouverture-3d.py`.)*
- [x] Ouverture de la ville 3D, suite : la construction reste une tâche unique d'≈ 0,67 s (rendu logiciel) au moment où le joueur ferme le guide ou touche « Jouer ». La découper en étapes avec retour à la main entre elles (`scheduler.yield()` ou `setTimeout`, web.dev) ou la lancer pendant un moment calme de l'accueil ; mesurer avec `ouverture-3d.py` (plus longue tâche). *(01/01 : préparation par étapes pendant l'accueil (`prepareLiveCity`, `requestIdleCallback`), puis construction WebGL quand le navigateur est libre ; `setView` à la fermeture du guide 484–506 → 7–8 ms, plus longue tâche après « Je connais déjà » sur téléphone 513 → 175 ms ; sommets identiques octet pour octet.)*
- [x] Sur ordinateur, quand la zone de carte change de taille (fermeture du guide, « Jouer »), le redimensionnement du canevas WebGL bloque ≈ 500 ms en rendu logiciel (attente de la fin de l'image précédente, ≈ 280 ms GPU) ; vérifier avec le compteur sur un vrai ordinateur. Si c'est sensible, n'écrire `width`/`height` que s'ils changent et les écrire ensemble au prochain dessin. *(02/01 : écritures identiques déjà gratuites dans Chrome, garde ajoutée quand même ; la vraie cause : une carte qui changeait de hauteur deux fois et une image jetée dessinée à l'ancienne taille. Fermeture du guide sur ordinateur : plus aucun redimensionnement (rangée de boutons stable à 44 px) ; « Jouer » : taille prise avant le premier dessin, plus longue tâche ordinateur 1 772–1 845 → 651 ms, téléphone ≈ 580 → ≈ 394 ms ; sonde `tools/playtest/redimension.py`.)*
- [ ] Fin de tournée : la rangée « Jouer » revient et la carte rétrécit ; même traitement (taille prise avant le dessin du bilan) si `redimension.py`, étendu au bilan, montre la même image jetée.
- [ ] Sur ordinateur, la fermeture du guide garde une tâche d'≈ 1,1 s en rendu logiciel, sans redimensionnement : premiers dessins WebGL (compilation des nuanceurs, premiers envois) ; profiler avant toute correction et vérifier sur un vrai GPU.
- [ ] Étape la plus longue de la préparation à l'accueil : le dessin du terrain 2048² (≈ 110 ms en rendu logiciel). Le découper en deux passes (sol puis routes et ombres) seulement si un vrai téléphone montre une saccade de l'accueil à ce moment-là.
- [ ] Terrain 3D : l'envoi de la texture 2048² coûte ≈ 110 ms en rendu logiciel ; mesurer sur un vrai téléphone (compteur affiché) et, si c'est sensible, essayer 1536² en « Fluidité »/« Économie de batterie » en comparant les captures.
- [ ] Les 4 avertissements « GPU stall due to ReadPixels » ne viennent ni des envois de textures ni des canevas 2D (inchangés avec `willReadFrequently`) : chercher la source (motifs `createPattern` depuis un canevas accéléré, `drawImage` depuis le canevas WebGL) avant toute correction.
- [ ] Servir aussi un vrai `/favicon.ico` (ou une redirection vers une icône) pour les aperçus de liens et robots qui ignorent la balise de la page ; seulement si un fichier dans `public/` reste simple pour le chargeur.
- [ ] Avec le temps GPU d'un vrai téléphone (compteur affiché, vue rue) : si le GPU domine nettement le CPU, comme en rendu logiciel le 27/12, viser d'abord le coût par pixel (résolution automatique, ombrages du nuanceur) plutôt que le nombre d'appels de dessin.
- [ ] Étudier `alpha: false` du contexte WebGL : MDN le signale comme potentiellement coûteux sur certaines plateformes ; mesurer avant de changer.
- [ ] En « Automatique », quand la résolution automatique est déjà réduite (appareil en difficulté), ralentir l'animation du décor à l'arrêt de 12 à 6 img/s, à la manière du rendu à la demande de Unity ; mesurer avant/après avec `tools/playtest/batterie.py`.
- [ ] Vérifier que rien d'autre ne redessine la ville à l'arrêt en vue rue avec l'écran Clients ouvert ou le bilan affiché (mesure `batterie.py` étendue à ces écrans).
- [ ] Épingles clients près des épingles restaurants : appliquer le même espacement de 8 px en traitant les restaurants comme des obstacles fixes (ancrage différent : centre pour les restaurants, pointe pour les clients) ; mesurer d'abord avec `tools/playtest/epingles.py` étendu aux restaurants.
- [ ] Images `.webp` (portraits, illustrations des histoires, logo de la voiture) : elles sont encore revalidées (3 réponses 304 par visite). Leur donner aussi une empreinte si leurs adresses, écrites dans le JavaScript et le CSS, peuvent être générées simplement (sinon laisser ainsi : 3 requêtes légères).
- [ ] Sur un vrai iPhone ancien (Safari antérieur à 16.4, sans carte d'imports) : vérifier que le jeu se charge (modules alors téléchargés deux fois au premier lancement, sous les deux adresses) ; si c'est fréquent chez les joueurs, ne précharger qu'avec la carte d'imports.
- [ ] Épingle écartée de son lieu : si le décalage dépasse quelques pixels, tracer un petit trait vers le vrai lieu, à la manière des « jambes » d'OverlappingMarkerSpiderfier (recherche du 29/12).

### Plaisir de jeu (« juice »)
- [ ] Légère poussée de caméra (zoom de 2 à 3 %) et éclat doré à chaque livraison à l'heure ; plus fort pour une médaille.
- [ ] Sons variés : hauteur de note légèrement aléatoire pour retrait et livraison ; petit klaxon joyeux au départ ; carillon pour une série ×3.
- [ ] Traînée de vitesse et étincelles quand la série dépasse ×3 (visuel uniquement).
- [ ] Réactions des passants : un passant salue ou s'écarte quand la voiture passe tout près.

### Un monde vivant (« Wuselfaktor »)
- [ ] Cyclistes sur les pistes cyclables et quelques voitures de décor qui circulent (hors trajet, sans collision).
- [ ] Sons d'ambiance par quartier : vagues à la plage, vent dans les pins, cloches au bourg, cigales l'été (volume réglable, coupé avec les effets).
- [ ] Météo douce du jour, la même pour tous, déterminée par la date : brume du lac le matin en automne, petite pluie, grand soleil. Purement visuelle.
- [ ] Animaux : mouettes sur la plage, écureuil dans les pins (rares, à repérer).

### Revenir avec plaisir (sans pression)
- [ ] Partage du bilan façon Wordle : « Tournée Express · 21/12 » plus une ligne d'émojis par livraison (à l'heure, juste, en retard) plus les pièces, sans dévoiler les clients. Bouton Copier.
- [ ] Rendez-vous du jour : sur l'accueil, une phrase « Aujourd'hui à Biscarrosse… » qui annonce le défi du jour, l'histoire du jour et la météo.
- [ ] Objet caché du jour : un petit détail landais (pomme de pin dorée, coquillage, airial fleuri) à repérer sur la carte. Il rapporte un tampon de carnet, jamais de pièces.
- [ ] Habitués : un petit arc sur une semaine pour chaque habitué (une étape par visite, comme les voisins d'Animal Crossing), sans pénalité si on ne revient pas.
- [ ] Tout ce qui est « en plus » (carnet, tampons, habitués, objet caché) reste facultatif et plaisant pour lui-même, jamais présenté comme un dû ou une progression à tenir (Kitfox Games, recherche du 23/12) : relire les textes de l'accueil dans cet esprit.
- [ ] Fin de journée douce, à la Cozy Grove : quand les 12 livraisons du jour sont faites, une phrase chaleureuse (« Belle tournée, les Landes se reposent : à demain si le cœur t'en dit ») au lieu d'un simple écran bloqué, sans compte à rebours ni rappel.
- [ ] « Comment jouer » : ajouter un bouton « Revoir le guide du livreur » (aujourd'hui seulement dans le menu ⋯), pour qu'un joueur passé par « Je connais déjà » retrouve facilement le guide (Apple, recherche du 26/12).
- [ ] Livraison en retard : relire les textes du bilan et des retards pour qu'ils encouragent (« la prochaine fois… ») au lieu de sonner comme un échec, sans rien changer aux gains (Tatomamo Games, recherche du 27/12 : pas de grand écran « échoué », minuteurs qui récompensent la vitesse sans punir la lenteur).
- [ ] Mode photo : caméra libre au-dessus de la ville, cadre carte postale Speed Food, à partir de la carte postale existante.

### Unicité landaise
- [ ] Airiaux : clairières avec chênes et vieille maison landaise aux sorties de bourg.
- [ ] Lac de Cazaux-Sanguinet et de Parentis : ponton, petits voiliers, hydravion posé près du musée.
- [ ] Fêtes datées supplémentaires, sans inventer de date locale réelle (vérifier toute date réelle avant de l'utiliser).

## Fait
- 02/01/2027 (après-midi) : refonte immersive, étape 1 : arrivée directe en 3D et vrai plein écran, test `tests/immersive-regressions.mjs`, sonde `tools/playtest/arrivee-3d.py`.
- 02/01/2027 : départ de tournée sans image jetée ni double redimensionnement (taille prise avant le premier dessin, rangée de boutons stable sur ordinateur), test `tests/resize-regressions.mjs`, sonde `tools/playtest/redimension.py`.
- 31/12/2026 : ouverture de la ville 3D deux fois plus rapide (sommets écrits directement dans un `Float32Array`), test `tests/mesh-regressions.mjs`, sonde `tools/playtest/ouverture-3d.py`.
- 26/12/2026 : écran de chargement vivant (voiture Speed Food entre les pins) et « Je connais déjà : jouer » dès la première étape du guide, tests dans `tests/startup-regressions.mjs`.
- 25/12/2026 : plus aucun 404 pendant une tournée (icône d'onglet SVG intégrée, `/favicon.ico` n'est plus demandé), test dans `tests/startup-regressions.mjs`.
- 24/12/2026 : ETag et réponses 304 sur les fichiers du jeu (visite suivante : 940 Ko → 11 Ko), sonde `tools/playtest/retour.py`.
- 23/12/2026 : polices découvertes dès la page (preconnect + lien au lieu de l'`@import`), premier affichage −0,35 s à 150 ms de latence, sondes `tools/playtest/polices.py` et `faux-polices.mjs`.
- 22/12/2026 : préchargement des modules au premier lancement (−0,45 s en HTTP/2 à 150 ms de latence), sonde `tools/playtest/demarrage.py`.
- 21/12/2026 : visée tactile des épingles (la plus proche du doigt, portée élargie), sonde `tools/playtest/toucher.py`.
- 20/12/2026 (soir) : compteur d'images facultatif, temps par vue, VAO WebGL, routes regroupées par îlot (≈ 85 → ≈ 48 appels de dessin en vue rue).
- 20/12/2026 :
  - relance « Client suivant » ;
  - toucher sur téléphone ;
  - toits estompés ;
  - maisons landaises ;
  - pins maritimes et sous-bois ;
  - record en direct ;
  - temps forts du bilan ;
  - calendrier landais ;
  - lumière à l'heure réelle ;
  - poussière, rebond et confettis ;
  - ganivelles et plage d'été ;
  - confort de l'accueil sur téléphone ;
  - préparation de la mise en ligne (voir `PLAN_MISE_EN_LIGNE.md`).
