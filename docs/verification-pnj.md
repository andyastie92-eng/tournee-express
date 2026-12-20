# Personnages et rencontres — 5 décembre 2026

## Changements

Les deux moteurs existants partagent maintenant les mêmes personnages articulés. Seize apparences reprennent les couleurs, coiffures, carnations et accessoires des portraits actuels : les quatre livreurs et les douze visages de clients. Les portraits et le logo existants sont conservés. Les personnages ont des jambes et des bras en deux segments, des chaussures avec semelles, des mains, des oreilles, des repères du visage, des cheveux en volume et quelques accessoires. Les manches et les couches de vêtements suivent l’ambiance saisonnière du jeu.

La marche alterne les appuis et les pieds levés ; les personnages au repos changent légèrement de posture et regardent autour d’eux. Les voisins font de petits gestes décalés. La remise montre le livreur prendre le sac près du coffre, contourner la voiture, rejoindre le client sur son accès, transmettre le sac puis repartir. Le client remercie avec un signe de la main. Le sac a un seul propriétaire à chaque phase et les mains se rejoignent devant les corps. Cette animation est indépendante de la validation, des délais et des gains. Si le véhicule repart, la réception est simplifiée et la tournée continue immédiatement.

La promenade accueille un lecteur, une promeneuse et un cycliste ; le marché et Parentis accueillent des voisins ; quelques habitants restent devant leur maison et deux clients partagent une table devant un restaurant fictif. Les parcours décoratifs sont séparés du graphe routier et vérifiés contre les empreintes des bâtiments. Une petite terrasse utilise des chaises et une table à la même échelle que les personnages assis.

Les clients actifs sont prioritaires. Le nombre visible est borné à 4 en Fluidité, 8 en Automatique et 12 en Détails, avec trois niveaux de géométrie, une disparition progressive au loin et un cache borné à 96 modèles. Les petits mouvements au repos réutilisent quelques poses ; la marche conserve davantage d’étapes. Un seul cycle de décoration à 12 Hz fonctionne à l’arrêt ; il est suspendu en arrière-plan, pendant la lecture des panneaux et avec la réduction des mouvements. Cette dernière conserve des personnages immobiles.

Le rendu de secours conserve le décor en cache, mais redessine les zones occupées par les modèles mobiles avec les éléments situés devant eux. Les sols bas sont exclus de ce masquage afin de ne pas cacher les pieds ou les roues. Les bâtiments qui cachent entièrement une personne sont écartés avant de dessiner son modèle. Le rendu WebGL utilise son tampon de profondeur et un fondu dédié aux personnages.

Les six habitués ont désormais quatre courts chapitres chacun. Les identifiants des deux premiers chapitres et les réponses existantes sont conservés. Un compteur local par compte permet de poursuivre les rencontres même lorsque l’ancien compteur de progression a atteint son plafond. Deux réponses facultatives restent proposées, sans récompense associée. La mention des personnages fictifs et l’historique dans Rencontres sont conservés.

## Vérifications réalisées

- `npm test` : sauvegardes anciennes, reprise, isolation des comptes, crédits, quotas, statistiques et fonctions communautaires avec une vraie base SQLite ; géométrie des 16 apparences, des 7 poses et des 3 niveaux de détail ; pieds au-dessus du sol ; budgets ; immobilité avec réduction des mouvements ; transfert et contact des mains ; compatibilité des rencontres.
- Parcours de remise : 15 adresses et 4 orientations de voiture, soit 60 configurations et 1 956 positions du livreur échantillonnées, sans entrée dans les bâtiments ni dans l’emprise de la voiture.
- Navigateur : vues générale, quartier et rue ; promenade, marché, Parentis, terrasse et remise ; formats 320 × 720, 390 × 844, 844 × 390 et 1000 × 800 ; plan et 3D ; réduction des mouvements.
- Deux tournées normales successives : livraisons à Laurie puis Alex, toutes deux à l’heure, +200 crédits chacune ; 147 puis 174 pièces, soit 321 pièces cumulées, et 84 jetons relus après rechargement. Ces valeurs sont des données de test isolées. Les réponses d’Alex et l’ancienne réponse de Christian sont relues après rechargement.
- Les shaders WebGL, y compris le fondu des personnages, ont été compilés et liés avec GLES2 Mesa/llvmpipe. Aucune erreur de l’application observée dans la console du navigateur de contrôle.
- Les fichiers temporaires de comparaison sont retirés avant construction et publication. Aucun changement de schéma, de règle de progression ou d’API de récompenses/statistiques.
- `npm run build` reconstruit puis vérifie le paquet : tous ses assets doivent correspondre aux sources, les modules PNJ doivent être servis en HTTP 200 par le Worker compilé et aucun fichier de contrôle ne doit être présent. `npm run verify:build` permet aussi de détecter un ancien paquet avant publication.

## Comparaison de coût

Comparaison du rendu de secours avant (version publiée 54) et après, sur les mêmes 60 positions et commandes, après 10 positions de chauffe, dimensions internes 920 × 575 et ordre avant/après alterné.

| Mesure CPU | Avant | Après |
| --- | ---: | ---: |
| Médiane | 84,5 ms | 83,6 ms |
| p95 | 103,9 ms | 110,7 ms |

La médiane est comparable ; le p95 augmente d’environ 6,5 % dans cet essai. Ces mesures varient avec l’environnement de contrôle et ne prouvent pas une fréquence d’images sur téléphone. Aucun gain de FPS n’est annoncé.

## Captures et limites

[Promenade](captures-pnj/promenade.jpg) et [terrasse](captures-pnj/terrasse.jpg) sont des captures réelles du moteur de secours, avec des cadrages de contrôle utilisant la correction de caméra du jeu. [Remise sur mobile](captures-pnj/livraison-mobile-controle.jpg) montre l’interface réelle dans le cadre de test 390 × 844.

Le navigateur de contrôle ne fournit pas de contexte WebGL. Le rendu WebGL complet, les performances GPU, la température et la fluidité sur téléphone physique restent à vérifier. Les personnages restent dans le style 3D semi-réaliste du moteur actuel. Les autorisations de partage du site restent inchangées.
