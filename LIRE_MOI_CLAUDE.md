# Reprendre Tournée Express avec Claude

Cet export contient le code de la version 59 publiée, identifié par le commit `5f643f3febbb34f0d3739394144005a11d62193e` et confirmé par les métadonnées de la version hébergée. Il a été préparé le 20 décembre 2026.

## Pour Andy

1. Télécharge puis décompresse l’archive.
2. Avec Claude Code sur ordinateur, ouvre le dossier `Tournee_Express` et donne-lui le texte de `PROMPT_REPRISE_CLAUDE.txt`. Claude Code peut lire les fichiers du projet, les modifier et lancer les commandes.
3. Dans une conversation Claude classique, commence par le fichier texte du prompt. Le ZIP n’est pas garanti comme pièce jointe lisible : la liste officielle des documents pris en charge ne le mentionne pas. Le prompt permet de préparer la reprise, mais il faut donner accès aux sources pour modifier le jeu complet.

Références : https://code.claude.com/docs/en/quickstart et https://support.claude.com/en/articles/8241126-upload-files-to-claude (consultées pour cet export).

## Démarrer le projet

Depuis le dossier contenant package.json, avec Node.js 24 compatible node:sqlite :

```sh
npm test
npm run build
npm run dev
```

Le serveur de développement sert l’application sur `http://127.0.0.1:4173/`. Arrête-le avec Ctrl+C. Il utilise un compte de test local et une base SQLite en mémoire. Les données de cette base repartent à zéro à son redémarrage ; les données du navigateur peuvent rester présentes. Ne pas interpréter ces valeurs comme le compte de production.

## Où se trouve quoi ?

| Besoin | Fichiers principaux |
| --- | --- |
| Page et interface | public/index.html, public/styles.css, public/game-screen.mjs |
| Déroulement des tournées | public/game.mjs, public/round.mjs |
| Gains, quotas, livreurs | public/progression.mjs, public/reward-rules.mjs, public/rewards.mjs |
| Sauvegardes et crédits en attente | public/progress-store.mjs, public/rewards.mjs |
| Cartes et rendu | public/map.mjs, public/map-3d.mjs, public/map-live.mjs, public/map-design.mjs |
| Routes, plages, décors | public/street-layout.mjs, public/coast.mjs, public/landes-scenery.mjs |
| Voiture et coffre | public/courier-car.mjs, public/car-logo.mjs, public/cargo-door.mjs |
| PNJ | public/npc-life.mjs, public/npc-models.mjs, public/characters.mjs |
| Habitués et rencontres | public/regulars.mjs, public/living-world.mjs, public/human-hub.mjs |
| 24 histoires et carnet | public/local-stories.mjs, public/journal.mjs |
| Escales et petits défis | public/scenic-journey.mjs, public/tour-play.mjs |
| Guide | public/driver-guide.mjs |
| Musique, effets, réglages | public/landes-music.mjs, public/tour-ambience.mjs, public/game-settings.mjs |
| Cartes à partager | public/story-share.mjs |
| API de récompenses, statistiques, collectif | worker/rewards.mjs, worker/stats.mjs, worker/community.mjs |
| Base de données | drizzle/*.sql |
| Construction et aperçu | scripts/build.mjs, scripts/verify-bundle.mjs, scripts/preview.mjs |
| Régressions | tests/*.mjs |
| Captures et vérifications antérieures | docs/ |

## Référence de l’économie

Les fichiers font foi. À titre d’orientation dans cette version :

- 12 livraisons normales par jour ; les modes de défi ont leurs règles existantes.
- Crédits par avis : positif 200, mitigé 100, négatif 0. Le traitement spécifique du livreur Andy reste dans le code.
- Premier code : seuil 14 000 crédits ; codes suivants : seuil 20 000.
- Conversion standard : 5 centimes par tranche entière de 1 000 crédits, avec minimum spécifique de 100 centimes pour le premier code éligible.
- Parrainage : 900 crédits selon les conditions serveur déjà implémentées.
- Andy : déblocage à 30 000 crédits de livraison cumulés.
- Les pièces, jetons d’équipe et crédits de remise sont des compteurs distincts. Les points et les vitesses de chaque livreur restent calculés par les fonctions existantes.

## Reprendre l’hébergement

Le site actuel est https://tournee-express-andy.blushclef16.chatgpt.site et conserve ses autorisations existantes. Cet export n’a pas modifié son code, sa publication ou ses accès.

Le fichier .openai/hosting.json est conservé parce que le build actuel le lit. Son identifiant de projet n’est pas une clé de connexion. Il ne donne aucun droit de publication. Les outils de publication de ChatGPT Sites ne sont pas fournis dans le dossier.

Pour héberger ailleurs, il faudra choisir la cible et configurer son déploiement. Le backend produit un Worker ESM et attend la liaison D1 `DB`. Le contrôle administrateur utilise la variable serveur `SPEED_FOOD_ADMIN_EMAIL`. L’identité et l’adresse du joueur arrivent par les en-têtes authentifiés `oai-authenticated-user-id` et `oai-authenticated-user-email` injectés par l’hébergement actuel. Ne pas exposer directement une API qui ferait confiance à des en-têtes fournis par un visiteur.

La reprise des comptes suppose de relier les anciennes identités aux nouvelles. Le simple changement d’adresse déplace aussi l’origine des sauvegardes locales : les données de l’ancien navigateur ne se copient pas toutes seules. Préparer séparément un export/import vérifié avant de déplacer les joueurs et leurs crédits réels.

## Contenu et limites de l’export

Inclus : tous les fichiers suivis du commit, les images, les tests, les migrations SQL et les rapports disponibles, plus les présents documents de reprise.

Non inclus : historique Git, identifiants de connexion, jetons d’accès au dépôt, sessions ChatGPT, base de production D1, données des joueurs et sauvegardes privées de leur navigateur. Le code seul ne permet pas de reconstituer ces données.

Le développement peut commencer avec cet export. Le raccordement au site actuel ou la migration vers une autre adresse est une étape distincte.
