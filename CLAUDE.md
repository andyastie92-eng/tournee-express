# Tournée Express — consignes de reprise

Lire LIRE_MOI_CLAUDE.md et PROMPT_REPRISE_CLAUDE.txt avant toute modification.

## Projet

Jeu Speed Food de livraisons automatiques à Biscarrosse / Parentis, sans framework ni dépendances npm. Frontend HTML/CSS/modules JavaScript et rendu procédural Canvas/WebGL. Backend Worker ESM, stockage D1 en production, serveur Node/SQLite en mémoire en développement.

## Commandes

Environnement vérifié : Node.js 24.24.0 (utilise node:sqlite).

- `npm test` : régressions du jeu et des API.
- `npm run build` : crée dist/server/index.js et vérifie que tous les assets correspondent aux sources.
- `npm run dev` : aperçu local sur http://127.0.0.1:4173/.
- `node scripts/module-graph.mjs --write` : après toute modification d’un module de public/ ou de styles.css, régénère dans index.html les empreintes `?v=`, la carte d’imports et les préchargements (vérifié par `npm test` et `npm run build`).

Aucune installation npm nécessaire pour les sources reçues. Garder les fichiers directement dans public : le chargeur actuel ne parcourt pas les sous-dossiers.

## Contrats à préserver

Conserver livraison automatique, interface plein écran et Clients à droite, sauvegardes existantes, identifiants, économie, horaires, accès et déblocages. Vérifier les règles dans public/progression.mjs et public/reward-rules.mjs ; ne pas déduire une nouvelle économie depuis les textes de présentation.

La clé principale locale est tournee-express-v1. Garder sa compatibilité et sa copie de secours. Les nouveaux souvenirs, tampons et rencontres ont leurs clés séparées, liées au compte. Préserver les files de crédits en attente et l’idempotence serveur.

Le serveur d’aperçu est strictement un outil local : il injecte une identité de test. L’identité de production est fournie par la plateforme ; sur un autre hébergement, les en-têtes oai-authenticated-user-* doivent être issus d’une authentification serveur vérifiée, jamais d’une valeur libre du navigateur.

Les huit premiers récits et les huit repères restent stables ; les seize nouveaux chapitres sont des lectures et ne doivent pas créer de géométries sans coordonnées. Les photographies d’archives ne doivent pas être inventées ; les images actuelles sont des illustrations.

## Style de travail

Répondre en français, rester concret, inspecter avant d’éditer, réaliser des étapes vérifiables. Utiliser les tests pertinents ; signaler toute limite de test sur téléphone ou WebGL. Éviter les réécritures globales et les nouvelles dépendances sans bénéfice identifié. Le code de cet export est une base de reprise, pas une autorisation technique de publication sur le site ChatGPT.

## Amélioration quotidienne (depuis le 20/12/2026)

- Suivre `docs/FEUILLE_DE_ROUTE.md` (règles intangibles, recherche, liste ordonnée) et noter chaque journée dans `docs/JOURNAL_DES_AMELIORATIONS.md`.
- Une demande de fusion par jour vers `main`, puis la fusionner soi-même par l’API (accord d’Andy du 26/12/2026), seulement si `npm test`, `npm run build` et les parties automatiques sont passés sans erreur et que la PR n’a pas de conflit. Ne jamais pousser directement sur `main`.
- Version de test jouable : `sh tools/test-page/build.sh /tmp/tournee-test`, puis mettre à jour la page « Tournée Express — version de test » (slug 527b2dc2-477d-4ec4-b46d-43a8cb7039aa). Crédits fictifs ; le site public n'est pas concerné.
- Parties automatiques : `tools/playtest/`.
