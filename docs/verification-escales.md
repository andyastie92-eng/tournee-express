# Accueil et carnet d’escales — 5 décembre 2026

## Évolution du jeu existant

- L’arrivée conserve la vue générale du plan ; la première tournée passe ensuite au suivi 3D. Un écran de préparation évite l’affichage provisoire des anciennes sections pendant le chargement des modules. Un lien de rechargement et un message utile restent disponibles si cette préparation est interrompue.
- L’objectif existant apparaît directement sur la carte, avec le portrait du livreur et l’accès aux quartiers. La carte d’objectif peut être réduite ; elle disparaît pendant les livraisons. La bulle Clients et le bouton de récupération gardent leur emplacement.
- Un carnet superposé rassemble cinq souvenirs décoratifs : plage, lac, forêt, bourg et Parentis. Chaque livraison normale peut révéler le souvenir de son secteur. Les escales sont conservées localement par compte, séparément des pièces et des crédits. Les données refusées par le stockage restent disponibles pour la session. Le carnet ne crée aucune récompense financière et ne change aucun déblocage existant.
- Les commandes portent de courts contextes fictifs, comme une pause sous les pins ou une soirée entre voisins. Le guide explique le carnet et distingue les cartes souvenirs des écussons existants. La carte postale de la dernière tournée est également accessible depuis le carnet.
- La présentation de Speed Food est plus personnelle. Une invitation facultative apparaît après les actions principales du bilan ; elle peut être masquée durablement et réactivée dans les réglages. Le lien reste un lien direct vers le service. Aucun faux avis, restaurant réel ou promotion supplémentaire n’est ajouté.
- Le mouvement visuel de la voiture suit les virages par le chemin angulaire le plus court, indépendamment de la position réelle et de l’horloge. Les sacs portent le logo existant. Lors d’une livraison groupée qui repart aussitôt, le client reçoit son sac avec un geste court, sans faire apparaître le livreur à côté d’une voiture en mouvement.
- Des branches relient les couronnes des pins, les accès des maisons côtières utilisent du bois et les autres secteurs gardent leurs nuances de pierre. Deux petites marches supplémentaires sont placées près du Port et des Terrasses, avec vérification des accès et des bâtiments.

## Rendu et mesures

Le rendu de secours réutilise les plans des faces pour écarter les faces tournées vers l’arrière avant de projeter leurs sommets. Le terrain utilise 384 × 240 échantillons en Fluidité, 480 × 300 en Automatique et 640 × 400 en Détails. Les textes et les commandes de l’interface conservent leur résolution propre. Le rendu WebGL possède désormais des groupes de végétation simplifiés au loin et une portée des détails adaptée au réglage. La réduction des mouvements fige aussi le temps des vagues du rendu avancé.

Comparaison avec la source publiée 56 : mêmes 60 positions, trois commandes, dimensions internes 920 × 575, dix positions de chauffe et ordre avant/après alterné. Ces valeurs mesurent le travail CPU du rendu de secours, pas le compositeur, le GPU ou des FPS sur téléphone.

| Réglage | Mesure | Avant | Après |
| --- | --- | ---: | ---: |
| Automatique | Médiane CPU | 61,5 ms | 62,1 ms |
| Automatique | p95 CPU | 87,7 ms | 84,1 ms |
| Fluidité | Médiane CPU | 44,6 ms | 36,3 ms |
| Fluidité | p95 CPU | 79,7 ms | 50,0 ms |

Le coût médian reste comparable en Automatique, avec les détails supplémentaires. Il baisse d’environ 19 % en Fluidité, en échange d’un terrain échantillonné plus légèrement. Le p95 baisse aussi dans cet essai. Les résultats restent dépendants du navigateur de contrôle.

## Contrôles

- `npm test` conserve les régressions de sauvegarde, de reprise des crédits, de comptes, de quota, de statistiques et de collectif, ainsi que les tests des personnages et de leurs remises. Les nouveaux tests couvrent les cinq secteurs accessibles, la reprise et l’isolation des souvenirs, le stockage refusé ou plein, l’absence de mutation des commandes, les virages courts et la concordance entre les faces visibles et leur projection.
- Une double livraison normale à Parentis a terminé à l’heure : 364 pièces et +400 crédits selon les règles existantes. Une autre session a livré la Clairière à l’heure : 177 pièces et +200 crédits. Les chiffres proviennent de sessions d’aperçu isolées ; la base de cet aperçu est réinitialisée entre certains essais. Aucune donnée de test n’a été envoyée à la production.
- Le carnet a conservé deux secteurs et trois escales après rechargement. Le guide complet de neuf étapes, avec trois livraisons simulées, n’a ajouté ni souvenir, ni pièce, ni crédit. La reprise a conservé les 177 pièces et les 88 jetons du profil de contrôle.
- Formats 320 × 720, 390 × 844, 844 × 390 et 1000 × 800 ; carte générale, quartier et rue ; réduction de l’objectif ; accès direct et fermeture du carnet ; plan, suivi 3D, lumière dorée et coffre ; réglages Détails et Fluidité ; réduction des mouvements ; carte postale préparée depuis le carnet, sans partage externe effectué.
- Le lien du bilan a ouvert avec succès `https://www.speed-food.fr/` depuis le cadre de contrôle. La désactivation de l’invitation, la qualité et la réduction des mouvements ont été relues après rechargement. Aucune erreur de l’application observée dans la console.
- Les fichiers temporaires de comparaison sont retirés avant construction. `npm run build` reconstruit le Worker puis compare tous ses assets aux sources et vérifie que les nouveaux modules sont servis par le Worker compilé. L’archive de publication doit contenir exactement ce Worker vérifié.

## Captures et limites

Les captures [accueil](captures-escales/accueil.jpg), [carnet](captures-escales/carnet.jpg) et [rue](captures-escales/rue.jpg) proviennent du jeu réel en aperçu, avec son rendu de secours. Les cadres mobiles ont servi aux contrôles de mise en page, sans émulation d’un processeur de téléphone.

Le navigateur de contrôle ne fournit pas de contexte WebGL. Le rendu WebGL complet, les performances GPU, la température et la fluidité sur téléphone physique restent à confirmer. L’ouverture des liens dans l’application native ChatGPT reste également dépendante de son navigateur intégré. Aucune hausse des ventes ni fréquence d’images sur téléphone n’est annoncée.

Les API de récompenses et de statistiques, la progression, les seuils, les quotas, les délais, les calculs des tournées, les sauvegardes existantes, le schéma de données et les autorisations de partage ne sont pas modifiés.
