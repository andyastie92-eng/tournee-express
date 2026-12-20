# Mettre Tournée Express en ligne hors ChatGPT Sites — plan

État au 20 décembre 2026 : rien n'est déployé. Le site actuel reste la version 59 sur ChatGPT Sites.

## Ce qui est déjà prêt
- `npm run build` produit `dist/server/index.js` : un seul Worker ESM qui sert le jeu et ses API. Il attend une base D1 liée sous le nom `DB`. Ce format est directement compatible avec Cloudflare Workers + D1.
- `drizzle/*.sql` : schéma de la base, applicable avec `wrangler d1 migrations apply`.
- `worker/gateway.mjs` : passerelle d'identité. Elle retire toujours les en-têtes `oai-authenticated-user-*` envoyés par le navigateur et ne transmet au jeu qu'une identité vérifiée côté serveur. Elle est testée par `tests/gateway-regressions.mjs`.
- `wrangler.toml.example` : modèle de configuration, à compléter.

## Le point bloquant : l'identité des joueurs
- Aujourd'hui, chaque joueur est reconnu par son identifiant ChatGPT. C'est l'hébergement ChatGPT Sites qui le fournit.
- La base ne stocke pas d'adresse e-mail. On ne peut donc pas retrouver automatiquement un joueur sur un autre site.

## Décisions à prendre (Andy)
1. **Hébergeur.** Cloudflare Workers + D1 est recommandé : c'est le même format que le code actuel, donc le moins de changements.
2. **Mode de connexion des joueurs.** Il faut en choisir un :
   - lien de connexion par e-mail (nécessite un service d'envoi d'e-mails) ;
   - « Se connecter avec Google » (nécessite un identifiant OAuth Google) ;
   - compte client Speed Food, si le site Speed Food en propose un et peut le partager.
3. **Transfert des crédits existants.** Il faut savoir si une copie de la base actuelle peut être exportée depuis ChatGPT Sites.
4. **Adresse du site** (nom de domaine).

## Transfert des comptes proposé (si les données peuvent être exportées)
1. Sur l'ancien site (publication par Andy via ChatGPT), ajouter un bouton « Transférer mon compte ». Il donne au joueur connecté un code à usage unique, lié à son identifiant ChatGPT et valable quelques jours.
2. Exporter la base de l'ancien site et l'importer dans D1.
3. Sur le nouveau site, le joueur connecté saisit son code. Le serveur rattache alors l'ancien identifiant au nouveau, une seule fois, en vérifiant le code côté serveur.
4. Les sauvegardes du navigateur (pièces, carnet, réglages) restent liées à l'ancienne adresse. Prévoir un export/import local pour ces sauvegardes, ou accepter qu'elles repartent de zéro.

Sans export possible, les crédits existants ne peuvent pas être repris automatiquement. Il faudrait alors une solution commerciale, par exemple un code offert aux joueurs actuels.

## Étapes techniques une fois les choix faits
1. Écrire la fonction `authenticate` du mode choisi, ainsi que les pages de connexion et de déconnexion.
2. Générer le point d'entrée `gateway-entry.js` qui enveloppe le jeu, puis compléter `wrangler.toml`.
3. Créer la base D1, appliquer les migrations, définir `SPEED_FOOD_ADMIN_EMAIL`.
4. Déployer une copie de test. Vérifier connexion, crédits, quota de 12, idempotence et rôle administrateur.
5. Transférer les comptes, puis ouvrir le site aux joueurs.
