# Parties automatiques (Playwright + Chrome, rendu logiciel)

Prérequis : `npm run dev` lancé (http://127.0.0.1:4173/), Python avec Playwright, Chrome.
Les chemins de sortie des captures sont à adapter en tête de chaque script.

- `tournee.py NOM LARGEUR HAUTEUR MOBILE(0/1)` : deux livraisons enchaînées, vérifie « Client suivant », la bulle Clients et les erreurs.
- `record-bilan.py MOBILE(0/1)` : impose un record de 200, joue une tournée, vérifie la bannière de record et les temps forts du bilan.
- `vues-3d.py '[[x,y,zoom,cap],...]' NOM` : rend des vues 3D fixes, ancienne et nouvelle version côte à côte (nécessite un petit serveur statique, voir le script).

Le rendu logiciel (SwiftShader) est lent : les images par seconde mesurées ici ne reflètent pas un téléphone réel.
- `mesure-dessin.py NOM LARGEUR HAUTEUR MOBILE(0/1) "" "?perf=1"` : compte les appels de dessin, triangles et `vertexAttribPointer` par image pendant un trajet (zoom par défaut puis maximal) et lit le compteur d'images du jeu. Captures dans /tmp.

Compteur d'images dans le jeu : Réglages › « Afficher le compteur d'images », ou ajouter `?perf=1` à l'adresse.
- `toucher.py NOM LARGEUR HAUTEUR MOBILE(0/1)` : Défi du jour ; pour chaque épingle visible, simule des touchers à 12, 20 et 28 px du centre et vérifie que l'épingle la plus proche est choisie (vue d'ensemble, retrait, zoom maximal), puis fait un vrai toucher décalé sur un client. Relancer `npm run dev` après avoir ajouté un fichier dans public (le serveur garde les fichiers en mémoire).
- `demarrage.py LATENCE_MS [ESSAIS] [MOBILE(0/1)] [URL]` : premier lancement à cache vide avec latence simulée ; temps jusqu'aux modules reçus et jusqu'au jeu prêt (classe `is-loading` retirée), nombre de préchargements. Le serveur d'aperçu est en HTTP/1.1 ; pour estimer la production, passer l'adresse d'un petit relais HTTP/2 local (`node:http2` avec certificat autosigné vers 127.0.0.1:4173).
- `polices.py LATENCE_MS [ESSAIS] [MOBILE(0/1)] [URL]` : premier lancement à cache vide ; premier affichage, feuille des polices reçue, polices prêtes et jeu prêt. Les polices Google étant hors d'atteinte ici, lancer d'abord `node tools/playtest/faux-polices.mjs LATENCE_MS POLICE.woff2` (faux fonts.googleapis.com / fonts.gstatic.com en HTTPS local, ouverture de connexion = 2 × latence). Chrome est lancé sans proxy pour joindre ce faux serveur.
- `retour.py LATENCE_MS [ESSAIS] [MOBILE(0/1)] [URL]` : premier lancement à cache vide puis réouverture dans le même navigateur ; octets reçus et jeu prêt aux deux visites. Ne pas utiliser `page.route` dans ce genre de mesure : l'interception désactive le cache HTTP.
- `accueil.py ETIQUETTE` : captures de l'écran de chargement (game.mjs retardé de 4 s) à 1,2 et 1,8 s, puis de la première étape du guide, sur ordinateur et téléphone.
- `connais.py` : « Je connais déjà : jouer » sur ordinateur et au toucher (guide fermé, tournée lancée, `guideDismissed`, pas de guide au rechargement), puis nombre d'animations du chargement avec réduction des mouvements du système, du jeu, et sans.
- `batterie.py NOM LARGEUR HAUTEUR MOBILE(0/1) [réglages] [DOSSIER]` : pour chaque réglage graphique (par défaut `auto,fluid,battery`, imposé par `tournee-express-quality`), images WebGL réellement dessinées par seconde à l'accueil (arrêt) puis en trajet, et taille du canevas 3D ; capture du trajet dans DOSSIER (défaut /tmp). Relancer `npm run dev` après un changement de `public/`.
- `epingles.py NOM LARGEUR HAUTEUR MOBILE(0/1) [DOSSIER]` : Défi du jour ; épingles clients visibles, écart minimal bord à bord, paires à moins de 8 px et décalage appliqué (`translate`), en plan puis à chaque cran de zoom. Captures dans DOSSIER (défaut /tmp).
- `ouverture-3d.py NOM LARGEUR HAUTEUR MOBILE(0/1) [ESSAIS] [wrf]` : ferme le guide et lance une tournée ; temps de chaque envoi de texture (`texImage2D` depuis un canevas 2D), plus longue tâche (construction de la ville 3D comprise) et avertissements « GPU stall ». `wrf` force `willReadFrequently: true` sur tous les canevas 2D, pour un essai A/B sans changer le jeu. Pour savoir quelle fonction domine, un profil CDP (`Profiler.start`) pendant le même parcours est plus parlant que la seule durée de tâche, très bruitée en rendu logiciel.
