# Rejouabilité et identité — vérification (reprise Claude, décembre 2026)

Tous ces ajouts sont décoratifs. Ils ne modifient ni gains, ni quotas, ni délais, ni vitesses, ni crédits.

## Record à battre en direct (game.mjs, styles.css)
- Le record du mode en cours est figé au départ de la tournée (roundRecord). Il n'apparaît ni pendant le guide ni si aucun record n'existe encore.
- Le compteur affiche « Tournée +120 / 200 », puis « +375 ★ » une fois le record dépassé.
- Au dépassement, une seule bannière « Nouveau record en cours » s'affiche pendant 2,8 s, avec un petit son « record ». La bannière n'est pas animée si les mouvements sont réduits.
- L'enregistrement du record reste fait par saveBest à la fin de la tournée, comme avant.

## Temps forts du bilan (round-recap.mjs)
- Carte du trajet réel de la tournée : routes échantillonnées avec interpolate, livraisons numérotées en vert si à l'heure. Le retrait groupé part de l'adresse précédente.
- Trois temps forts : meilleure livraison, livraison la plus en avance, quartier du jour.
- Absents pendant le guide.

## Calendrier landais (landes-calendar.mjs)
- Événements selon la date de Paris, seulement si l'ambiance est en « automatique » :
  - Noël (décembre) : guirlandes sous les toits et sapins décorés sur la petite place.
  - Nouvel an (31/12 et 1/1).
  - Fête de la musique (21/6) : fanions.
  - 14 Juillet : fanions bleu, blanc, rouge.
  - Été (juillet-août) : fanions sur la promenade et la place du marché.
  - Citrouilles (24-31/10) : devant une maison sur deux.
- Aucun appel à mapRandom : les positions ne changent pas. Les ampoules utilisent la surface « lamp », qui brille en lumière dorée.
- Un bandeau dans la carte d'accueil présente l'événement en cours.
- Aucun marché ni aucune fête locale réelle n'est inventé.

## Lumière à l'heure réelle (landes-calendar.mjs, game.mjs, map-live.mjs)
- Sans choix enregistré, la lumière suit l'heure de Paris. Les heures de lever et de coucher du soleil sont des approximations mensuelles pour les Landes.
- uDusk prend une valeur intermédiaire au petit matin et en fin de journée. Les phares, les lampadaires et le rendu de secours restent sur seuil (≥ 0,5).
- Le bouton Lumière suit un cycle : Heure réelle → Plein jour → Lumière dorée → Heure réelle. Revenir à « Heure réelle » efface la clé tournee-express-light. Un choix déjà enregistré par un joueur est conservé.
- Le rush et la plage gardent leur lumière dorée par défaut.
- La lumière est recalculée au départ de chaque tournée, pas en continu.

## Tests effectués
- npm test (4 séries) et npm run build.
- Tournées complètes sur téléphone et sur ordinateur : record injecté à 200 et dépassé à la 2e livraison, bilan avec carte et trois temps forts.
- Lumière vérifiée à 13 h, 16 h 30 et 19 h le 20 décembre, ainsi que le cycle du bouton.
- Décors rendus avec des dates simulées : Noël, 14 Juillet, Halloween (36 citrouilles générées).

## À vérifier sur appareil réel
- Lisibilité de la carte d'accueil, plus haute quand un événement est affiché.
- Son « record » sur iPhone : il dépend de la reprise du contexte audio.
