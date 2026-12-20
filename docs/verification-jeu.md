# Tournée Express — amélioration et vérification

## Cette version

- La progression locale dispose de deux copies. Les anciennes sauvegardes sont relues, les données manquantes sont normalisées, une copie plus récente est préférée après une écriture partielle. Un avertissement signale le refus de sauvegarde par le navigateur.
- Les livraisons en attente de crédit persistent après fermeture de l’onglet, séparées par compte authentifié. Elles sont réessayées au retour de connexion, à la réouverture et après des erreurs temporaires. La validation serveur reste obligatoire.
- Les quatre étapes Client, Retrait, Trajet et Livré restent visibles. Le panneau Tournée affiche le prochain déblocage avec sa progression réelle.
- Les places de stationnement sont marquées et placées à l’extérieur du trottoir. Les voitures de décor évitent les bâtiments. Des allées relient les adresses à leur rue.
- La caméra amortit les changements de direction. La scène est réutilisée entre les vues, ce qui évite de la reconstruire plusieurs fois.
- Les réglages graphiques Automatique, Fluidité et Détails sont mémorisés. Fluidité limite le dessin du trajet à 30 images/seconde ; le calcul des délais et des gains conserve son horloge.
- Des effets sonores originaux signalent sélection, retrait, livraison, nouvelle commande et fin de tournée. Musique et effets ont leurs propres commandes et volumes.
- L’éclairage choisi et la page d’histoire consultée sont mémorisés.
- Le bilan attend la fermeture d’une histoire ou d’un autre dialogue ouvert.
- Le calcul du ratio est expliqué dans Statistiques.

## Cahier des charges

| Partie | Résultat |
| --- | --- |
| Bases et récompenses | Livraison automatique, tarifs de crédits, seuils, quotas, bonus et déblocages conservés. |
| Écran principal | Vue pleine page conservée, commandes dans la bulle Clients, menus superposés. |
| Carte entière | Routes et croisements existants conservés ; allées, trottoirs et stationnement mieux raccordés. |
| Graphismes | Matériaux, eau, sable, ombres et différences entre quartiers conservés ; réglage de résolution ajouté. |
| Voiture et caméra | Logo, voiture Premium et coffre conservés ; rotation de la caméra adoucie. |
| Parcours de livraison | Étapes permanentes et effets sonores ; double clic protégé par l’état du jeu et les écritures serveur. |
| Envie de rejouer | Missions, médailles, défis et objectifs existants conservés ; prochain déblocage affiché. |
| Personnages et histoires | Portraits et habitués conservés ; reprise de lecture et interruptions réduites. |
| Compétition | Quatre classements et participation volontaire conservés ; formule du ratio visible. |
| Ambiance | Thème original conservé ; effets synthétisés et volumes séparés. |
| Découverte | Guide de trois livraisons et neuf étapes vérifié dans la nouvelle disposition. |
| Accès et sauvegardes | Sauvegarde de secours et reprise des crédits renforcées ; autorisations privées conservées. |
| Fluidité | Cache de scène, budget de pixels et option Fluidité ; aucun changement de l’horloge des livraisons. |
| Vérification | Tests automatisés et essais de l’interface avant publication. |

## Vérifications réalisées

`npm test` utilise une vraie base SQLite avec les migrations du projet et le même code API que le site : validation d’une livraison à +200 crédits, répétition du même envoi sans doublon, statistiques, ratio, classement volontaire, séparation des comptes et quota de 12.

Les tests couvrent aussi une ancienne sauvegarde, une copie principale illisible, une écriture partielle, un refus de stockage, la reprise des crédits avec une nouvelle session, les objectifs, la résolution et les coordonnées de la géométrie.

Essais dans le navigateur d’aperçu : 320 × 720, 390 × 844, 844 × 390 et 1000 × 800 ; guide complet de trois livraisons dont une double ; livraison normale, défi express réussi, démarrage du Rush ; changement de qualité et mémorisation ; volumes séparés ; lecture d’histoire et retour au jeu ; affichage du bilan après fermeture du panneau ; statistiques et ratio ; récupération depuis la copie de secours ; livraison bloquée puis resynchronisée après réouverture (+200 crédits et pièces validées).

## Limites à garder visibles

- Les essais de format mobile dans le navigateur ne remplacent pas une mesure de fluidité sur les téléphones des joueurs.
- Le lien du site privé reste soumis à la connexion ChatGPT et aux autorisations de partage. Cette version ne change pas ces autorisations.
- Les déblocages et finitions locaux restent dans le navigateur de l’appareil. La copie de secours ne survit pas à l’effacement complet des données du site. Les crédits et statistiques validés restent au serveur.
- Le serveur conserve la durée de validité existante des tournées en attente (24 heures).
- Les liens Speed Food restent des liens HTTPS directs dans la même fenêtre. Leur ouverture depuis chaque navigateur intégré doit être confirmée sur les appareils concernés.
