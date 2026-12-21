# Tournée Express × boutique Speed Food (Hyperzod)

Ce qui est prêt dans le code, ce qu'Andy doit régler, et dans quel ordre. Aucun e-mail aux restaurants, aucune commande de test sur la boutique.

## Ce que fait l'intégration
1. **Bouton sur le suivi de commande.** Le code `integrations/hyperzod/bouton-suivi.html` se colle dans Hyperzod (Settings > Theme settings > Custom Code > Web > HTML Footer). Le bouton « 🚗 Jouer à Tournée Express » ne s'affiche que sur la page de suivi, adapté au téléphone, et ouvre le jeu dans un nouvel onglet. La phrase « Gagne des remises… » n'apparaît que si le jeu l'autorise.
2. **Retour au suivi.** Le jeu affiche en haut « ← Revenir à mon suivi de commande ». L'adresse n'est acceptée qu'en https et vers un domaine de la boutique (`HYPERZOD_STORE_HOSTS`). Elle est gardée pendant la visite, même après un rechargement.
3. **Échange des crédits.**
   - Le serveur vérifie le solde et les seuils actuels (`public/reward-rules.mjs` : 1 € dès 14 000 crédits, puis à partir de 20 000), puis réserve les crédits dans la même requête.
   - Il crée ensuite dans Hyperzod un coupon `TE-XXXXX-XXXXX` : privé, à montant fixe, utilisable une seule fois au total et une seule fois par client, valable 30 jours (`HYPERZOD_COUPON_DAYS`).
   - Si Hyperzod refuse, les crédits reviennent tout seuls.
   - Si la réponse est incertaine (réseau, erreur 5xx), les crédits restent réservés. Le même code est retenté, jamais un second.
   - Deux demandes simultanées ne créent qu'un coupon.
4. **Mentions des remises**, selon `HYPERZOD_COUPONS` :
   - `off` (par défaut) : comportement actuel (code SF-… validé par le personnel, mentions visibles).
   - `verification` : coupons Hyperzod pour l'administrateur seulement. Les mentions des remises sont masquées aux joueurs, qui gagnent quand même leurs crédits.
   - `actif` : coupons pour tous et mentions affichées.

Sauvegardes, crédits, seuils, quota et idempotence sont inchangés (`npm test`, dont `tests/hyperzod-regressions.mjs`).

## Ce qu'il faut à Andy (dans cet ordre)
1. **Jeu en ligne sur une adresse publique**, voir `PLAN_MISE_EN_LIGNE.md`. La connexion des joueurs reste à choisir. Le compte client de la boutique est le candidat naturel : l'API Hyperzod propose la connexion des clients par code.
2. **Clé d'API Hyperzod** avec le droit de créer des coupons. Elle se range comme secret du serveur (`wrangler secret put HYPERZOD_API_KEY`). Elle ne s'envoie jamais dans une conversation et ne se met jamais dans le code.
3. **Chemin exact de « Create Coupon »** dans la référence d'API (docs.hyperzod.com, partie Admin, section Promotional), et noms des champs. La documentation publique ne les détaille pas. Les noms supposés sont dans `couponPayload` de `worker/hyperzod.mjs` : les corriger là si besoin.
4. **Domaine de la boutique Hyperzod** et forme de l'adresse de la page de suivi, à lire sur une ancienne commande. www.speed-food.fr n'est pas le site Hyperzod. Il faut régler `HYPERZOD_STORE_HOSTS` et `SUIVI` dans le code du bouton.
5. **Mode `verification`**, puis Andy demande lui-même un code dans le jeu. Dans l'administration Hyperzod (Coupons), il vérifie que le coupon existe, privé, de 1 €, limité à une utilisation, avec les bonnes dates. Il l'essaie dans un panier avec « Appliquer le coupon », sans passer commande.
6. **Mode `actif`** quand tout est bon : les mentions des remises apparaissent dans le jeu et sur le bouton du suivi.

## Limites connues
- Hyperzod n'a pas d'environnement de test : chaque coupon créé est réel.
- Le jeu ne sait pas encore si un coupon a été utilisé. L'API propose un historique d'utilisation des coupons, branchable plus tard.
- Tant que la connexion du jeu n'est pas celle de la boutique, le coupon n'est pas lié au compte client. Il reste protégé par son code aléatoire et sa limite d'une utilisation.

## Tests locaux sans toucher à Hyperzod
L'aperçu accepte les réglages `HYPERZOD_*`, `PREVIEW_ADMIN=0` (joueur non administrateur) et `PREVIEW_CREDITS=14000` (solde de départ). Pointer `HYPERZOD_API_BASE` vers un faux serveur local, sur un port que `fetch` accepte (pas 4190).
