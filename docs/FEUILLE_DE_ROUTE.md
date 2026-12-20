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

## À faire, dans l'ordre (une ligne = une journée, sauf mention)
### Fluidité et jouabilité
- [ ] Mesurer la fluidité réelle : compteur d'images en option développeur, temps de rendu par vue, nombre d'appels de dessin. Réduire les appels de dessin des détails (regroupement par îlot déjà en place ; vérifier les pins et les PNJ).
- [ ] Toucher : agrandir la zone sensible des épingles clients en vue rue quand elles se chevauchent ; viser l'épingle la plus proche du doigt.
- [ ] Premier lancement : réduire le temps avant la première action utile (préchargement, écran de chargement vivant, guide raccourci si déjà joué ailleurs).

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
- [ ] Mode photo : caméra libre au-dessus de la ville, cadre carte postale Speed Food, à partir de la carte postale existante.

### Unicité landaise
- [ ] Airiaux : clairières avec chênes et vieille maison landaise aux sorties de bourg.
- [ ] Lac de Cazaux-Sanguinet et de Parentis : ponton, petits voiliers, hydravion posé près du musée.
- [ ] Fêtes datées supplémentaires, sans inventer de date locale réelle (vérifier toute date réelle avant de l'utiliser).

## Fait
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
