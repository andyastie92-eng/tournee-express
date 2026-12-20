# Petits défis et moments du coin — 6 décembre 2026

## Ce qui a changé

Trois petits défis facultatifs sont choisis avant une tournée dans Tournée ou via Mon petit défi sur l’accueil : deux repas à l’heure, deux secteurs distincts, ou la rencontre d’un habitué. Une quatrième option permet de partir sans défi. Les choix sont verrouillés pendant la tournée ; chaque tournée recommence à zéro. Les livraisons réellement terminées déclenchent la progression, les notifications répétées ne comptent pas deux fois. Les trois tampons sont purement décoratifs, conservés par compte sur cet appareil dans Mon carnet, séparément des pièces, crédits et déblocages existants. Un stockage refusé conserve la collection en mémoire pour la session.

À l’arrêt, le client peut laisser un petit mot. Les habitués utilisent les chapitres existants de Rencontres : une réponse donnée sur la carte est enregistrée dans le même carnet, sans créer un historique concurrent. Les autres clients proposent dix scènes locales avec une petite touche d’humour. Répondre ne modifie ni gain, ni avis, ni délai. Aucune attente supplémentaire n’est ajoutée. Pendant une double livraison, la première remise ne présente pas d’interaction qui gênerait le départ automatique vers le deuxième client.

Sur écran étroit, le petit mot reste dans une bulle compacte (62 px observés à 320 × 720), ouverte volontairement par Petit mot, puis réductible et refermable. La liste Clients masque cette bulle et la nouvelle progression pour dégager les commandes. Une inauguration garde également sa priorité. Sur grand écran, le texte et les choix sont directement disponibles. Le guide n’affiche et ne compte pas les petits défis.

Le bilan montre le tampon obtenu ou retrouvé et le petit souvenir de la tournée. Mettre ce souvenir sur ma carte ouvre l’aperçu existant avec le message prérempli, modifiable. Aucun partage n’est automatique. Les invitations commerciales, le collectif et le partage entre amis existants sont conservés.

Une vérification au changement de jour a également permis de protéger le bilan : le renouvellement du jour attend désormais la fermeture des dialogues ou panneaux d’un résultat terminé. Les quotas et l’heure de renouvellement restent identiques.

## Vérifications réalisées

- `npm test` : sauvegardes et récupération, API réelle avec SQLite, crédits de livraison, répétition sans doublon, statistiques, ratio, classement volontaire, isolation des comptes et quota de 12 ; contributions collectives ; géométrie et animation des PNJ ; souvenirs et rendu ; nouveaux défis.
- Les nouveaux tests couvrent les doublons d’événements, les retards, les secteurs distincts, la remise à zéro par tournée, l’absence de mutation des commandes, la variété des scènes, la reprise et l’isolation des tampons, les données mal formées et le stockage refusé.
- Première tournée libre : deux livraisons à l’heure, 358 pièces et 400 crédits, tampon La grande tablée. Ces valeurs et le tampon ont été relus après rechargement.
- Session d’aperçu distincte : livraison chez Mireille à l’heure, 180 pièces et 200 crédits ; réponse Un bonjour à vous deux ! retrouvée dans Rencontres après rechargement ; tampon Le bonjour du coin.
- Autre session : double livraison automatique Jérémy / Le Port, 370 pièces et 400 crédits ; deux secteurs et tampon Les petits chemins. Les trois tampons obtenus ont été observés ensemble dans Mon carnet.
- Dernier essai, après l’ajustement compact : livraison chez Alex à l’heure, 176 pièces et 200 crédits ; bulle fermée puis ouverte volontairement à 320 px ; bilan indiquant le tampon retrouvé ; carte postale 1080 × 1080 prête avec Un bonsoir à Alex · La petite pause du quartier. Aucun partage externe effectué.
- La base d’aperçu est en mémoire et a été réinitialisée entre certains essais. Ne pas additionner ces résultats comme un même solde de production. Aucune livraison de test envoyée en production.
- Formats contrôlés : 320 × 720, 390 × 844, 844 × 390, 1000 × 800 et fenêtre de bureau ; accès aux commandes, petite bulle, choix et verrouillage du défi, fermeture des panneaux ; réglages Fluidité et réduction des mouvements ; lancement puis sortie du guide sans nouveau tampon ou gain.
- Console : aucune erreur de l’application observée ; les erreurs de l’extension du navigateur de contrôle ont été distinguées.
- L’API des récompenses, les calculs des tournées, les montants, les délais, les statistiques, les migrations de base et les autorisations de partage ne sont pas modifiés.

## Performance et limites

Les nouveaux calculs sont déclenchés à la fin d’une livraison ou par une action de l’utilisateur. Ils n’ajoutent aucun travail dans la boucle de rendu 3D, aucun nouvel objet 3D et aucune animation permanente.

Mesure dans le navigateur de contrôle : 10 000 petites tournées simulées de trois événements, réparties en 100 lots de 100 tournées. Logique seule (suivi du défi et choix de trois scènes) : médiane 0,003 ms par tournée, p95 des lots 0,009 ms. Cette mesure exclut le DOM, la sauvegarde, le rendu et le réseau ; elle ne mesure pas des FPS.

Un instantané du rendu de secours en Détails, dans la grande fenêtre du navigateur cloud, a affiché une médiane CPU de 101,4 ms et un p95 de 147,7 ms. Ce relevé n’est pas un comparatif avant/après et ne démontre pas une fréquence d’images sur téléphone. Les réglages de résolution, qualité et réduction des mouvements existants restent accessibles.

Le navigateur cloud ne fournit pas de contexte WebGL complet et les cadres mobiles ne simulent pas la puissance d’un téléphone. La fluidité réelle, le GPU, la température, le son et les partages natifs restent à confirmer sur téléphone physique. L’ouverture du site Speed Food depuis l’application native ChatGPT reste également dépendante de son navigateur intégré.

## Construction et captures

`npm run build` reconstruit le Worker, puis compare ses assets avec toutes les sources, dont tour-play.mjs. Le Worker compilé doit servir exactement ces modules. Aucun fichier temporaire qa- ne doit entrer dans le paquet. Le paquet final est à comparer au Worker dist avant enregistrement de version.

Captures du jeu réel en aperçu : [défis](captures-plaisir/defis.jpg), [rencontre](captures-plaisir/rencontre.jpg), [collection](captures-plaisir/tampons.jpg), [bulle mobile](captures-plaisir/mobile.jpg). Les cadres de contrôle mobile ne font pas partie du jeu publié.
